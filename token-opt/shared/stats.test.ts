import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { statsWriter } from './stats.ts'

describe('statsWriter', () => {
  it('creates the directory and appends one JSON line per call, plugin first', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'token-opt-stats-')), 'nested', 'stats.jsonl')
    const stat = statsWriter('demo', file)
    stat({ event: 'a', chars: 3 })
    stat({ event: 'b', newChars: 1 })
    expect(readFileSync(file, 'utf8')).toBe('{"plugin":"demo","event":"a","chars":3}\n{"plugin":"demo","event":"b","newChars":1}\n')
  })
})
