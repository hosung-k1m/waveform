// line-dedup: replaces runs of lines in a new tool result that the model has already been sent (in any earlier message
// or earlier result of the session) with a one-line marker. Hooks tools/post-execute and rewrites only the result
// being inserted, never earlier history, so the provider's prefix cache over earlier messages stays valid. Its
// listener is registered once the first message reaches an agent's inbox, to sit outside table-sketch's (see the
// README's "Listener order").
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import { isModelFacing, perSession, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { blockTexts, LineDedup, parseConfig } from './core.ts'

export const name = 'token-opt-line-dedup'
export const inject = ['tools', 'agents']

interface SessionState {
  session: Agent['session']
  dedup: LineDedup
  seeded: Set<string>
}

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('line-dedup', config.statsFile)
  const stateOf = perSession<SessionState>('line-dedup', session => ({ session, dedup: new LineDedup(config), seeded: new Set() }))

  const postExecute = async (exec: ToolExecution, result: Readonly<ToolExecutionResult>, next: () => Promise<PostToolDecision>): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision)) return decision
    const text = resultText(result, decision)
    if (text === undefined) return decision

    const state = stateOf(exec)
    const start = performance.now()
    // Seeded here rather than before each step: this is the last point before the result is inserted, so it also
    // covers messages committed since the last step (injections, this step's assistant text and tool calls).
    for (const message of state.session.deriveMessages()) {
      if (state.seeded.has(message.id)) continue
      state.seeded.add(message.id)
      for (const block of message.content) for (const blockText of blockTexts(block as Parameters<typeof blockTexts>[0])) state.dedup.seed(blockText)
    }
    const collapsed = state.dedup.collapse(text)
    const micros = Math.round((performance.now() - start) * 1000)
    stat({
      event: collapsed.collapsedLines === 0 ? 'kept' : 'collapsed', callId: exec.callId, tool: exec.name, chars: text.length, newChars: collapsed.newChars,
      collapsedLines: collapsed.collapsedLines, bloomPositives: collapsed.bloomPositives, falsePositives: collapsed.falsePositives, micros,
    })
    return collapsed.collapsedLines === 0 ? decision : withText(decision, collapsed.text)
  }

  ctx.once('agent/inbox/inserted', () => {
    ctx.on('tools/post-execute', postExecute, { prepend: true })
  })
}
