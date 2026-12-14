// schema-trim core: pure logic, no dsh context. Drops named parameters from tool schemas as sent to the model.
import { absolutePath, readConfig } from '../../shared/config.ts'
import type { Field } from '../../shared/config.ts'

export interface SchemaLike {
  name: string
  description: string
  parameters: Record<string, unknown>
  deferLoading?: true
}

export interface Trim<T extends SchemaLike> {
  schema: T
  /** The dropped parameters that the schema actually carried. */
  dropped: string[]
  /** Characters of the serialized schema before the trim. */
  chars: number
  /** Characters of the serialized schema after it. */
  newChars: number
}

/** Parameter names to drop per tool name; the key `*` applies to every tool. */
export type DropParams = Readonly<Record<string, readonly string[]>>

export interface Config {
  readonly dropParams: DropParams
  readonly statsFile: string
}

/** The tool key whose parameters are dropped from every tool. */
export const EVERY_TOOL = '*'

const dropParams: Field<DropParams> = {
  check: (plugin, key, value) => {
    const entries = typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.entries(value) : []
    const valid = entries.length > 0 && entries.every(([tool, names]) => tool !== '' && Array.isArray(names) && names.length > 0 && names.every(name => typeof name === 'string' && name !== ''))
    if (!valid) throw new Error(`${plugin}: ${key} must be a non-empty object of tool name (or "${EVERY_TOOL}") to a non-empty array of parameter names, got ${JSON.stringify(value)}`)
    return value as DropParams
  },
}

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  return readConfig<Config>('schema-trim', config, { dropParams, statsFile: absolutePath() })
}

/** The parameter names to drop from `tool`: those for every tool and those for the tool itself. */
export function paramsFor(drop: DropParams, tool: string): string[] {
  return [...new Set([...drop[EVERY_TOOL] ?? [], ...Object.hasOwn(drop, tool) ? drop[tool] as readonly string[] : []])]
}

/** The schema without the named parameters and their `required` entries; the input is never mutated. */
export function trimSchema<T extends SchemaLike>(schema: T, dropParams: readonly string[]): Trim<T> {
  const { properties, required } = schema.parameters as { properties?: Record<string, unknown>; required?: string[] }
  const chars = JSON.stringify(schema).length
  const dropped = dropParams.filter(name => properties !== undefined && Object.hasOwn(properties, name))
  const drop = new Set(dropParams)
  const staleRequired = required?.some(name => drop.has(name)) === true
  if (dropped.length === 0 && !staleRequired) return { schema, dropped, chars, newChars: chars }
  const parameters: Record<string, unknown> = { ...schema.parameters }
  if (properties !== undefined) parameters.properties = Object.fromEntries(Object.entries(properties).filter(([name]) => !drop.has(name)))
  if (required !== undefined) parameters.required = required.filter(name => !drop.has(name))
  const trimmed = { ...schema, parameters }
  return { schema: trimmed, dropped, chars, newChars: JSON.stringify(trimmed).length }
}

/** What a model's missing required parameter is filled with at execution once the schema no longer shows it. */
export const FILL_VALUE = 'n/a'

/**
 * The arguments with every required string parameter that `dropParams` names, and the model therefore never saw, set to
 * {@link FILL_VALUE} when absent; undefined when nothing needed filling. The input is never mutated.
 */
export function fillDropped(args: unknown, parameters: Record<string, unknown>, dropParams: readonly string[]): Record<string, unknown> | undefined {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return undefined
  const { properties, required } = parameters as { properties?: Record<string, { type?: unknown }>; required?: string[] }
  const missing = (required ?? []).filter(name => dropParams.includes(name) && properties?.[name]?.type === 'string' && !Object.hasOwn(args, name))
  if (missing.length === 0) return undefined
  return { ...args, ...Object.fromEntries(missing.map(name => [name, FILL_VALUE])) }
}
