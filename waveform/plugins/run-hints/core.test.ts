import { describe, expect, it } from 'vitest'
import { injectionFor, parseConfig } from './core.ts'

const ok = { hints: ['a', 'b'], statsFile: '/x/stats.jsonl' }

describe('parseConfig', () => {
  it('accepts a valid config', () => {
    expect(parseConfig(ok)).toEqual(ok)
  })
  it.each([
    [{ ...ok, hints: [] }],
    [{ ...ok, hints: [''] }],
    [{ ...ok, hints: ['a\nb'] }],
    [{ ...ok, hints: 'a' }],
    [{ ...ok, statsFile: 'rel' }],
    [{ ...ok, extra: 1 }],
    [undefined],
  ])('rejects %j', (config) => {
    expect(() => parseConfig(config)).toThrow(/run-hints/)
  })
})

describe('injectionFor', () => {
  it('joins the hints one per line in a single user message', () => {
    expect(injectionFor(['a', 'b'])).toEqual({
      role: 'user',
      content: [{ type: 'text', text: 'a\nb' }],
      source: { kind: 'run-hints', form: 'instructions' },
    })
  })
})
