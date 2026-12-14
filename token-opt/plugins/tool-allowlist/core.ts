// tool-allowlist's logic as pure functions, free of dsh's context.
import { absolutePath, readConfig, stringList } from '../../shared/config.ts'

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
  const parsed = readConfig<Config>('tool-allowlist', config, { allow: stringList('tool names'), statsFile: absolutePath() })
  if (new Set(parsed.allow).size !== parsed.allow.length) throw new Error(`tool-allowlist: allow has duplicate names: ${JSON.stringify(parsed.allow)}`)
  return parsed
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

/** Guidance sections that belong to a group of tools, keyed by the section name the tool plugin registers. */
export const SECTION_TOOLS: Readonly<Record<string, readonly string[]>> = {
  'tool:jobs': ['job_list', 'job_output', 'job_kill'],
  'tool:goal': ['create_goal', 'update_goal', 'get_goal'],
  'tool:web_fetch': ['web_fetch'],
  'tool:web_search': ['web_search'],
  'tool:grep': ['grep'],
  'tool:glob': ['glob'],
  'tool:read': ['read'],
  'tool:write': ['write'],
  'tool:edit': ['edit'],
  'tool:bash': ['bash'],
}

/** Sections to drop: those with registered tools of which none is offered. */
export function sectionsToDrop(registered: ReadonlySet<string>, offered: ReadonlySet<string>): string[] {
  return Object.entries(SECTION_TOOLS)
    .filter(([, tools]) => tools.some(tool => registered.has(tool)) && !tools.some(tool => offered.has(tool)))
    .map(([section]) => section)
}
