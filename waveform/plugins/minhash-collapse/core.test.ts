import { describe, expect, it } from 'vitest'
import { MinHashCollapse, parseConfig } from './core.ts'
import type { Config } from './core.ts'

const config: Config = { statsFile: '/tmp/x.jsonl', chunkLines: 4, threshold: 0.9, numHashes: 64, rows: 4, seed: 1 }
const make = (overrides: Partial<Config> = {}) => new MinHashCollapse({ ...config, ...overrides })
const MARKER = (n: number) => `[${n} lines nearly identical to earlier output; differences omitted]`
// A chunk of four lines with 60 distinct words each, which differs between `id`s in one word. 238 shingles, 3 of them
// differing on each side, so its exact Jaccard similarity to another id is 235/241, about 0.975.
const chunk = (topic: string, id: number): string[] => Array.from({ length: 4 }, (_, i) =>
  Array.from({ length: 60 }, (_, j) => i === 0 && j === 30 ? `id${id}` : `${topic}${i}x${j}`).join(' '))
// The topic's chunk with `changed` words of its first line replaced, five words apart: each replaced word changes 3
// shingles on each side, so the exact Jaccard similarity to the unchanged chunk is (238 - 3 * changed) / (238 + 3 * changed);
// 8 words give 214/262, about 0.82. Against chunk(topic, id) there is one more differing word.
const variant = (topic: string, changed: number): string[] => Array.from({ length: 4 }, (_, i) =>
  Array.from({ length: 60 }, (_, j) => i === 0 && j % 5 === 2 && j < changed * 5 ? `v${changed}x${j}` : `${topic}${i}x${j}`).join(' '))
const read = (lines: string[], footer = '(End of file - total 99 lines)') =>
  `<path>/w/a.txt</path>\n<type>file</type>\n<content>\n${lines.map((line, i) => `${i + 1}: ${line}`).join('\n')}\n\n${footer}\n</content>`

