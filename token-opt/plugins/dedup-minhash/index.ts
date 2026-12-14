// dedup-minhash: replaces runs of lines a tool result shares with an earlier result of the same session by a compact
// reference, keeping every other line. Hooks tools/post-execute.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import { isModelFacing, perSession, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { MinHashIndex } from './core.ts'

export const name = 'token-opt-dedup-minhash'
export const inject = ['tools']

export interface Config {
  /** Absolute path; one JSON line is appended per checked result. */
  statsFile: string
  /** Results shorter than this are never checked. */
  minChars?: number
  minRunLines?: number
  minSavedChars?: number
  numHashes?: number
  rows?: number
}

export function apply(ctx: Context, config: Config): void {
  if (typeof config?.statsFile !== 'string' || !config.statsFile.startsWith('/')) throw new Error('dedup-minhash: statsFile must be an absolute path')
  const minChars = config.minChars ?? 200
  const minRunLines = config.minRunLines ?? 3
  const minSavedChars = config.minSavedChars ?? 100
  const numHashes = config.numHashes ?? 64
  const rows = config.rows ?? 2
  for (const [key, value] of Object.entries({ minChars, minRunLines, minSavedChars, numHashes, rows })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`dedup-minhash: ${key} must be a positive integer (got ${value})`)
  }
  if (numHashes % rows !== 0) throw new Error(`dedup-minhash: numHashes ${numHashes} must be a multiple of rows ${rows}`)
  const stat = statsWriter('dedup-minhash', config.statsFile)

  const indexOf = perSession('dedup-minhash', () => new MinHashIndex({ numHashes, rows, minRunLines, minSavedChars }))

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision)) return decision
    const text = resultText(result, decision)
    if (text === undefined || text.length < minChars) return decision

    const start = performance.now()
    const check = indexOf(exec).check(text, { callId: exec.callId, toolName: exec.name })
    const micros = Math.round((performance.now() - start) * 1000)
    stat({
      event: check.text === undefined ? 'keep' : 'rewrite', callId: exec.callId, tool: exec.name, chars: text.length,
      candidates: check.candidates, verified: check.verified, falseCandidates: check.falseCandidates,
      runsReplaced: check.runsReplaced, savedChars: check.savedChars, micros,
    })
    return check.text === undefined ? decision : withText(decision, check.text)
  })
}
