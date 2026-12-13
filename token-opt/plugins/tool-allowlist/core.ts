// tool-allowlist's logic as pure functions, free of dsh's context.
import { sectionsToDrop } from '../tool-select/core.ts'

export interface Config {
  readonly allow: readonly string[]
  readonly statsFile: string
}

export interface Plan {
  readonly allowed: string[]
  readonly denied: string[]
  readonly droppedSections: string[]
}

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => key !== 'allow' && key !== 'statsFile')
  if (unknown.length > 0) throw new Error(`tool-allowlist: unknown config keys ${JSON.stringify(unknown)}`)
  const { allow, statsFile } = record
  if (!Array.isArray(allow) || allow.length === 0 || allow.some(name => typeof name !== 'string' || name === '')) {
    throw new Error(`tool-allowlist: allow must be a non-empty array of tool names, got ${JSON.stringify(allow)}`)
  }
  if (new Set(allow).size !== allow.length) throw new Error(`tool-allowlist: allow has duplicate names: ${JSON.stringify(allow)}`)
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) {
    throw new Error(`tool-allowlist: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`)
  }
  return { allow: allow as string[], statsFile }
}

/** What to allow, deny and drop given the registered tools; throws when an allowed name is not registered. */
export function plan(registered: readonly string[], allow: readonly string[]): Plan {
  const known = new Set(registered)
  const missing = allow.filter(name => !known.has(name))
  if (missing.length > 0) throw new Error(`tool-allowlist: allow names tools that are not registered: ${JSON.stringify(missing)}`)
  const allowed = new Set(allow)
  return {
    allowed: [...allow],
    denied: registered.filter(name => !allowed.has(name)),
    droppedSections: sectionsToDrop(known, allowed),
  }
}
