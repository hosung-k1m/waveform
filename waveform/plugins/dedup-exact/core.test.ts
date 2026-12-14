import { describe, expect, it } from 'vitest'
import { ExactIndex, referenceText } from './core.ts'
import type { IndexKind } from './core.ts'

const make = (index: IndexKind, bloomCapacity = 100, bloomErrorRate = 0.01) => new ExactIndex({ index, bloomCapacity, bloomErrorRate })
const ref = (n: number) => ({ callId: `call_${n}`, toolName: 'bash' })

describe.each(['bloom', 'map'] as const)('ExactIndex %s', (kind) => {
  it('reports a new text as new and its repeat as a duplicate of the first call', () => {
    const index = make(kind)
    expect(index.check('hello world', ref(1)).decision).toBe('new')
    expect(index.check('hello world', ref(2))).toEqual({ decision: 'duplicate', ref: ref(1) })
  })

  it('does not report a near-identical text', () => {
    const index = make(kind)
    index.check('hello world', ref(1))
    expect(index.check('hello world!', ref(2)).decision).toBe('new')
  })
})

describe('ExactIndex bloom vs map', () => {
  it('makes identical duplicate decisions on a stream, even with a saturated filter', () => {
    // capacity 1 with a high error rate makes the filter answer "maybe" for nearly everything
    const bloom = make('bloom', 1, 0.9)
    const map = make('map')
    const stream = Array.from({ length: 500 }, (_, i) => `text ${(i * 7) % 120}`)
    let falsePositives = 0
    stream.forEach((text, i) => {
      const a = bloom.check(text, ref(i))
      const b = map.check(text, ref(i))
      if (a.decision === 'bloom-false-positive') falsePositives++
      expect(a.ref).toEqual(b.ref)
      expect(a.decision === 'duplicate').toBe(b.decision === 'duplicate')
      expect(b.decision).not.toBe('bloom-false-positive')
    })
    expect(falsePositives).toBeGreaterThan(0)
  })
})

it('words the reference with the earlier call id and tool', () => {
  expect(referenceText(ref(3))).toBe('[Identical to the result of tool call call_3 (bash) above.]')
})
