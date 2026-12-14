// minhash-collapse: replaces chunks of a new tool result that are near duplicates (exact Jaccard similarity over word
// 3-shingles, with a seeded MinHash LSH finding the candidates) of a chunk the model has been sent earlier in the
// session with a one-line marker. Hooks tools/post-execute and rewrites only the result being inserted, never earlier
// history, so the provider's prefix cache over earlier messages stays valid. Its listener is registered at an agent's
// first step, to sit outside line-dedup's (see the README's "Listener order").
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-agent'
import { isModelFacing, perSession, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { MinHashCollapse, parseConfig } from './core.ts'

export const name = 'token-opt-minhash-collapse'
export const inject = ['tools', 'agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('minhash-collapse', config.statsFile)
  const stateOf = perSession('minhash-collapse', () => new MinHashCollapse(config))

  const postExecute = async (exec: ToolExecution, result: Readonly<ToolExecutionResult>, next: () => Promise<PostToolDecision>): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision)) return decision
    const text = resultText(result, decision)
    if (text === undefined) return decision

    const start = performance.now()
    const collapsed = stateOf(exec).collapse(text)
    const micros = Math.round((performance.now() - start) * 1000)
    stat({
      event: collapsed.collapsedChunks === 0 ? 'kept' : 'collapsed', callId: exec.callId, tool: exec.name, chars: text.length, newChars: collapsed.newChars,
      chunks: collapsed.chunks, collapsedChunks: collapsed.collapsedChunks, micros,
    })
    return collapsed.collapsedChunks === 0 ? decision : withText(decision, collapsed.text)
  }

  ctx.once('agent/pre-step', async (_step, next) => {
    ctx.on('tools/post-execute', postExecute, { prepend: true })
    return next()
  })
}
