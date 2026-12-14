// table-sketch: replaces a `read` of a whole delimited table with its header, first rows and a per-column summary
// (its most frequent values). Hooks tools/post-execute and rewrites only the result being
// inserted. A read with offset or limit, or of a file the agent wrote itself, is left alone. Its listener is registered
// in `apply`, so it sits inside line-dedup's (see the README's "Listener order").
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-working-directory'
import { isModelFacing, perSession, resultText, withText } from '../../shared/result.ts'
import { statsWriter } from '../../shared/stats.ts'
import { isSketchableRead, parseConfig, sketchTable } from './core.ts'

export const name = 'token-opt-table-sketch'
export const inject = ['tools', 'fs', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('table-sketch', config.statsFile)
  // The files each session wrote, by the path the tools print.
  const writtenOf = perSession('table-sketch', () => new Set<string>())

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (!isModelFacing(exec, result, decision)) return decision
    if (exec.name !== 'write' && exec.name !== 'read') return decision
    const agent = exec.agent
    if (agent === undefined) throw new Error(`table-sketch: no agent for ${exec.name} ${exec.callId}`)
    const filePath = (exec.arguments as { file_path?: unknown } | null)?.file_path
    if (typeof filePath !== 'string') throw new Error(`table-sketch: ${exec.name} ${exec.callId} has no file_path`)
    // Resolved the way the tools resolve it, so `out.csv` and its absolute path are the same file.
    const cwd = await ctx.workingDirectory.ensure(agent, exec.signal)
    const path = ctx.fs.processPath(await ctx.fs.resolve(filePath, { cwd, signal: exec.signal }))
    const written = writtenOf(exec)
    if (exec.name === 'write') {
      written.add(path)
      return decision
    }

    const text = resultText(result, decision)
    if (text === undefined || !isSketchableRead(exec.arguments, path, written)) return decision
    const start = performance.now()
    const sketch = sketchTable(text, config)
    const micros = Math.round((performance.now() - start) * 1000)
    const replaced = sketch !== undefined && sketch.text.length < text.length
    stat({
      event: replaced ? 'sketched' : 'kept', callId: exec.callId, tool: exec.name, path, chars: text.length, newChars: replaced ? sketch.text.length : text.length,
      rows: sketch?.rows ?? 0, columns: sketch?.columns ?? 0, micros,
    })
    return replaced ? withText(decision, sketch.text) : decision
  })
}
