// workspace-preview: injects a listing of the working directory and the full text of its small files before the first
// model request, in the form of dsh's `read` output, so the model need not spend round trips on `ls` and `read`.
//
// Files are read through ctx.fs (the same service the `read` tool uses), and each inlined file is recorded with
// `fs/observed`, exactly as `read` does, so the observation policy lets `edit` act on it without another read.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { FsTarget } from '@deepseek-ai/dsh-fs'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-working-directory'
import { randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { injectionFor, inlineFiles, parseConfig, renderPreview, statsLine, withInjections } from './core.ts'
import type { Config, Entry } from './core.ts'

export const name = 'token-opt-workspace-preview'
export const inject = ['agents', 'fs', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const decided = new WeakSet<Agent>()

  /** Depth-first walk in the backend's name order, stopping at maxEntries; directories below maxDepth are not opened. */
  async function walk(root: FsTarget, signal: AbortSignal, limits: Config): Promise<{ entries: Entry[]; targets: Map<string, FsTarget>; truncated: boolean }> {
    const entries: Entry[] = []
    const targets = new Map<string, FsTarget>()
    let truncated = false
    async function visit(dir: FsTarget, prefix: string, depth: number): Promise<void> {
      for (const child of await ctx.fs.listDir(dir, signal)) {
        if (entries.length >= limits.maxEntries) { truncated = true; return }
        const path = `${prefix}${child.name}`
        entries.push({ path, type: child.type, ...child.size === undefined ? {} : { size: child.size } })
        targets.set(path, child.target)
        if (child.type !== 'directory') continue
        if (depth >= limits.maxDepth) truncated = true
        else await visit(child.target, `${path}/`, depth + 1)
        if (truncated && entries.length >= limits.maxEntries) return
      }
    }
    await visit(root, '', 1)
    return { entries, targets, truncated }
  }

  // Prepended, like skill-preload: dsh persists what a pre-step returns, so every later request repeats this prefix
  // byte for byte; we decide once per agent.
  ctx.on('agent/pre-step', async ({ agent, signal }, next): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || decided.has(agent)) return decision
    decided.add(agent)
    const started = performance.now()
    signal.throwIfAborted()
    const cwd = await ctx.workingDirectory.ensure(agent, signal)
    const root = await ctx.fs.resolve('.', { cwd, signal })
    const { entries, targets, truncated } = await walk(root, signal, config)
    const target = (entry: Entry): FsTarget => targets.get(entry.path) ?? (() => { throw new Error(`workspace-preview: no target for ${entry.path}`) })()
    const inlined = await inlineFiles(entries, config, entry => ctx.fs.readBytes(target(entry), signal, config.maxFileBytes))
    // The actor is the shape `read` passes as its tool execution; the observation policy only needs agent.session.
    for (const file of inlined.files) {
      const info = await ctx.fs.stat(target(file.entry), signal)
      if (info?.type === 'file') ctx.emit('fs/observed', target(file.entry), { kind: 'present', version: info.version }, { agent })
    }
    const text = renderPreview(entries, truncated, inlined, entry => config.relativePaths === true ? entry.path : ctx.fs.processPath(target(entry)))
    appendFileSync(config.statsFile, statsLine({
      event: 'injected', entries: entries.length, truncated, files: inlined.files.length, bytes: inlined.bytes,
      skipped: inlined.skipped.length, chars: text.length, micros: Math.round((performance.now() - started) * 1000),
    }))
    return { ...decision, messages: withInjections(decision.messages, [{ id: randomUUID(), ...injectionFor(text) } as unknown as UserMessage]) }
  }, { prepend: true })
}
