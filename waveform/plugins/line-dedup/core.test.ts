import { describe, expect, it } from 'vitest'
import { blockTexts, LineDedup, normalizeLine, parseConfig } from './core.ts'
import type { Config } from './core.ts'

const config: Config = { statsFile: '/tmp/x.jsonl', capacity: 20000, errorRate: 1e-6, countFalsePositives: true, minLineChars: 16, minRunChars: 32 }
const make = (overrides: Partial<Config> = {}) => new LineDedup({ ...config, ...overrides })
const sentence = (n: number) => `this is sentence number ${n} of the file`
const read = (first: number, lines: string[], footer = '(End of file - total 99 lines)') =>
  `<path>/w/a.txt</path>\n<type>file</type>\n<content>\n${lines.map((line, i) => `${first + i}: ${line}`).join('\n')}\n\n${footer}\n</content>`

describe('parseConfig', () => {
  it('applies the defaults', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl', capacity: 20000, errorRate: 1e-6, countFalsePositives: true, minLineChars: 16, minRunChars: 32 })
  })
  it('rejects a relative statsFile, an unknown key, the old bloomBits and hashes keys, and a bad value', () => {
    expect(() => parseConfig({ statsFile: 's.jsonl' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
    expect(() => parseConfig({ statsFile: '/s', bloomBits: 65536, hashes: 7 })).toThrow('unknown config keys ["bloomBits","hashes"]')
    expect(() => parseConfig({ statsFile: '/s', capacity: 0 })).toThrow('capacity must be a positive integer')
    expect(() => parseConfig({ statsFile: '/s', errorRate: 0 })).toThrow('errorRate must be in (0, 1)')
    expect(() => parseConfig({ statsFile: '/s', countFalsePositives: 'no' })).toThrow('countFalsePositives must be a boolean')
  })
})

describe('normalizeLine', () => {
  it('strips a read line-number prefix and surrounding whitespace', () => {
    expect(normalizeLine('12:     indented text  ')).toBe('indented text')
    expect(normalizeLine('plain 3: text')).toBe('plain 3: text')
  })
})

describe('LineDedup.collapse', () => {
  it('collapses a seen run of a read result into a line range marker and keeps the envelope', () => {
    const dedup = make()
    dedup.seed([1, 2, 3].map(sentence).join('\n'))
    const result = dedup.collapse(read(10, [sentence(0), sentence(1), sentence(2), sentence(3)]))
    expect(result.text).toBe(`<path>/w/a.txt</path>\n<type>file</type>\n<content>\n10: ${sentence(0)}\n[lines 11-13 already shown earlier in this conversation]\n\n(End of file - total 99 lines)\n</content>`)
    expect(result.collapsedLines).toBe(3)
  })

  it('names the range from the line numbers and the count when there are none', () => {
    const dedup = make()
    dedup.seed([1, 2].map(sentence).join('\n'))
    expect(dedup.collapse(`${sentence(1)}\n${sentence(2)}\nbrand new tail line here`).text)
      .toBe(`[2 lines already shown earlier in this conversation]\nbrand new tail line here`)
  })

  it('matches a line whatever line number it was shown under', () => {
    const dedup = make()
    dedup.seed(`7: ${sentence(1)}\n8: ${sentence(2)}`)
    const result = dedup.collapse(read(40, [sentence(1), sentence(2)]))
    expect(result.text).toContain('[lines 40-41 already shown earlier')
  })

  it('keeps a seen run shorter than minRunChars verbatim', () => {
    const dedup = make({ minLineChars: 8, minRunChars: 32 })
    dedup.seed('short line 1')
    const text = 'short line 1\nbrand new line number two'
    const result = dedup.collapse(text)
    expect(result).toMatchObject({ text, collapsedLines: 0, bloomPositives: 1 })
  })

  it('keeps a run whose marker would be longer than the run', () => {
    const dedup = make({ minLineChars: 4, minRunChars: 8 })
    dedup.seed('aaaa bbbb\ncccc dddd')
    const text = 'aaaa bbbb\ncccc dddd'
    expect(dedup.collapse(text).text).toBe(text)
  })

  it('never checks or remembers lines shorter than minLineChars', () => {
    const dedup = make()
    dedup.seed('short')
    const result = dedup.collapse(`short\n${sentence(1)}`)
    expect(result).toMatchObject({ collapsedLines: 0, bloomPositives: 0 })
  })

  it('bridges short lines that sit between two seen lines into one run', () => {
    const dedup = make()
    dedup.seed(`${sentence(1)}\n${sentence(2)}`)
    const result = dedup.collapse(`${sentence(1)}\n}\n\n${sentence(2)}\nbrand new line number three`)
    expect(result.text).toBe('[4 lines already shown earlier in this conversation]\nbrand new line number three')
    expect(result).toMatchObject({ collapsedLines: 4, bloomPositives: 2 })
  })

  it('leaves short lines at the edges of a run outside it', () => {
    const dedup = make()
    dedup.seed(`${sentence(1)}\n${sentence(2)}`)
    const result = dedup.collapse(`{\n${sentence(1)}\n${sentence(2)}\n}`)
    expect(result.text).toBe('{\n[2 lines already shown earlier in this conversation]\n}')
  })

  it('does not bridge a short line between a seen and a new line', () => {
    const dedup = make()
    dedup.seed(sentence(1))
    const text = `${sentence(1)}\n}\nbrand new line number three`
    expect(dedup.collapse(text)).toMatchObject({ text, collapsedLines: 0 })
  })

  it('names the line range of a bridged run in a read result', () => {
    const dedup = make()
    dedup.seed(`${sentence(1)}\n${sentence(2)}`)
    const result = dedup.collapse(read(5, [sentence(1), '', sentence(2)]))
    expect(result.text).toContain('\n[lines 5-7 already shown earlier in this conversation]\n')
  })

  it('counts a repeat inside the same result as seen', () => {
    const dedup = make()
    const result = dedup.collapse(`${sentence(1)}\n${sentence(1)}\n${sentence(1)}`)
    expect(result.text).toBe(`${sentence(1)}\n[2 lines already shown earlier in this conversation]`)
    expect(result.bloomPositives).toBe(2)
    expect(result.falsePositives).toBe(0)
  })

  it('returns the text unchanged when nothing was seen', () => {
    const text = `${sentence(1)}\n${sentence(2)}`
    expect(make().collapse(text)).toEqual({ text, newChars: text.length, collapsedLines: 0, bloomPositives: 0, falsePositives: 0 })
  })

  it('leaves a repeated read header and footer alone', () => {
    const dedup = make()
    const first = read(1, [sentence(1), sentence(2)])
    dedup.seed(first)
    const result = dedup.collapse(first)
    expect(result.text.startsWith('<path>/w/a.txt</path>\n<type>file</type>\n<content>\n[lines 1-2 already shown')).toBe(true)
    expect(result.text.endsWith('\n\n(End of file - total 99 lines)\n</content>')).toBe(true)
  })

  it('counts a forced false positive and collapses it all the same', () => {
    // capacity 4 at error rate 0.999 sizes the filter to a single bit: once one line is in, every line "is present".
    const dedup = make({ capacity: 4, errorRate: 0.999 })
    dedup.seed(sentence(1))
    const result = dedup.collapse(`${sentence(2)}\n${sentence(3)}`)
    expect(result).toMatchObject({ text: '[2 lines already shown earlier in this conversation]', collapsedLines: 2, bloomPositives: 2, falsePositives: 2 })
  })

  it('counts no false positives with the default filter on a modest stream', () => {
    const dedup = make()
    const result = dedup.collapse(Array.from({ length: 200 }, (_, i) => `distinct line number ${i} with padding`).join('\n'))
    expect(result.falsePositives).toBe(0)
    expect(result.bloomPositives).toBe(0)
  })

  it('does not count false positives, and keeps no shadow set, when countFalsePositives is off', () => {
    const dedup = make({ capacity: 4, errorRate: 0.999, countFalsePositives: false })
    dedup.seed(sentence(1))
    const result = dedup.collapse(`${sentence(2)}\n${sentence(3)}`)
    expect(result).toMatchObject({ collapsedLines: 2, bloomPositives: 2, falsePositives: undefined })
  })

  it('is sized by capacity and error rate: a real repeat is found among thousands of lines', () => {
    const dedup = make()
    const lines = Array.from({ length: 5000 }, (_, i) => `distinct line number ${i} with padding`)
    dedup.seed(lines.join('\n'))
    const result = dedup.collapse(lines.slice(4000, 4010).join('\n'))
    expect(result).toMatchObject({ collapsedLines: 10, bloomPositives: 10, falsePositives: 0 })
  })

  it('throws instead of silently degrading when more than capacity distinct lines are remembered', () => {
    const dedup = make({ capacity: 3 })
    dedup.seed([1, 2, 3].map(sentence).join('\n'))
    dedup.seed(sentence(2))
    expect(() => dedup.seed(sentence(4))).toThrow('line-dedup: more than 3 distinct lines to remember; raise capacity')
    expect(() => make({ capacity: 2 }).collapse([1, 2, 3].map(sentence).join('\n'))).toThrow('more than 2 distinct lines')
  })
})

describe('blockTexts', () => {
  it('returns text blocks and the string leaves of tool-call arguments', () => {
    expect(blockTexts({ type: 'text', text: 'a\nb' })).toEqual(['a\nb'])
    expect(blockTexts({ type: 'tool-call', arguments: '{"file_path":"/x","content":"l1\\nl2","n":3}' })).toEqual(['/x', 'l1\nl2'])
    expect(blockTexts({ type: 'tool-call', arguments: 'not json' })).toEqual(['not json'])
    expect(blockTexts({ type: 'reasoning', text: 'hidden' })).toEqual([])
  })
})
