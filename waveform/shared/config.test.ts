import { describe, expect, it } from 'vitest'
import { absolutePath, bool, fraction, nonNegativeInt, positiveInt, readConfig, stringList } from './config.ts'

interface Demo {
  readonly statsFile: string
  readonly n: number
  readonly m: number
  readonly on: boolean
  readonly rate: number
  readonly names: readonly string[]
}
const spec = { statsFile: absolutePath(), n: positiveInt(3), m: nonNegativeInt(0), on: bool(false), rate: fraction({ closed: true }, 0.5), names: stringList('names') }
const ok = { statsFile: '/s', names: ['a'] }
const read = (raw: unknown) => readConfig<Demo>('demo', raw, spec)

describe('readConfig', () => {
  it('applies the defaults and keeps what is given', () => {
    expect(read(ok)).toEqual({ statsFile: '/s', n: 3, m: 0, on: false, rate: 0.5, names: ['a'] })
    expect(read({ ...ok, n: 7, m: 2, on: true, rate: 1 })).toMatchObject({ n: 7, m: 2, on: true, rate: 1 })
  })
  it('rejects an unknown key, naming the plugin', () => {
    expect(() => read({ ...ok, nope: 1 })).toThrow('demo: unknown config keys ["nope"]')
  })
  it('rejects a missing required key and a config that is not an object', () => {
    expect(() => read({ names: ['a'] })).toThrow('demo: statsFile must be an absolute path, got undefined')
    expect(() => read(undefined)).toThrow('demo: statsFile')
    expect(() => read([])).toThrow('demo: config must be an object')
  })
  it.each([
    [{ statsFile: 'rel' }, 'statsFile must be an absolute path'],
    [{ n: 0 }, 'n must be a positive integer'],
    [{ n: 1.5 }, 'n must be a positive integer'],
    [{ m: -1 }, 'm must be a non-negative integer'],
    [{ on: 'yes' }, 'on must be a boolean'],
    [{ rate: 0 }, 'rate must be in (0, 1]'],
    [{ rate: 1.1 }, 'rate must be in (0, 1]'],
    [{ names: [] }, 'names must be a non-empty array of names'],
    [{ names: [''] }, 'names must be a non-empty array of names'],
  ])('rejects %j', (override, message) => {
    expect(() => read({ ...ok, ...override })).toThrow(message)
  })
  it('keeps a default off a value that is present but wrong', () => {
    expect(() => read({ ...ok, n: null })).toThrow('n must be a positive integer')
  })
})

describe('fraction', () => {
  it('is open at 1 unless closed', () => {
    expect(() => readConfig('demo', { rate: 1 }, { rate: fraction({}) })).toThrow('rate must be in (0, 1)')
  })
})
