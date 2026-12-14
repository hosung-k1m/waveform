// schema-trim core: pure logic, no dsh context. Drops named parameters from tool schemas as sent to the model.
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
  /** Characters of the serialized schema removed. */
  savedChars: number
}

export function validateDropParams(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0 || value.some(name => typeof name !== 'string' || name === '')) {
    throw new Error(`schema-trim: dropParams must be a non-empty list of parameter names, got ${JSON.stringify(value)}`)
  }
  return value as string[]
}

/** The schema without the named parameters and their `required` entries; the input is never mutated. */
export function trimSchema<T extends SchemaLike>(schema: T, dropParams: readonly string[]): Trim<T> {
  const { properties, required } = schema.parameters as { properties?: Record<string, unknown>; required?: string[] }
  const dropped = dropParams.filter(name => properties !== undefined && Object.hasOwn(properties, name))
  const drop = new Set(dropParams)
  const staleRequired = required?.some(name => drop.has(name)) === true
  if (dropped.length === 0 && !staleRequired) return { schema, dropped, savedChars: 0 }
  const parameters: Record<string, unknown> = { ...schema.parameters }
  if (properties !== undefined) parameters.properties = Object.fromEntries(Object.entries(properties).filter(([name]) => !drop.has(name)))
  if (required !== undefined) parameters.required = required.filter(name => !drop.has(name))
  const trimmed = { ...schema, parameters }
  return { schema: trimmed, dropped, savedChars: JSON.stringify(schema).length - JSON.stringify(trimmed).length }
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
