// workspace-preview's logic as pure functions, free of dsh's context so it can be tested and replayed offline.

export interface Config {
  readonly maxDepth: number
  readonly maxEntries: number
  readonly maxFileBytes: number
  readonly maxTotalBytes: number
  /** Print each inlined file's path relative to the working directory instead of absolute; absent means absolute. */
  readonly relativePaths?: boolean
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

/** dsh's `read` tool caps a line at this many characters (READ_MAX_LINE_LENGTH). */
const MAX_LINE_LENGTH = 2000

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const raw = (config ?? {}) as Record<string, unknown>
  for (const key of ['maxDepth', 'maxEntries', 'maxFileBytes', 'maxTotalBytes'] as const) {
    const value = raw[key]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new Error(`workspace-preview: ${key} must be a positive integer, got ${JSON.stringify(value)}`)
    }
  }
  if (raw.relativePaths !== undefined && typeof raw.relativePaths !== 'boolean') {
    throw new Error(`workspace-preview: relativePaths must be a boolean, got ${JSON.stringify(raw.relativePaths)}`)
  }
  if (typeof raw.statsFile !== 'string' || !raw.statsFile.startsWith('/')) {
    throw new Error(`workspace-preview: statsFile must be an absolute path, got ${JSON.stringify(raw.statsFile)}`)
  }
  return raw as unknown as Config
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

/** The text as dsh's `read` tool shows a whole file: `<path>`/`<type>`/`<content>` envelope, `N: text` lines, footer. */
export function renderFile(displayPath: string, text: string): string {
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const numbered = lines.map((line, index) => {
    const stripped = line.endsWith('\r') ? line.slice(0, -1) : line
    const bounded = stripped.length > MAX_LINE_LENGTH ? `${stripped.slice(0, MAX_LINE_LENGTH)}... (line truncated to ${MAX_LINE_LENGTH} chars)` : stripped
    return `${index + 1}: ${bounded}`
  })
  const footer = `(End of file - total ${lines.length} lines)`
  const body = numbered.length > 0 ? `${numbered.join('\n')}\n\n${footer}` : footer
  return `<path>${displayPath}</path>\n<type>file</type>\n<content>\n${body}\n</content>`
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

/** The injection as a user message carrying an existing dsh source kind (`skill-invocation`, as skill-preload does). */
export function injectionFor(text: string) {
  return {
    role: 'user' as const,
    content: [{ type: 'text' as const, text }] as const,
    source: { kind: 'skill-invocation' as const, name: 'workspace-preview', form: 'instructions' as const },
  }
}

/** The step's messages with the injections after them; the messages themselves are never altered. */
export function withInjections<T>(messages: readonly T[], injections: readonly T[]): T[] {
  return [...messages, ...injections]
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'workspace-preview', ...fields })}\n`
}
