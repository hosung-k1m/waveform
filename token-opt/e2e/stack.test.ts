// The whole stack in one dsh: dshx-final-wp's plugins (tool-allowlist, skill-preload with dropCatalog, schema-trim,
// run-hints, workspace-preview) plus the candidates line-dedup, table-sketch, output-cap, path-relativize and
// prefix-order, over a multi-step scenario. Whatever each plugin rewrites, a request's messages must extend the previous
// request's byte for byte, or the provider's prefix cache would miss.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runScenario, type RunSummary } from './run.ts'

const scenario = resolve(import.meta.dirname, 'scenarios', 'whole-stack.json')
const HINTS = ['Use relative paths; there is no /tmp.', 'End with only the <answer> block.']
const ALLOWED = ['bash', 'read', 'write', 'skill', 'read_image']

interface Message { role: string; content?: unknown }
interface Body { messages: Message[]; tools?: { function: { name: string; parameters: { properties: object } } }[] }

const requestBody = (summary: RunSummary, n: number): Body => JSON.parse(readFileSync(join(summary.out, 'model', `${String(n).padStart(3, '0')}.request.json`), 'utf8'))
const bodies = (summary: RunSummary): Body[] => Array.from({ length: summary.requests }, (_, i) => requestBody(summary, i + 1))
const text = (m: Message): string => typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
const toolResults = (body: Body): string[] => body.messages.filter(m => m.role === 'tool').map(text)
const stats = (file: string): Record<string, unknown>[] => readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))

describe('whole stack', () => {
  it('rewrites only new results: each request starts with the previous request\'s messages, byte for byte', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-e2e-stack-'))
    const stat = (plugin: string): string => join(dir, `${plugin}.jsonl`)
    const entries: { id: string; config: Record<string, unknown> }[] = [
      { id: 'token-opt-tool-allowlist', config: { allow: ALLOWED } },
      { id: 'token-opt-skill-preload', config: { maxSkills: 1, dropCatalog: true } },
      { id: 'token-opt-schema-trim', config: { dropParams: { '*': ['sandbox_permissions', 'justification'] } } },
      { id: 'token-opt-run-hints', config: { hints: HINTS } },
      { id: 'token-opt-workspace-preview', config: { maxDepth: 2, maxEntries: 60, maxFileBytes: 4096, maxTotalBytes: 12288 } },
      { id: 'token-opt-line-dedup', config: {} },
      { id: 'token-opt-table-sketch', config: {} },
      { id: 'token-opt-output-cap', config: {} },
      { id: 'token-opt-path-relativize', config: {} },
      { id: 'token-opt-prefix-order', config: {} },
    ]
    const patchFile = join(dir, 'patch.yml')
    writeFileSync(patchFile, `- id: spill-local\n  config:\n    root: ${JSON.stringify(join(dir, 'spill'))}\n- insert:\n${entries.map(({ id, config }) =>
      `    - id: ${id}\n      name: '$DSH_FORK/token-opt/dist/${id.replace('token-opt-', '')}.mjs'\n      config: ${JSON.stringify({ ...config, statsFile: stat(id.replace('token-opt-', '')) })}\n`).join('')}`)
    try {
      const run = await runScenario({ scenario, patch: patchFile })
      expect(run.completed, run.stderr).toBe(true)
      expect(run.requests).toBe(7)
      expect(run.missingToolEvents).toEqual([])
      const all = bodies(run)

      // The prefix property: request n+1 begins with all of request n's messages.
      for (let n = 1; n < all.length; n++) {
        const previous = JSON.stringify(all[n - 1]!.messages).slice(0, -1)
        expect(JSON.stringify(all[n]!.messages).startsWith(previous), `request ${n + 1} does not extend request ${n}`).toBe(true)
      }
      // So do the tools, which are the same list on every request.
      for (const body of all) {
        expect(JSON.stringify(body.tools)).toBe(JSON.stringify(all[0]!.tools))
        expect(body.tools!.map(t => t.function.name).sort()).toEqual([...ALLOWED].sort())
        expect(Object.keys(body.tools!.find(t => t.function.name === 'bash')!.function.parameters.properties)).not.toContain('sandbox_permissions')
      }

      // Hints first, then the skill, with the catalog gone; the rest behind them.
      const first = all[0]!.messages.filter(m => m.role !== 'system' && m.role !== 'developer')
      expect(text(first[0]!)).toContain(HINTS[0]!)
      expect(text(first[1]!)).toContain('<skill_content')
      for (const body of all) expect(JSON.stringify(body.messages)).not.toContain('<available_skills>')

      // What each plugin did to the new results.
      const results = toolResults(all.at(-1)!)
      const [csv, log, notes, written, csvAgain, report] = results as [string, string, string, string, string, string]
      expect(csv).toContain('<path>data.csv</path>')
      expect(csv).toContain('[Summary of the whole table: 80 data rows, 3 columns')
      expect(log).toContain('lines omitted ...]')
      expect(log).toMatch(/\n\[full output saved to .+; Use read with offset\/limit, or grep this path to search within it\.\]$/)
      expect(notes).toContain('<path>notes.txt</path>')
      expect(written).toContain('report.txt')
      expect(csvAgain).toContain('already shown earlier in this conversation]')
      // report.txt repeats notes.txt, line for line.
      expect(report).toContain('already shown earlier in this conversation]')

      // Every plugin logged, and every line has an event.
      for (const plugin of ['tool-allowlist', 'skill-preload', 'schema-trim', 'run-hints', 'workspace-preview', 'line-dedup', 'table-sketch', 'output-cap', 'path-relativize', 'prefix-order']) {
        const lines = stats(stat(plugin))
        expect(lines.length, plugin).toBeGreaterThan(0)
        for (const line of lines) expect(line, plugin).toMatchObject({ plugin, event: expect.any(String) })
      }
      expect(stats(stat('prefix-order'))).toHaveLength(1)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 180_000)
})
