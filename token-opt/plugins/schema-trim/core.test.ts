import { describe, expect, it } from 'vitest'
import { FILL_VALUE, fillDropped, trimSchema, validateDropParams } from './core.ts'
import type { SchemaLike } from './core.ts'

const drop = ['sandbox_permissions', 'justification']
const bash = (): SchemaLike => ({
  name: 'bash',
  description: 'Run a command.',
  parameters: {
    type: 'object',
    properties: {
      command: { type: 'string' },
      sandbox_permissions: { type: 'string', enum: ['use_default', 'require_escalated'] },
      justification: { type: 'string', description: 'why' },
    },
    required: ['command', 'justification'],
    additionalProperties: false,
  },
})

describe('trimSchema', () => {
  it('removes the properties and their required entries', () => {
    const { schema, dropped, savedChars } = trimSchema(bash(), drop)
    expect(schema.parameters).toEqual({ type: 'object', properties: { command: { type: 'string' } }, required: ['command'], additionalProperties: false })
    expect(dropped).toEqual(drop)
    expect(savedChars).toBe(JSON.stringify(bash()).length - JSON.stringify(schema).length)
    expect(savedChars).toBeGreaterThan(0)
  })

  it('leaves a schema without them as the same object', () => {
    const plain: SchemaLike = { name: 'read', description: 'd', parameters: { type: 'object', properties: { path: { type: 'string' } } } }
    const result = trimSchema(plain, drop)
    expect(result.schema).toBe(plain)
    expect(result).toMatchObject({ dropped: [], savedChars: 0 })
  })

  it('does not mutate its input', () => {
    const input = bash()
    const before = structuredClone(input)
    trimSchema(input, drop)
    expect(input).toEqual(before)
  })

  it('is idempotent and byte-identical on every call', () => {
    const once = trimSchema(bash(), drop).schema
    const again = trimSchema(once, drop)
    expect(again.schema).toBe(once)
    expect(again.dropped).toEqual([])
    expect(JSON.stringify(trimSchema(bash(), drop).schema)).toBe(JSON.stringify(once))
  })

  it('handles a schema with no required list', () => {
    const schema: SchemaLike = { name: 'x', description: 'd', parameters: { type: 'object', properties: { justification: {}, a: {} } } }
    expect(trimSchema(schema, drop).schema.parameters).toEqual({ type: 'object', properties: { a: {} } })
  })
})

describe('validateDropParams', () => {
  it('rejects a missing, empty or non-string list', () => {
    for (const bad of [undefined, [], [''], [1], 'justification']) expect(() => validateDropParams(bad)).toThrow(/dropParams/)
  })
})

describe('fillDropped', () => {
  const parameters = { type: 'object', properties: { description: { type: 'string' }, command: { type: 'string' }, timeoutMs: { type: 'number' } }, required: ['description', 'command', 'timeoutMs'] }

  it('fills a dropped required string parameter the call omits, without mutating the arguments', () => {
    const args = Object.freeze({ command: 'ls' })
    expect(fillDropped(args, parameters, ['description'])).toEqual({ command: 'ls', description: FILL_VALUE })
    expect(args).toEqual({ command: 'ls' })
  })

  it('leaves a call that passes the parameter, a parameter that was not dropped and a non-string parameter alone', () => {
    expect(fillDropped({ command: 'ls', description: 'List' }, parameters, ['description'])).toBeUndefined()
    expect(fillDropped({ description: 'List' }, parameters, ['description'])).toBeUndefined()
    expect(fillDropped({ command: 'ls' }, parameters, ['sandbox_permissions'])).toBeUndefined()
    expect(fillDropped({ command: 'ls', description: 'List' }, parameters, ['timeoutMs'])).toBeUndefined()
  })

  it('leaves a dropped parameter that the schema does not require alone', () => {
    expect(fillDropped({ command: 'ls' }, { ...parameters, required: ['command'] }, ['description'])).toBeUndefined()
  })

  it('ignores arguments that are not an object', () => {
    expect(fillDropped(undefined, parameters, ['description'])).toBeUndefined()
    expect(fillDropped(['ls'], parameters, ['description'])).toBeUndefined()
  })
})
