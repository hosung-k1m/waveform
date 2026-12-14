// Config reading shared by the plugins: a spec names every key with its validator and default, unknown keys are
// rejected, and every error names the plugin and the key. Cross-key checks stay in the plugin.

/** Validates one config value; throws with the plugin and key named. */
type Check<T> = (plugin: string, key: string, value: unknown) => T

export interface Field<T> {
  readonly check: Check<T>
  /** Used when the key is absent; a field without one is required. */
  readonly default?: T
}

export type Spec<T> = { readonly [K in keyof T]-?: Field<T[K]> }

function field<T>(check: Check<T>, def: readonly [] | readonly [T]): Field<T> {
  return def.length === 0 ? { check } : { check, default: def[0] }
}

function reject(plugin: string, key: string, expected: string, value: unknown): never {
  throw new Error(`${plugin}: ${key} must be ${expected}, got ${JSON.stringify(value)}`)
}

export const absolutePath = (): Field<string> => field((plugin, key, value) =>
  typeof value === 'string' && value.startsWith('/') ? value : reject(plugin, key, 'an absolute path', value), [])

export const positiveInt = (...def: [] | [number]): Field<number> => field((plugin, key, value) =>
  Number.isInteger(value) && (value as number) >= 1 ? value as number : reject(plugin, key, 'a positive integer', value), def)

export const nonNegativeInt = (...def: [] | [number]): Field<number> => field((plugin, key, value) =>
  Number.isInteger(value) && (value as number) >= 0 ? value as number : reject(plugin, key, 'a non-negative integer', value), def)

export const bool = (...def: [] | [boolean]): Field<boolean> => field((plugin, key, value) =>
  typeof value === 'boolean' ? value : reject(plugin, key, 'a boolean', value), def)

/** A number in (0, 1), or (0, 1] with `closed`. */
export const fraction = (options: { closed?: boolean }, ...def: [] | [number]): Field<number> => field((plugin, key, value) =>
  typeof value === 'number' && value > 0 && (options.closed === true ? value <= 1 : value < 1) ? value : reject(plugin, key, options.closed === true ? 'in (0, 1]' : 'in (0, 1)', value), def)

/** A non-empty list of strings that `accept` allows. */
export const stringList = (description: string, accept: (item: string) => boolean = item => item !== ''): Field<readonly string[]> => field((plugin, key, value) =>
  Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string' && accept(item)) ? value as string[] : reject(plugin, key, `a non-empty array of ${description}`, value), [])

/** Validate `raw` against `spec`, apply the defaults and throw on an unknown key or a bad value. */
export function readConfig<T extends object>(plugin: string, raw: unknown, spec: Spec<T>): Readonly<T> {
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) throw new Error(`${plugin}: config must be an object, got ${JSON.stringify(raw)}`)
  const record = (raw ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => !Object.hasOwn(spec, key))
  if (unknown.length > 0) throw new Error(`${plugin}: unknown config keys ${JSON.stringify(unknown)}`)
  const config: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(spec) as [string, Field<unknown>][]) {
    const value = record[key]
    config[key] = value === undefined && 'default' in entry ? entry.default : entry.check(plugin, key, value)
  }
  return config as T
}
