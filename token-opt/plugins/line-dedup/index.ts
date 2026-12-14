// line-dedup: replaces runs of lines in a new tool result that the model has already been sent (in any earlier message
// or earlier result of the session) with a one-line marker. Hooks tools/post-execute and rewrites only the result
// being inserted, never earlier history, so the provider's prefix cache over earlier messages stays valid.
//
// Listener order: a tools/post-execute listener rewrites after `await next()`, so the outermost one rewrites last. This
// plugin must see the result after table-sketch's rewrite (which parses the numbered `read` lines this plugin's markers
// would break), so its listener has to be outer to table-sketch's. Cordis runs listeners outermost-first in
// registration order and loads plugins in service-availability order, not patch order, so registering in `apply` would
// make the order depend on load order. It is registered instead when the first message reaches an agent's inbox, after
// every plugin's `apply`, and prepended there (as prefix-order does).
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { blockTexts, LineDedup, parseConfig, statsLine } from './core.ts'

export const name = 'token-opt-line-dedup'
export const inject = ['tools', 'agents']

interface SessionState {
  dedup: LineDedup
  seeded: Set<string>
}

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const sessions = new Map<string, SessionState>()

  const postExecute = async (exec: ToolExecution, result: Readonly<ToolExecutionResult>, next: () => Promise<PostToolDecision>): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text')) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')

    const session = exec.agent?.session
    if (session === undefined) throw new Error(`line-dedup: no session for ${exec.name} ${exec.callId}`)
    let state = sessions.get(session.header.id)
    if (state === undefined) {
      state = { dedup: new LineDedup(config), seeded: new Set() }
      sessions.set(session.header.id, state)
    }

    const start = performance.now()
    // Seeded here rather than before each step: this is the last point before the result is inserted, so it also
    // covers messages committed since the last step (injections, this step's assistant text and tool calls).
    for (const message of session.deriveMessages()) {
      if (state.seeded.has(message.id)) continue
      state.seeded.add(message.id)
      for (const block of message.content) for (const blockText of blockTexts(block as Parameters<typeof blockTexts>[0])) state.dedup.seed(blockText)
    }
    const collapsed = state.dedup.collapse(text)
    const micros = Math.round((performance.now() - start) * 1000)
    appendFileSync(config.statsFile, statsLine({
      callId: exec.callId, tool: exec.name, chars: text.length, newChars: collapsed.newChars, collapsedLines: collapsed.collapsedLines,
      bloomPositives: collapsed.bloomPositives, falsePositives: collapsed.falsePositives, micros,
    }))
    if (collapsed.collapsedLines === 0) return decision
    return { kind: 'accept', content: [{ type: 'text', text: collapsed.text }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  }

  let registered = false
  ctx.on('agent/inbox/inserted', () => {
    if (registered) return
    registered = true
    ctx.on('tools/post-execute', postExecute, { prepend: true })
  })
}
