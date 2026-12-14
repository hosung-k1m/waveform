// run-hints' logic as pure functions, free of dsh's context.
import { absolutePath, readConfig, stringList } from '../../shared/config.ts'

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
  return readConfig<Config>('run-hints', config, {
    hints: stringList('non-empty single-line strings', hint => hint.trim() !== '' && !hint.includes('\n')),
    statsFile: absolutePath(),
  })
}

/** The hints as one user message, one hint per line. */
export function injectionFor(hints: readonly string[]): HintsInjection {
  return { role: 'user', content: [{ type: 'text', text: hints.join('\n') }], source: { kind: 'run-hints', form: 'instructions' } }
}
