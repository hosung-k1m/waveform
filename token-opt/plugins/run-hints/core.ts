// run-hints' logic as pure functions, free of dsh's context.

export interface Config {
  readonly hints: readonly string[]
  readonly statsFile: string
}

/** The user message injected on an agent's first step. */
export interface HintsInjection {
  readonly role: 'user'
  readonly content: readonly [{ readonly type: 'text'; readonly text: string }]
  readonly source: { readonly kind: 'run-hints'; readonly form: 'instructions' }
}

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => key !== 'hints' && key !== 'statsFile')
  if (unknown.length > 0) throw new Error(`run-hints: unknown config keys ${JSON.stringify(unknown)}`)
  const { hints, statsFile } = record
  if (!Array.isArray(hints) || hints.length === 0 || hints.some(hint => typeof hint !== 'string' || hint.trim() === '' || hint.includes('\n'))) {
    throw new Error(`run-hints: hints must be a non-empty array of non-empty single-line strings, got ${JSON.stringify(hints)}`)
  }
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) {
    throw new Error(`run-hints: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`)
  }
  return { hints: hints as string[], statsFile }
}

/** The hints as one user message, one hint per line. */
export function injectionFor(hints: readonly string[]): HintsInjection {
  return { role: 'user', content: [{ type: 'text', text: hints.join('\n') }], source: { kind: 'run-hints', form: 'instructions' } }
}