describe('parseConfig', () => {
  it('applies the defaults', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl', chunkLines: 4, threshold: 0.9, numHashes: 64, rows: 4, seed: 1 })
  })
  it('rejects a relative statsFile, an unknown key, a non-positive integer, a threshold outside (0, 1] and a bad band shape', () => {
    expect(() => parseConfig({ statsFile: 's.jsonl' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
    expect(() => parseConfig({ statsFile: '/s', chunkLines: 0 })).toThrow('chunkLines must be a positive integer')
    expect(() => parseConfig({ statsFile: '/s', threshold: 0 })).toThrow('threshold must be in (0, 1]')
    expect(() => parseConfig({ statsFile: '/s', threshold: 1.5 })).toThrow('threshold must be in (0, 1]')
    expect(() => parseConfig({ statsFile: '/s', rows: 5 })).toThrow('numHashes 64 must be a multiple of rows 5')
    expect(() => parseConfig({ statsFile: '/s', seed: -1 })).toThrow('seed must be a non-negative integer')
  })
})

describe('MinHashCollapse.collapse', () => {
  it('collapses a chunk that differs from an earlier one only in an id, in a later result', () => {
    const collapse = make()
    collapse.collapse(chunk('alpha', 1).join('\n'))
    const result = collapse.collapse(chunk('alpha', 2).join('\n'))
    expect(result.text).toBe(MARKER(4))
    expect(result).toMatchObject({ chunks: 1, collapsedChunks: 1, newChars: MARKER(4).length })
  })

  it('collapses against an earlier chunk of the same result and merges consecutive collapsed chunks into one marker', () => {
    const text = [...chunk('alpha', 1), ...chunk('alpha', 2), ...chunk('alpha', 3), ...chunk('beta', 4)].join('\n')
    const result = make().collapse(text)
    expect(result.text).toBe([...chunk('alpha', 1), MARKER(8), ...chunk('beta', 4)].join('\n'))
    expect(result).toMatchObject({ chunks: 4, collapsedChunks: 2 })
  })

  it('keeps an exact repeat of an earlier chunk', () => {
    const collapse = make()
    const text = chunk('alpha', 1).join('\n')
    collapse.collapse(text)
    expect(collapse.collapse(text).text).toBe(text)
  })

  it('keeps a chunk that shares few words with every earlier chunk', () => {
    const collapse = make()
    collapse.collapse(chunk('alpha', 1).join('\n'))
    const other = chunk('beta', 1).join('\n')
    expect(collapse.collapse(other).text).toBe(other)
  })

  it('leaves lines after the last full chunk alone', () => {
    const collapse = make()
    collapse.collapse(chunk('alpha', 1).join('\n'))
    expect(collapse.collapse([...chunk('alpha', 2), 'tail line one', 'tail line two'].join('\n')).text).toBe(`${MARKER(4)}\ntail line one\ntail line two`)
  })

  it('keeps the read envelope and footer and compares file lines without their line numbers', () => {
    const collapse = make()
    collapse.collapse(read(chunk('alpha', 1)))
    const result = collapse.collapse(read(chunk('alpha', 2)))
    expect(result.text).toBe(`<path>/w/a.txt</path>\n<type>file</type>\n<content>\n${MARKER(4)}\n\n(End of file - total 99 lines)\n</content>`)
  })

  it('never collapses or remembers a chunk holding a line-dedup marker', () => {
    const collapse = make()
    const withMarker = [...chunk('alpha', 1).slice(0, 3), '[lines 1-3 already shown earlier in this conversation]'].join('\n')
    expect(collapse.collapse(withMarker).text).toBe(withMarker)
    expect(collapse.collapse(withMarker).text).toBe(withMarker)
  })

  it('keeps a chunk with fewer than three words, which has no shingles', () => {
    const collapse = make({ chunkLines: 1 })
    collapse.collapse('two words')
    expect(collapse.collapse('two words later').text).toBe('two words later')
  })

  it('does not collapse when the marker would be longer than the chunk', () => {
    const collapse = make({ chunkLines: 1, threshold: 0.5 })
    collapse.collapse('a b c d e f g h i j k l m n o p')
    const similar = 'a b c d e f g h i j k l m n o q'
    expect(collapse.collapse(similar)).toMatchObject({ text: similar, collapsedChunks: 0 })
  })

  it('returns the text unchanged when nothing collapsed', () => {
    const text = chunk('alpha', 1).join('\n')
    expect(make().collapse(text)).toEqual({ text, newChars: text.length, chunks: 1, collapsedChunks: 0 })
  })
})

describe('determinism', () => {
  const session = [
    chunk('alpha', 1).join('\n'),
    [...chunk('alpha', 2), ...variant('alpha', 8), ...chunk('beta', 1), ...chunk('beta', 2)].join('\n'),
    [...variant('alpha', 3), ...chunk('gamma', 1)].join('\n'),
  ]
  const run = (overrides: Partial<Config> = {}) => {
    const collapse = make(overrides)
    return session.map(text => collapse.collapse(text))
  }

  it('collapses the same input the same way in two fresh instances with the same seed', () => {
    const first = run()
    expect(run()).toEqual(first)
    expect(first.map(result => result.collapsedChunks)).toEqual([0, 2, 1])
  })

  it('decides on the exact Jaccard similarity, so any seed reaches the same decisions', () => {
    const expected = run().map(result => result.text)
    for (const seed of [0, 2, 3, 7, 12345]) expect(run({ seed }).map(result => result.text)).toEqual(expected)
  })

  it('keeps a candidate whose exact similarity is under the threshold and collapses one over it', () => {
    for (const seed of [1, 2, 3]) {
      const collapse = make({ seed })
      collapse.collapse(chunk('alpha', 0).join('\n'))
      // 0.82 < 0.9: found as an LSH candidate (or not), never collapsed.
      expect(collapse.collapse(variant('alpha', 8).join('\n')).collapsedChunks).toBe(0)
      // 0.975 >= 0.9
      expect(collapse.collapse(variant('alpha', 1).join('\n')).collapsedChunks).toBe(1)
    }
  })
})
