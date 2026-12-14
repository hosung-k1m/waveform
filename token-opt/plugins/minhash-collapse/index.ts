// minhash-collapse: replaces chunks of a new tool result that are near duplicates (MinHash estimate of Jaccard
// similarity over word 3-shingles) of a chunk the model has been sent earlier in the session with a one-line marker.
// Hooks tools/post-execute and rewrites only the result being inserted, never earlier history, so the provider's prefix
// cache over earlier messages stays valid.
//
// Listener order: it must see the result after table-sketch's and line-dedup's rewrites, so its listener has to be
// outer to both (a post-execute listener rewrites after `await next()`; the outermost rewrites last). Cordis runs
// listeners outermost-first in registration order, and loads plugins in service-availability order, not patch order.
// line-dedup prepends its listener when the first message reaches an agent's inbox; this one is prepended at an agent's
// first step, which comes after that, so it ends up outside line-dedup whatever order the plugins loaded in.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-agent'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { MinHashCollapse, parseConfig, statsLine } from './core.ts'

export const name = 'token-opt-minhash-collapse'
export const inject = ['tools', 'agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const sessions = new Map<string, MinHashCollapse>()

  const postExecute = async (exec: ToolExecution, result: Readonly<ToolExecutionResult>, next: () => Promise<PostToolDecision>): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text')) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')

    const session = exec.agent?.session
    if (session === undefined) throw new Error(`minhash-collapse: no session for ${exec.name} ${exec.callId}`)
    let state = sessions.get(session.header.id)
    if (state === undefined) {
      state = new MinHashCollapse(config)
      sessions.set(session.header.id, state)
    }

    const start = performance.now()
    const collapsed = state.collapse(text)
    const micros = Math.round((performance.now() - start) * 1000)
    appendFileSync(config.statsFile, statsLine({
      callId: exec.callId, chars: text.length, newChars: collapsed.newChars, chunks: collapsed.chunks, collapsedChunks: collapsed.collapsedChunks, micros,
    }))
    if (collapsed.collapsedChunks === 0) return decision
    return { kind: 'accept', content: [{ type: 'text', text: collapsed.text }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  }

  let registered = false
  ctx.on('agent/pre-step', async (_step, next) => {
    if (!registered) {
      registered = true
      ctx.on('tools/post-execute', postExecute, { prepend: true })
    }
    return next()
  })
}
