import { describe, expect, it } from 'vitest'
import { FILL_VALUE, fillDropped, paramsFor, parseConfig, trimSchema } from './core.ts'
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
    const { schema, dropped, chars, newChars } = trimSchema(bash(), drop)
    expect(schema.parameters).toEqual({ type: 'object', properties: { command: { type: 'string' } }, required: ['command'], additionalProperties: false })
    expect(dropped).toEqual(drop)
    expect(chars).toBe(JSON.stringify(bash()).length)
    expect(newChars).toBe(JSON.stringify(schema).length)
    expect(newChars).toBeLessThan(chars)
  })

  it('leaves a schema without them as the same object', () => {
    const plain: SchemaLike = { name: 'read', description: 'd', parameters: { type: 'object', properties: { path: { type: 'string' } } } }
    const result = trimSchema(plain, drop)
    expect(result.schema).toBe(plain)
    expect(result).toMatchObject({ dropped: [], chars: JSON.stringify(plain).length, newChars: JSON.stringify(plain).length })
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

describe('parseConfig', () => {
  const ok = { dropParams: { '*': ['sandbox_permissions', 'justification'], bash: ['description'] }, statsFile: '/s.jsonl' }
  it('accepts dropParams per tool', () => expect(parseConfig(ok)).toEqual(ok))
  it.each([
    [{ ...ok, dropParams: undefined }],
    [{ ...ok, dropParams: {} }],
    [{ ...ok, dropParams: ['description'] }],
    [{ ...ok, dropParams: { bash: [] } }],
    [{ ...ok, dropParams: { bash: [''] } }],
    [{ ...ok, dropParams: { bash: 'description' } }],
    [{ ...ok, statsFile: 'rel' }],
    [{ ...ok, extra: 1 }],
  ])('rejects %j', (config) => {
    expect(() => parseConfig(config)).toThrow(/schema-trim: (dropParams|statsFile|unknown)/)
  })
})

describe('paramsFor', () => {
  const dropParams = { '*': ['sandbox_permissions', 'justification'], bash: ['description', 'justification'] }
  it('joins the parameters for every tool with the tool\'s own, without duplicates', () => {
    expect(paramsFor(dropParams, 'bash')).toEqual(['sandbox_permissions', 'justification', 'description'])
    expect(paramsFor(dropParams, 'read')).toEqual(['sandbox_permissions', 'justification'])
  })
  it('has nothing for a tool when there is no `*` entry and no entry of its own', () => {
    expect(paramsFor({ bash: ['description'] }, 'read')).toEqual([])
  })
  it('keeps a per-tool parameter off other tools', () => {
    const read: SchemaLike = { name: 'read', description: 'd', parameters: { type: 'object', properties: { description: { type: 'string' } }, required: ['description'] } }
    const trimmed = trimSchema(read, paramsFor({ bash: ['description'] }, 'read'))
    expect(trimmed.schema).toBe(read)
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
