// Integration tests for line-dedup's ordering against table-sketch and minhash-collapse, output-cap, minhash-collapse
// and schema-trim's fill of a dropped required parameter: the release dsh against the mock model.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runScenario, type RunSummary } from './run.ts'

const scenario = (name: string): string => resolve(import.meta.dirname, 'scenarios', `${name}.json`)

type Entry = { id: string; config: Record<string, unknown> }

function patch(entries: Entry[]): string {
  const file = join(mkdtempSync(join(tmpdir(), 'dsh-e2e-collapse-')), 'patch.yml')
  writeFileSync(file, `- insert:\n${entries.map(e => `    - id: ${e.id}\n      name: '$DSH_FORK/token-opt/dist/${e.id.replace('token-opt-', '')}.mjs'\n      config: ${JSON.stringify(e.config)}\n`).join('')}`)
  return file
}
const statsFile = (): string => join(mkdtempSync(join(tmpdir(), 'dsh-e2e-collapse-stats-')), 'stats.jsonl')
const stats = (file: string): Record<string, unknown>[] => readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))

/** The content of every tool-result message in the run's last request, in order. */
function toolResults(summary: RunSummary): string[] {
  const last = JSON.parse(readFileSync(join(summary.out, 'model', `${String(summary.requests).padStart(3, '0')}.request.json`), 'utf8'))
  return last.messages.filter((m: { role: string }) => m.role === 'tool').map((m: { content: string }) => m.content)
}

describe('line-dedup composes with table-sketch whatever the patch order', () => {
  const entries = (order: 'dedup-first' | 'sketch-first'): Entry[] => {
    const dedup = { id: 'token-opt-line-dedup', config: { statsFile: statsFile() } }
    const sketch = { id: 'token-opt-table-sketch', config: { statsFile: statsFile() } }
    return order === 'dedup-first' ? [dedup, sketch] : [sketch, dedup]
  }
  for (const order of ['dedup-first', 'sketch-first'] as const) {
    it(`sketches a CSV read and line-dedup then collapses the repeated sketch (${order})`, async () => {
      const run = await runScenario({ scenario: scenario('csv-read-twice'), patch: patch(entries(order)) })
      expect(run.completed, run.stderr).toBe(true)
      const [first, second] = toolResults(run) as [string, string]
      // The first read is sketched, not collapsed: table-sketch saw the numbered lines.
      expect(first).toContain('[Summary of the whole table: 80 data rows, 3 columns')
      // The second read is sketched again, then line-dedup sees the sketched text and collapses its repeated lines.
      expect(second).toContain('[Summary of the whole table: 80 data rows, 3 columns')
      expect(second).toContain('already shown earlier in this conversation]')
      expect(second.length).toBeLessThan(first.length)
    }, 120_000)
  }
})

describe('output-cap', () => {
  it('caps a long bash result, seeds a sample from its text and saves the full output through the spill store, not in the working directory', async () => {
    const file = statsFile()
    const root = mkdtempSync(join(tmpdir(), 'dsh-e2e-spill-'))
    // The scenario's second step counts the lines of whatever the spill store saved under `root`.
    const scenarioFile = join(root, 'big-bash.json')
    const scripted = JSON.parse(readFileSync(scenario('big-bash'), 'utf8')) as { steps: { tools?: { arguments: { command: string } }[] }[] }
    scripted.steps[1]!.tools![0]!.arguments.command = `find ${root}/store -type f -exec cat {} + | wc -l`
    writeFileSync(scenarioFile, JSON.stringify(scripted))
    const patchFile = join(root, 'patch.yml')
    writeFileSync(patchFile, `- id: spill-local\n  config:\n    root: ${JSON.stringify(join(root, 'store'))}\n`
      + `- insert:\n    - id: token-opt-output-cap\n      name: '$DSH_FORK/token-opt/dist/output-cap.mjs'\n      config: ${JSON.stringify({ statsFile: file })}\n`)
    const run = await runScenario({ scenario: scenarioFile, patch: patchFile, keepTemp: true })
    try {
      expect(run.completed, run.stderr).toBe(true)
      const [capped, count] = toolResults(run) as [string, string]
      const lines = capped.split('\n')
      expect(lines.slice(0, 40)).toEqual(Array.from({ length: 40 }, (_, i) => `log line ${i + 1} with some padding text`))
      expect(lines.filter(line => /^\d+: log line \d+ with/.test(line))).toHaveLength(20)
      expect(lines.some(line => /^\[\.\.\. \d+ lines omitted \.\.\.\]$/.test(line))).toBe(true)
      const note = /^\[full output saved to (.+); (Use read with offset\/limit, or grep this path to search within it\.)\]$/.exec(lines.at(-1)!)
      expect(note, lines.at(-1)).not.toBeNull()
      // The full output is retrievable from the locator, byte for byte, and was counted by the model's own bash call.
      const locator = note![1]!
      expect(locator.startsWith(join(root, 'store'))).toBe(true)
      const full = Array.from({ length: 300 }, (_, i) => `log line ${i + 1} with some padding text`).join('\n') + '\n'
      expect(readFileSync(locator, 'utf8')).toBe(full)
      expect(count.trim()).toBe('300')
      // Nothing was written into the working directory.
      expect(readdirSync(run.workspace)).toEqual([])
      expect(existsSync(join(run.workspace, '.output-cap'))).toBe(false)
      const [line] = stats(file)
      expect(line).toMatchObject({ plugin: 'output-cap', event: 'capped', lines: 301, keptLines: 40 + 20 + 20 })
      expect(line!.newChars as number).toBeLessThan(line!.chars as number)
    } finally {
      rmSync(run.root, { recursive: true, force: true })
      rmSync(root, { recursive: true, force: true })
    }
  }, 120_000)
})

