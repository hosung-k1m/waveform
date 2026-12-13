// skill-preload's logic as pure functions, free of dsh's context so the offline estimator can replay it.

/** What the catalog tells about one skill: its name and whether the model may load it. */
export interface CatalogSkill {
  readonly name: string
  readonly modelInvocable: boolean
}

/** The user message dsh itself injects when the user invokes a skill directly. */
export interface SkillInjection {
  readonly role: 'user'
  readonly content: readonly [{ readonly type: 'text'; readonly text: string }]
  readonly source: { readonly kind: 'skill-invocation'; readonly name: string; readonly form: 'instructions' }
}

export interface Config {
  readonly maxSkills: number
  readonly dropCatalog: boolean
  readonly statsFile: string
}

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const { maxSkills, dropCatalog, statsFile } = (config ?? {}) as Record<string, unknown>
  if (typeof maxSkills !== 'number' || !Number.isInteger(maxSkills) || maxSkills < 0) {
    throw new Error(`skill-preload: maxSkills must be a non-negative integer, got ${JSON.stringify(maxSkills)}`)
  }
  if (typeof dropCatalog !== 'boolean') {
    throw new Error(`skill-preload: dropCatalog must be a boolean, got ${JSON.stringify(dropCatalog)}`)
  }
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) {
    throw new Error(`skill-preload: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`)
  }
  return { maxSkills, dropCatalog, statsFile }
}

/** The names to preload, or undefined when the catalog holds more than maxSkills skills. */
export function selectPreload(catalog: readonly CatalogSkill[], maxSkills: number): string[] | undefined {
  const names = catalog.filter(skill => skill.modelInvocable).map(skill => skill.name)
  return names.length > maxSkills ? undefined : names
}

/** The skill's rendered `<skill_content>` block as a direct-invocation message (dsh's `skill-invocation` source). */
export function injectionFor(name: string, text: string): SkillInjection {
  return { role: 'user', content: [{ type: 'text', text }], source: { kind: 'skill-invocation', name, form: 'instructions' } }
}

/** The step's messages with the injections after them; the messages themselves are never altered. */
export function withInjections<T>(messages: readonly T[], injections: readonly T[]): T[] {
  return [...messages, ...injections]
}

/** Whether a `tool/call` event is a `skill` call for a skill already preloaded; returns its name. */
export function repeatedSkillCall(call: { name: string; arguments: string }, preloaded: ReadonlySet<string>): string | undefined {
  if (call.name !== 'skill') return undefined
  const { name } = JSON.parse(call.arguments) as { name?: unknown }
  return typeof name === 'string' && preloaded.has(name) ? name : undefined
}

/** The messages without dsh's skill-catalog messages (source kind `skill-catalog`). */
export function withoutCatalog<T extends { readonly source: { readonly kind: string } }>(messages: readonly T[]): T[] {
  return messages.filter(message => message.source.kind !== 'skill-catalog')
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'skill-preload', ...fields })}\n`
}
