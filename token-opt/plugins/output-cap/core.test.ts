import { describe, expect, it } from 'vitest'
import { capOutput, parseConfig, statsLine } from './core.ts'
import type { Config } from './core.ts'

const config: Config = { statsFile: '/tmp/x.jsonl', maxChars: 200, headLines: 3, tailLines: 2, sampleLines: 4 }
const lines = (count: number, prefix = 'output line'): string[] => Array.from({ length: count }, (_, i) => `${prefix} ${i + 1} with some padding text`)

describe('parseConfig', () => {
  it('applies the defaults', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl', maxChars: 8000, headLines: 40, tailLines: 20, sampleLines: 20 })
  })
  it('rejects a relative statsFile, an unknown key and a non-positive integer', () => {
    expect(() => parseConfig({ statsFile: 's.jsonl' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
    expect(() => parseConfig({ statsFile: '/s', maxChars: 0 })).toThrow('maxChars must be a positive integer')
    expect(() => parseConfig({ statsFile: '/s', sampleLines: 1.5 })).toThrow('sampleLines must be a positive integer')
  })
})

describe('capOutput', () => {
  it('never caps a result that fits in maxChars', () => {
    expect(capOutput(lines(3).join('\n'), config)).toBeUndefined()
    expect(capOutput('x'.repeat(200), config)).toBeUndefined()
  })

  it('does not cap a long result whose middle is no larger than the sample', () => {
    expect(capOutput('x'.repeat(300) + '\n'.repeat(8), config)).toBeUndefined()
  })

  it('keeps head and tail verbatim, prefixes sampled lines with their line number and marks every gap', () => {
    const text = lines(40).join('\n')
    const result = capOutput(text, config)!
    const out = result.text.split('\n')
    expect(out.slice(0, 3)).toEqual(lines(40).slice(0, 3))
    expect(out.slice(-2)).toEqual(lines(40).slice(-2))
    const sampled = out.filter(line => /^\d+: /.test(line))
    expect(sampled).toHaveLength(4)
    for (const line of sampled) expect(lines(40)[Number.parseInt(line, 10) - 1]).toBe(line.replace(/^\d+: /, ''))
    const numbers = sampled.map(line => Number.parseInt(line, 10))
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
    expect(numbers.every(n => n > 3 && n <= 38)).toBe(true)
    const omitted = out.filter(line => line.startsWith('[... ')).map(line => Number.parseInt(line.slice(5), 10))
    expect(omitted.reduce((a, b) => a + b, 0)).toBe(40 - 3 - 2 - 4)
    expect(result).toMatchObject({ lines: 40, keptLines: 9, hasFullOutput: false })
  })

  it('draws the same sample for the same text and another for different text', () => {
    const text = lines(60).join('\n')
    expect(capOutput(text, config)).toEqual(capOutput(text, config))
    expect(capOutput(text, config)!.text).not.toBe(capOutput(lines(60, 'other row').join('\n'), config)!.text.replaceAll('other row', 'output line'))
  })

  it('samples uniformly: every middle line is drawn across many different outputs', () => {
    const counts = new Array<number>(20).fill(0)
    for (let run = 0; run < 400; run++) {
      const text = [...lines(24), `run ${run} ${'pad'.repeat(30)}`].join('\n')
      for (const line of capOutput(text, config)!.text.split('\n')) {
        const match = /^(\d+): /.exec(line)
        if (match !== null) counts[Number(match[1]) - 4]!++
      }
    }
    // 400 runs x 4 draws over 20 middle lines (25 lines - 3 head - 2 tail): 80 expected per line.
    for (const count of counts) expect(count).toBeGreaterThan(40)
    for (const count of counts) expect(count).toBeLessThan(120)
  })

  it('keeps bash spill note verbatim wherever it falls and reports the full output on disk', () => {
    const note = '[output truncated; full output: /tmp/dsh/stdout-1.log]'
    const body = [...lines(30), note, '[stderr]', ...lines(30, 'err line')]
    const result = capOutput(body.join('\n'), config)!
    expect(result.text.split('\n')).toContain(note)
    expect(result.hasFullOutput).toBe(true)
  })

  it('does not count an unavailable spill path as a full copy', () => {
    const note = '[output truncated; full output: (unavailable)]'
    const result = capOutput([...lines(30), note].join('\n'), config)!
    expect(result.text.split('\n')).toContain(note)
    expect(result.hasFullOutput).toBe(false)
  })
})

describe('statsLine', () => {
  it('is one JSON line that names the plugin', () => {
    expect(statsLine({ callId: 'c' })).toBe('{"plugin":"output-cap","callId":"c"}\n')
  })
})