describe('minhash-collapse', () => {
  it('replaces near-identical chunks of a later result with one marker', async () => {
    const file = statsFile()
    const run = await runScenario({ scenario: scenario('near-dup-chunks'), patch: patch([{ id: 'token-opt-minhash-collapse', config: { threshold: 0.7, statsFile: file } }]) })
    expect(run.completed, run.stderr).toBe(true)
    const [first, second] = toolResults(run) as [string, string]
    expect(first).toContain('RUNONE')
    expect(second).not.toContain('RUNTWO')
    expect(second).toContain('lines nearly identical to earlier output; differences omitted]')
    expect(second.length).toBeLessThan(first.length / 4)
    expect(stats(file)).toHaveLength(2)
    expect(stats(file)[1]).toMatchObject({ plugin: 'minhash-collapse', event: 'collapsed', chunks: 10, collapsedChunks: 10 })
  }, 120_000)

  for (const order of ['dedup-first', 'collapse-first'] as const) {
    it(`runs after line-dedup whatever the patch order (${order})`, async () => {
      const dedup = { id: 'token-opt-line-dedup', config: { statsFile: statsFile() } }
      const collapse = { id: 'token-opt-minhash-collapse', config: { threshold: 0.7, statsFile: statsFile() } }
      const run = await runScenario({ scenario: scenario('near-dup-chunks'), patch: patch(order === 'dedup-first' ? [dedup, collapse] : [collapse, dedup]) })
      expect(run.completed, run.stderr).toBe(true)
      const second = toolResults(run)[1]!
      // line-dedup collapsed the repeated lines first, leaving its markers between the changed lines; minhash-collapse never touches a chunk holding one.
      expect(second).toContain('already shown earlier in this conversation]')
      expect(second).not.toContain('nearly identical')
    }, 120_000)
  }
})

describe('schema-trim and the bash description', () => {
  const trim = (): string => patch([{ id: 'token-opt-schema-trim', config: { dropParams: { bash: ['description'] }, statsFile: statsFile() } }])

  it('fails a bash call without description when nothing fills it', async () => {
    const run = await runScenario({ scenario: scenario('bash-no-description') })
    expect(toolResults(run)[0]).toContain('description')
    expect(toolResults(run)[0]).not.toContain('no-description-given')
  }, 120_000)

  it('runs a bash call without description once the schema trims it', async () => {
    const run = await runScenario({ scenario: scenario('bash-no-description'), patch: trim() })
    expect(run.completed, run.stderr).toBe(true)
    expect(toolResults(run)[0]).toContain('no-description-given')
    const body = JSON.parse(readFileSync(join(run.out, 'model', '001.request.json'), 'utf8'))
    const bash = body.tools.find((t: { function: { name: string } }) => t.function.name === 'bash')
    expect(Object.keys(bash.function.parameters.properties)).not.toContain('description')
  }, 120_000)
})
