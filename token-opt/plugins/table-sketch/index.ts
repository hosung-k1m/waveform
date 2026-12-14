// table-sketch: replaces a `read` of a whole delimited table with its header, first rows and a per-column summary
// (its most frequent values). Hooks tools/post-execute and rewrites only the result being
// inserted. A read with offset or limit, or of a file the agent wrote itself, is left alone.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-working-directory'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { isSketchableRead, parseConfig, sketchTable, statsLine } from './core.ts'

export const name = 'token-opt-table-sketch'
export const inject = ['tools', 'fs', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const written = new Map<string, Set<string>>()

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    if (exec.name !== 'write' && exec.name !== 'read') return decision
    const agent = exec.agent
    if (agent === undefined) throw new Error(`table-sketch: no agent for ${exec.name} ${exec.callId}`)
    const filePath = (exec.arguments as { file_path?: unknown } | null)?.file_path
    if (typeof filePath !== 'string') throw new Error(`table-sketch: ${exec.name} ${exec.callId} has no file_path`)
    // Resolved the way the tools resolve it, so `out.csv` and its absolute path are the same file.
    const cwd = await ctx.workingDirectory.ensure(agent, exec.signal)
    const path = ctx.fs.processPath(await ctx.fs.resolve(filePath, { cwd, signal: exec.signal }))
    let paths = written.get(agent.session.header.id)
    if (paths === undefined) {
      paths = new Set()
      written.set(agent.session.header.id, paths)
    }
    if (exec.name === 'write') {
      paths.add(path)
      return decision
    }

    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text') || !isSketchableRead(exec.arguments, path, paths)) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')
    const start = performance.now()
    const sketch = sketchTable(text, config)
    const micros = Math.round((performance.now() - start) * 1000)
    const replaced = sketch !== undefined && sketch.text.length < text.length
    appendFileSync(config.statsFile, statsLine({
      callId: exec.callId, path, chars: text.length, newChars: replaced ? sketch.text.length : text.length,
      rows: sketch?.rows ?? 0, columns: sketch?.columns ?? 0, micros,
    }))
    if (!replaced) return decision
    return { kind: 'accept', content: [{ type: 'text', text: sketch.text }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  })
}
