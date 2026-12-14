// dedup-exact: replaces a tool result whose text is identical to an earlier result of the same session with a short
// reference to that call. Hooks tools/post-execute.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import { isModelFacing, perSession, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { ExactIndex, referenceText } from './core.ts'
import type { IndexKind } from './core.ts'

export const name = 'token-opt-dedup-exact'
export const inject = ['tools']

export interface Config {
  /** Absolute path; one JSON line is appended per checked result. */
  statsFile: string
  index: IndexKind
  /** Results shorter than this are never checked. */
  minChars?: number
  bloomCapacity?: number
  bloomErrorRate?: number
}

export function apply(ctx: Context, config: Config): void {
  if (typeof config?.statsFile !== 'string' || !config.statsFile.startsWith('/')) throw new Error('dedup-exact: statsFile must be an absolute path')
  if (config.index !== 'bloom' && config.index !== 'map') throw new Error(`dedup-exact: index must be 'bloom' or 'map' (got ${String(config.index)})`)
  const minChars = config.minChars ?? 200
  const bloomCapacity = config.bloomCapacity ?? 10000
  const bloomErrorRate = config.bloomErrorRate ?? 0.01
  if (!Number.isInteger(minChars) || minChars < 1) throw new Error(`dedup-exact: minChars must be a positive integer (got ${minChars})`)
  if (!Number.isInteger(bloomCapacity) || bloomCapacity < 1) throw new Error(`dedup-exact: bloomCapacity must be a positive integer (got ${bloomCapacity})`)
  if (!(bloomErrorRate > 0 && bloomErrorRate < 1)) throw new Error(`dedup-exact: bloomErrorRate must be in (0, 1) (got ${bloomErrorRate})`)
  const stat = statsWriter('dedup-exact', config.statsFile)

  const indexOf = perSession('dedup-exact', () => new ExactIndex({ index: config.index, bloomCapacity, bloomErrorRate }))

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision)) return decision
    const text = resultText(result, decision)
    if (text === undefined || text.length < minChars) return decision

    const start = performance.now()
    const check = indexOf(exec).check(text, { callId: exec.callId, toolName: exec.name })
    const micros = Math.round((performance.now() - start) * 1000)
    const reference = check.ref === undefined ? undefined : referenceText(check.ref)
    const savedChars = reference === undefined ? 0 : Math.max(0, text.length - reference.length)
    stat({ event: check.decision, callId: exec.callId, tool: exec.name, chars: text.length, savedChars, micros })
    if (reference === undefined || savedChars === 0) return decision
    return withText(decision, reference)
  })
}
