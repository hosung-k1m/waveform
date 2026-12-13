import { describe, expect, it } from 'vitest'
import { MinHashIndex, runReference } from './core.ts'

const options = { numHashes: 64, rows: 2, minRunLines: 3, minSavedChars: 20 }
const ref = (n: number) => ({ callId: `call_${n}`, toolName: 'bash' })
const lines = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix} line number ${i} with some padding text`)

describe('MinHashIndex', () => {
  it('leaves the first result and unrelated results alone', () => {
    const index = new MinHashIndex(options)
    expect(index.check(lines('a', 20).join('\n'), ref(1)).text).toBeUndefined()
    const second = index.check(lines('b', 20).join('\n'), ref(2))
    expect(second.text).toBeUndefined()
    expect(second.runsReplaced).toBe(0)
  })

  it('replaces a shared run with a reference and keeps the differing lines', () => {
    const index = new MinHashIndex(options)
    const shared = lines('shared', 12)
    index.check([...lines('first', 3), ...shared, ...lines('tail1', 2)].join('\n'), ref(1))
    const result = index.check([...lines('second', 2), ...shared, ...lines('tail2', 3)].join('\n'), ref(2))
    expect(result.text).toBe([...lines('second', 2), runReference(2, 12, 3, ref(1)), ...lines('tail2', 3)].join('\n'))
    expect(result.runsReplaced).toBe(1)
    expect(result.verified).toBe(1)
    expect(result.savedChars).toBeGreaterThan(0)
  })

  it('handles two separate shared runs', () => {
    const index = new MinHashIndex(options)
    const x = lines('x', 6)
    const y = lines('y', 6)
    index.check([...x, 'gap A', ...y].join('\n'), ref(1))
    const result = index.check([...x, 'different gap', ...y].join('\n'), ref(2))
    expect(result.runsReplaced).toBe(2)
    expect(result.text?.split('\n')).toContain('different gap')
  })

  it('does not rewrite when a run is shorter than minRunLines', () => {
    const index = new MinHashIndex({ ...options, minSavedChars: 1 })
    const a = lines('a', 10)
    const b = lines('b', 10)
    // every other line shared: runs of length 1
    const first = a.flatMap((line, i) => [line, `only-first ${i}`])
    const second = a.flatMap((line, i) => [line, `only-second ${i}`])
    index.check(first.join('\n'), ref(1))
    const result = index.check(second.join('\n'), ref(2))
    expect(result.text).toBeUndefined()
    expect(b.length).toBe(10)
  })

  it('does not rewrite below minSavedChars', () => {
    const index = new MinHashIndex({ ...options, minSavedChars: 10000 })
    const shared = lines('shared', 12)
    index.check(shared.join('\n'), ref(1))
    const result = index.check([...shared, 'extra'].join('\n'), ref(2))
    expect(result.text).toBeUndefined()
    expect(result.verified).toBe(1)
    expect(result.savedChars).toBe(0)
  })

  it('rejects a false MinHash candidate by line-level verification', () => {
    // identical shingle hashes with different lines cannot be forced, so make the candidate share only scattered lines:
    // with minRunLines 3 it has many shared lines (similar sets at line level) but no run of 3 consecutive lines.
    const index = new MinHashIndex({ ...options, minRunLines: 3, minSavedChars: 1 })
    const shared = lines('s', 30)
    const first: string[] = []
    const second: string[] = []
    shared.forEach((line, i) => {
      first.push(line, `f1 ${i}`, `f2 ${i}`)
      second.push(line, `g1 ${i}`, `g2 ${i}`)
    })
    index.check(first.join('\n'), ref(1))
    const result = index.check(second.join('\n'), ref(2))
    expect(result.text).toBeUndefined()
    expect(result.runsReplaced).toBe(0)
    expect(result.verified).toBe(0)
  })

  it('counts a LSH candidate with no verified run as false', () => {
    // Force candidacy: a 1-row band bucket collides on any single shared shingle hash; with minRunLines 1 and rows 1
    // the second result shares only one line with the first (no run long enough to save chars).
    const index = new MinHashIndex({ numHashes: 64, rows: 1, minRunLines: 1, minSavedChars: 1 })
    const common = 'x'.repeat(5)
    index.check([common, ...lines('p', 20)].join('\n'), ref(1))
    const result = index.check([common, ...lines('q', 20)].join('\n'), ref(2))
    expect(result.text).toBeUndefined()
    expect(result.verified).toBe(0)
    expect(result.falseCandidates).toBe(result.candidates)
  })

  it('references lines as the model saw them when the earlier result was itself rewritten', () => {
    const index = new MinHashIndex(options)
    const shared = lines('shared', 12)
    index.check([...lines('a', 3), ...shared].join('\n'), ref(1))
    const second = index.check([...shared, ...lines('b', 6)].join('\n'), ref(2))
    // call 2 as seen: 1 reference line, then 6 own lines; a third result repeating the 6 own lines points at call 2's view
    const third = index.check([...lines('c', 2), ...lines('b', 6)].join('\n'), ref(3))
    expect(second.text?.split('\n')[0]).toBe(runReference(0, 12, 3, ref(1)))
    expect(third.text).toBe([...lines('c', 2), runReference(2, 6, 1, ref(2))].join('\n'))
  })

  it('rebuilds the original text from the output and the earlier result', () => {
    const index = new MinHashIndex(options)
    const first = [...lines('first', 3), ...lines('shared', 9)].join('\n')
    const second = [...lines('shared', 9), ...lines('second', 4)].join('\n')
    index.check(first, ref(1))
    const result = index.check(second, ref(2))
    const out = result.text?.split('\n') ?? []
    const earlier = first.split('\n')
    const restored = out.flatMap((line) => {
      const m = /^\[lines (\d+)-(\d+): identical to lines (\d+)-(\d+) of the result of tool call call_1\]$/.exec(line)
      return m === null ? [line] : earlier.slice(Number(m[3]) - 1, Number(m[4]))
    })
    expect(restored.join('\n')).toBe(second)
  })
})
