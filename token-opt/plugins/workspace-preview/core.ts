// workspace-preview's logic as pure functions, free of dsh's context so it can be tested and replayed offline.
import { absolutePath, bool, positiveInt, readConfig } from '../../shared/config.ts'
import { renderFile } from '../../shared/read-format.ts'

export interface Config {
  readonly maxDepth: number
  readonly maxEntries: number
  readonly maxFileBytes: number
  readonly maxTotalBytes: number
  /** Print each inlined file's path relative to the working directory instead of absolute. */
  readonly relativePaths: boolean
  readonly statsFile: string
}

/** One listed path, relative to the working directory; directories end the listing line with `/`. */
export interface Entry {
  readonly path: string
  readonly type: 'file' | 'directory' | 'other'
  readonly size?: number
}

/** A file whose full text goes into the preview, with the path the `read` tool would print for it. */
export interface InlinedFile {
  readonly entry: Entry
  readonly text: string
}

export interface Inlined {
  readonly files: readonly InlinedFile[]
  /** Files left out of the contents: binary, over maxFileBytes, or past the maxTotalBytes budget. */
  readonly skipped: readonly Entry[]
  readonly bytes: number
}

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  return readConfig<Config>('workspace-preview', config, {
    maxDepth: positiveInt(),
    maxEntries: positiveInt(),
    maxFileBytes: positiveInt(),
    maxTotalBytes: positiveInt(),
    relativePaths: bool(false),
    statsFile: absolutePath(),
  })
}

/** One directory child as the filesystem lists it; `target` is what to list or read next. */
export interface Listed<T> {
  readonly name: string
  readonly type: Entry['type']
  readonly size?: number
  readonly target: T
}

/**
 * Depth-first walk in the lister's name order, stopping at maxEntries; directories below maxDepth are not opened.
 * `targets` maps each entry's path to what `listDir` returned for it.
 */
export async function walk<T>(
  root: T,
  listDir: (dir: T) => Promise<readonly Listed<T>[]>,
  limits: Pick<Config, 'maxDepth' | 'maxEntries'>,
): Promise<{ entries: Entry[]; targets: Map<string, T>; truncated: boolean }> {
  const entries: Entry[] = []
  const targets = new Map<string, T>()
  let truncated = false
  async function visit(dir: T, prefix: string, depth: number): Promise<void> {
    for (const child of await listDir(dir)) {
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

/** The bytes as text, or undefined when they hold a NUL byte or are not valid UTF-8 (a binary file). */
export function decodeText(bytes: Uint8Array): string | undefined {
  if (bytes.includes(0)) return undefined
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    return undefined
  }
}

/**
 * Choose the files to inline, in listing order. A file is skipped when it is over maxFileBytes, would exceed the
 * maxTotalBytes budget, or turns out binary; later, smaller files may still fit the budget.
 */
export async function inlineFiles(
  entries: readonly Entry[],
  config: Pick<Config, 'maxFileBytes' | 'maxTotalBytes'>,
  read: (entry: Entry) => Promise<Uint8Array>,
): Promise<Inlined> {
  const files: InlinedFile[] = []
  const skipped: Entry[] = []
  let bytes = 0
  for (const entry of entries) {
    if (entry.type !== 'file') continue
    const size = entry.size ?? Infinity
    if (size > config.maxFileBytes || bytes + size > config.maxTotalBytes) {
      skipped.push(entry)
      continue
    }
    const raw = await read(entry)
    const text = decodeText(raw)
    if (text === undefined || bytes + raw.length > config.maxTotalBytes) {
      skipped.push(entry)
      continue
    }
    bytes += raw.length
    files.push({ entry, text })
  }
  return { files, skipped, bytes }
}

/** One listing line per entry: relative path, then the byte size for a file. */
export function renderListing(entries: readonly Entry[], truncated: boolean): string {
  const lines = entries.map(entry => entry.type === 'directory' ? `${entry.path}/` : entry.size === undefined ? entry.path : `${entry.path} (${entry.size} bytes)`)
  if (truncated) lines.push('(listing truncated: more entries exist than are shown)')
  return lines.length > 0 ? lines.join('\n') : '(empty)'
}

/** The whole injected turn. `displayPath` maps an entry to the path the `read` tool prints. */
export function renderPreview(
  entries: readonly Entry[],
  truncated: boolean,
  inlined: Inlined,
  displayPath: (entry: Entry) => string,
): string {
  const parts = [
    '<workspace_preview>',
    "These are the working directory's files as they were when the session started.",
    '',
    '<listing>',
    renderListing(entries, truncated),
    '</listing>',
  ]
  for (const file of inlined.files) parts.push('', renderFile(displayPath(file.entry), file.text))
  if (inlined.skipped.length > 0) {
    parts.push('', `Not inlined (binary, too large, or over budget; use read): ${inlined.skipped.map(entry => entry.path).join(', ')}`)
  }
  parts.push('</workspace_preview>')
  return parts.join('\n')
}

/** The injection as a user message, with a source kind of its own: its text holds the run's paths, so it is not a skill. */
export function injectionFor(text: string) {
  return {
    role: 'user' as const,
    content: [{ type: 'text' as const, text }] as const,
    source: { kind: 'workspace-preview' as const, form: 'instructions' as const },
  }
}
