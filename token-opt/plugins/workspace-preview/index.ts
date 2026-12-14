// workspace-preview: injects a listing of the working directory and the full text of its small files before the first
// model request, in the form of dsh's `read` output, so the model need not spend round trips on `ls` and `read`.
//
// Files are read through ctx.fs (the same service the `read` tool uses), and each inlined file is recorded with
// `fs/observed`, exactly as `read` does, so the observation policy lets `edit` act on it without another read.
import type { Context } from '@deepseek-ai/cordis'
import type { FsTarget } from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-working-directory'
import { appendOnFirstStep, injectedMessage } from '../../shared/inject.ts'
import { statsWriter } from '../../shared/stats.ts'
import { injectionFor, inlineFiles, parseConfig, renderPreview, walk } from './core.ts'
import type { Entry } from './core.ts'

export const name = 'token-opt-workspace-preview'
export const inject = ['agents', 'fs', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('workspace-preview', config.statsFile)

  appendOnFirstStep(ctx, async ({ agent, signal }) => {
    const started = performance.now()
    signal.throwIfAborted()
    const cwd = await ctx.workingDirectory.ensure(agent, signal)
    const root = await ctx.fs.resolve('.', { cwd, signal })
    const { entries, targets, truncated } = await walk(root, async dir => (await ctx.fs.listDir(dir, signal)).map(child => ({
      name: child.name, type: child.type, target: child.target, ...child.size === undefined ? {} : { size: child.size },
    })), config)
    const target = (entry: Entry): FsTarget => targets.get(entry.path) ?? (() => { throw new Error(`workspace-preview: no target for ${entry.path}`) })()
    const inlined = await inlineFiles(entries, config, entry => ctx.fs.readBytes(target(entry), signal, config.maxFileBytes))
    // The actor is the shape `read` passes as its tool execution; the observation policy only needs agent.session.
    for (const file of inlined.files) {
      const info = await ctx.fs.stat(target(file.entry), signal)
      if (info?.type === 'file') ctx.emit('fs/observed', target(file.entry), { kind: 'present', version: info.version }, { agent })
    }
    const text = renderPreview(entries, truncated, inlined, entry => config.relativePaths ? entry.path : ctx.fs.processPath(target(entry)))
    stat({
      event: 'injected', entries: entries.length, truncated, files: inlined.files.length, bytes: inlined.bytes,
      skipped: inlined.skipped.length, chars: text.length, micros: Math.round((performance.now() - started) * 1000),
    })
    return [injectedMessage(injectionFor(text))]
  })
}
