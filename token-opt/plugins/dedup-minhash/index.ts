// dedup-minhash: replaces runs of lines a tool result shares with an earlier result of the same session by a compact
// reference, keeping every other line. Hooks tools/post-execute.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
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
  mkdirSync(dirname(config.statsFile), { recursive: true })

  const sessions = new Map<string, MinHashIndex>()

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text')) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')
    if (text.length < minChars) return decision

    const sessionId = exec.agent?.session.header.id
    if (sessionId === undefined) throw new Error(`dedup-minhash: no session id for ${exec.name} ${exec.callId}`)
    let index = sessions.get(sessionId)
    if (index === undefined) {
      index = new MinHashIndex({ numHashes, rows, minRunLines, minSavedChars })
      sessions.set(sessionId, index)
    }

    const start = performance.now()
    const check = index.check(text, { callId: exec.callId, toolName: exec.name })
    const micros = Math.round((performance.now() - start) * 1000)
    appendFileSync(config.statsFile, JSON.stringify({
      plugin: 'dedup-minhash', event: check.text === undefined ? 'keep' : 'rewrite', callId: exec.callId, tool: exec.name, chars: text.length,
      candidates: check.candidates, verified: check.verified, falseCandidates: check.falseCandidates,
      runsReplaced: check.runsReplaced, savedChars: check.savedChars, micros,
    }) + '\n')
    if (check.text === undefined) return decision
    return { kind: 'accept', content: [{ type: 'text', text: check.text }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  })
}
