// output-cap: caps a long successful bash result to its first and last lines plus a seeded sample of the middle. bash
// keeps only the last 64000 bytes of a command's output and, past that, spills the whole stream to a file and ends the
// text with `[output truncated; full output: <path>]`; that note is kept verbatim. Between the cap and 64000 bytes no
// full copy exists, so the full output is saved through `ctx.spillStore` (as dsh's own spill policy does for an
// oversized result) and one line gives the model its locator and the store's retrieval guidance. Hooks
// tools/post-execute and rewrites only the result being inserted.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-spill'
import { isModelFacing, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { capOutput, parseConfig } from './core.ts'

export const name = 'token-opt-output-cap'
export const inject = ['tools', 'spillStore']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('output-cap', config.statsFile)

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision) || exec.name !== 'bash') return decision
    const text = resultText(result, decision)
    if (text === undefined) return decision

    const start = performance.now()
    const capped = capOutput(text, config)
    if (capped === undefined) return decision
    let newText = capped.text
    if (!capped.hasFullOutput) {
      const session = exec.agent?.session
      if (session === undefined) throw new Error(`output-cap: no session for ${exec.name} ${exec.callId}`)
      const saved = await ctx.spillStore.saveText({
        owner: { sessionId: session.header.id }, source: { kind: 'tool', toolName: exec.name, callId: exec.callId, label: 'result' },
        suggestedName: `${exec.name}.txt`, content: text,
      })
      newText += `\n[full output saved to ${saved.locator}; ${saved.retrievalHint}]`
    }
    const micros = Math.round((performance.now() - start) * 1000)
    stat({ event: 'capped', callId: exec.callId, chars: text.length, newChars: newText.length, lines: capped.lines, keptLines: capped.keptLines, micros })
    return withText(decision, newText)
  })
}
