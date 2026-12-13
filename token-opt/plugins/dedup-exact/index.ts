// dedup-exact: replaces a tool result whose text is identical to an earlier result of the same session with a short
// reference to that call. Hooks tools/post-execute.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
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
  mkdirSync(dirname(config.statsFile), { recursive: true })

  const sessions = new Map<string, ExactIndex>()

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text')) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')
    if (text.length < minChars) return decision

    const sessionId = exec.agent?.session.header.id
    if (sessionId === undefined) throw new Error(`dedup-exact: no session id for ${exec.name} ${exec.callId}`)
    let index = sessions.get(sessionId)
    if (index === undefined) {
      index = new ExactIndex({ index: config.index, bloomCapacity, bloomErrorRate })
      sessions.set(sessionId, index)
    }

    const start = performance.now()
    const check = index.check(text, { callId: exec.callId, toolName: exec.name })
    const micros = Math.round((performance.now() - start) * 1000)
    const reference = check.ref === undefined ? undefined : referenceText(check.ref)
    const savedChars = reference === undefined ? 0 : Math.max(0, text.length - reference.length)
    appendFileSync(config.statsFile, JSON.stringify({
      plugin: 'dedup-exact', event: check.decision, callId: exec.callId, tool: exec.name, chars: text.length, savedChars, micros,
    }) + '\n')
    if (reference === undefined || savedChars === 0) return decision
    return { kind: 'accept', content: [{ type: 'text', text: reference }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  })
}
