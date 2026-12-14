// path-relativize's logic as pure functions, free of dsh's context. The harness writes the absolute path of every file
// a `read`, `write`, `read_image` or `edit` touched into the result. A run's working directory is different in every
// run, so those characters are never cache-shared; the tools resolve a relative path against the working directory,
// so the relative path says the same.

export interface Config {
  readonly statsFile: string
}

/** The tools whose results carry a path the harness itself wrote. */
export const TOOLS = ['read', 'write', 'read_image', 'edit'] as const

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => key !== 'statsFile')
  if (unknown.length > 0) throw new Error(`path-relativize: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) {
    throw new Error(`path-relativize: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`)
  }
  return { statsFile }
}

/** The path relative to `root` when it is inside it; otherwise the path itself. */
export function relativePath(path: string, root: string): string {
  if (root === '/' || root.endsWith('/')) throw new Error(`path-relativize: root must be an absolute path other than / without a trailing slash, got ${JSON.stringify(root)}`)
  return path.startsWith(`${root}/`) && path.length > root.length + 1 ? path.slice(root.length + 1) : path
}

const ENVELOPE_PATH = /^<path>([^\n]*)<\/path>(?=\n)/
const EDIT_SENTENCE = /^The file (.+?) has been updated/

/** The result text with the path the tool wrote made relative to `root`; unchanged when it names none or one outside. */
export function relativizeText(tool: string, text: string, root: string): string {
  if (tool === 'edit') {
    return text.replace(EDIT_SENTENCE, (whole, path: string) => whole.replace(path, relativePath(path, root)))
  }
  if (tool === 'read' || tool === 'write' || tool === 'read_image') {
    return text.replace(ENVELOPE_PATH, (_whole, path: string) => `<path>${relativePath(path, root)}</path>`)
  }
  return text
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'path-relativize', ...fields })}\n`
}
