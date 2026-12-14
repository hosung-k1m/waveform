import { describe, expect, it } from 'vitest'
import { isSketchableRead, parseConfig, sketchTable, statsLine } from './core.ts'
import type { Config } from './core.ts'

const config: Config = { statsFile: '/tmp/x.jsonl', minRows: 60, headRows: 10, topK: 3, topErrorRate: 0.001, topAccuracy: 0.99 }
const read = (lines: string[], footer = `(End of file - total ${lines.length} lines)`) =>
  `<path>/w/t.csv</path>\n<type>file</type>\n<content>\n${lines.map((line, i) => `${i + 1}: ${line}`).join('\n')}\n\n${footer}\n</content>`
/** id, color (3 values: red 50%, blue 30%, green 20%), and a unique name. */
const csvLines = (rows: number, delimiter = ','): string[] => [
  ['id', 'color', 'name'].join(delimiter),
  ...Array.from({ length: rows }, (_, i) => [i, i % 10 < 5 ? 'red' : i % 10 < 8 ? 'blue' : 'green', `n${i}`].join(delimiter)),
]

describe('parseConfig', () => {
  it('applies the defaults', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl', minRows: 60, headRows: 10, topK: 3, topErrorRate: 0.001, topAccuracy: 0.99 })
  })
  it('rejects bad values', () => {
    expect(() => parseConfig({ statsFile: 's' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
    expect(() => parseConfig({ statsFile: '/s', minRows: 0 })).toThrow('minRows must be a positive integer')
    expect(() => parseConfig({ statsFile: '/s', headRows: 60 })).toThrow('headRows must be less than minRows')
    expect(() => parseConfig({ statsFile: '/s', topAccuracy: 1 })).toThrow('topAccuracy must be in (0, 1)')
  })
})

describe('isSketchableRead', () => {
  const none = new Set<string>()
  it('accepts a whole-file read of a file the agent did not write', () => {
    expect(isSketchableRead({ file_path: 'a.csv' }, '/w/a.csv', none)).toBe(true)
  })
  it('rejects a read with offset or limit', () => {
    expect(isSketchableRead({ file_path: 'a.csv', offset: 1 }, '/w/a.csv', none)).toBe(false)
    expect(isSketchableRead({ file_path: 'a.csv', limit: 5 }, '/w/a.csv', none)).toBe(false)
  })
  it('rejects a file the agent wrote', () => {
    expect(isSketchableRead({ file_path: 'a.csv' }, '/w/a.csv', new Set(['/w/a.csv']))).toBe(false)
  })
})

describe('sketchTable', () => {
  it('keeps the header and first rows with their line numbers and summarizes every column', () => {
    const result = sketchTable(read(csvLines(200)), config)
    expect(result).toBeDefined()
    expect(result).toMatchObject({ rows: 200, columns: 3 })
    const lines = result!.text.split('\n')
    expect(lines.slice(0, 3)).toEqual(['<path>/w/t.csv</path>', '<type>file</type>', '<content>'])
    expect(lines.slice(3, 14)).toEqual(csvLines(200).slice(0, 11).map((line, i) => `${i + 1}: ${line}`))
    expect(lines[14]).toBe('')
    expect(lines[15]).toBe('[Summary of the whole table: 200 data rows, 3 columns; counts are approximate]')
    expect(lines[16]).toMatch(/^- id: top /)
    expect(lines[17]).toMatch(/^- color: top "red" \(~100\), "blue" \(~60\), "green" \(~40\)$/)
    expect(lines[19]).toBe('[Rows 12-201 not shown. To use every row, process the file with code, or call read with an offset and limit.]')
    expect(lines.at(-1)).toBe('</content>')
    expect(result!.text.length).toBeLessThan(read(csvLines(200)).length)
  })

  it('handles tab-separated tables', () => {
    const result = sketchTable(read(csvLines(80, '\t')), config)
    expect(result).toMatchObject({ rows: 80, columns: 3 })
    expect(result!.text).toContain('top "red" (~40), "blue" (~24), "green" (~16)')
  })

  it('leaves a table with fewer than minRows data rows alone', () => {
    expect(sketchTable(read(csvLines(59)), config)).toBeUndefined()
    expect(sketchTable(read(csvLines(60)), config)).toBeDefined()
  })

  it('bails out when any line contains a double quote', () => {
    const lines = csvLines(100)
    lines[50] = '50,"red, dark",n50'
    expect(sketchTable(read(lines), config)).toBeUndefined()
  })

  it('bails out when a row has a different field count', () => {
    const lines = csvLines(100)
    lines[70] = '70,red'
    expect(sketchTable(read(lines), config)).toBeUndefined()
  })

  it('bails out on text that is not a table or not a read result', () => {
    expect(sketchTable(read(Array.from({ length: 100 }, (_, i) => `plain prose line ${i}`)), config)).toBeUndefined()
    expect(sketchTable(csvLines(100).join('\n'), config)).toBeUndefined()
  })

  it('bails out on a line the read tool truncated', () => {
    const lines = csvLines(100)
    lines[5] += '... (line truncated to 2000 chars)'
    expect(sketchTable(read(lines), config)).toBeUndefined()
  })

  it('ignores the empty last line of a file that ends in a newline', () => {
    expect(sketchTable(read([...csvLines(100), '']), config)).toMatchObject({ rows: 100 })
  })

  it('sketches only the window of a truncated read and keeps its footer', () => {
    const result = sketchTable(read(csvLines(100), '(Showing lines 1-101 of 5000. Use offset=102 to continue.)'), config)
    expect(result!.text).toContain('[Summary of the 100 data rows in this read, 3 columns; counts are approximate]')
    expect(result!.text.endsWith('\n\n(Showing lines 1-101 of 5000. Use offset=102 to continue.)\n</content>')).toBe(true)
  })
})

describe('statsLine', () => {
  it('is one JSON line that names the plugin', () => {
    expect(statsLine({ callId: 'c' })).toBe('{"plugin":"table-sketch","callId":"c"}\n')
  })
})
