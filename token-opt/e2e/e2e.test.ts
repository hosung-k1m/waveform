// Integration tests: the release dsh against the mock model, no API credits.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runScenario, type RunSummary } from './run.ts'

const scenario = (name: string): string => resolve(import.meta.dirname, 'scenarios', `${name}.json`)

/** The content of every tool-result message in the run's last request. */
function toolResults(summary: RunSummary): string[] {
  const last = JSON.parse(readFileSync(join(summary.out, 'model', `${String(summary.requests).padStart(3, '0')}.request.json`), 'utf8'))
  return last.messages.filter((m: { role: string }) => m.role === 'tool').map((m: { content: string }) => m.content)
}

const cases: { name: string; requests: number; expect: (results: string[]) => void }[] = [
  { name: 'skill-bash-answer', requests: 3, expect: (r) => expect(r.some((c) => c.trim() === '2460')).toBe(true) },
  { name: 'read-twice', requests: 3, expect: (r) => expect(r.filter((c) => c.includes('row 40: 120'))).toHaveLength(2) },
  { name: 'near-dup-bash', requests: 3, expect: (r) => expect(r.some((c) => c.includes('run two done'))).toBe(true) },
  { name: 'read-edit', requests: 3, expect: (r) => expect(r.some((c) => c.includes('has been updated'))).toBe(true) },
]

describe('release dsh against the mock model', () => {
  for (const c of cases) {
    it(`${c.name} completes with the scripted tool calls executed`, async () => {
      const summary = await runScenario({ scenario: scenario(c.name) })
      expect(summary.final?.type, summary.stderr).toBe('final')
      expect(summary.completed).toBe(true)
      expect(summary.requests).toBe(c.requests)
      expect(summary.missingToolEvents).toEqual([])
      c.expect(toolResults(summary))
    }, 60_000)
  }

  it('loads dist/probe.mjs through an extra patch', async () => {
    const marker = join(mkdtempSync(join(tmpdir(), 'dsh-e2e-probe-')), 'marker')
    const patch = join(mkdtempSync(join(tmpdir(), 'dsh-e2e-patch-')), 'probe.yml')
    writeFileSync(patch, `- insert:\n    - id: token-opt-probe\n      name: '$DSH_FORK/token-opt/dist/probe.mjs'\n      config: { marker: ${JSON.stringify(marker)} }\n`)
    const summary = await runScenario({ scenario: scenario('skill-bash-answer'), patch })
    expect(summary.completed, summary.stderr).toBe(true)
    expect(readFileSync(marker, 'utf8')).toBe('tools service: object')
  }, 60_000)
})
