// Integration tests for tool-allowlist, run-hints and skill-preload's dropCatalog: the release dsh against the mock
// model, checked on the recorded requests.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderFile } from '../shared/read-format.ts'
import { runScenario, type RunSummary } from './run.ts'

const scenario = resolve(import.meta.dirname, 'scenarios', 'skill-bash-answer.json')
const HINT_LINES = ['Use relative paths; there is no /tmp.', 'End with only the <answer> block.']
const HINTS = HINT_LINES.join('\n')

interface Message { role: string; content?: unknown }
interface Body { messages: Message[]; tools?: unknown[] }

const requestBody = (summary: RunSummary, n: number): Body => JSON.parse(readFileSync(join(summary.out, 'model', `${String(n).padStart(3, '0')}.request.json`), 'utf8'))
const bodies = (summary: RunSummary): Body[] => Array.from({ length: summary.requests }, (_, i) => requestBody(summary, i + 1))
const system = (body: Body): string => JSON.stringify(body.messages.filter(m => m.role === 'system' || m.role === 'developer'))
const conversation = (body: Body): Message[] => body.messages.filter(m => m.role !== 'system' && m.role !== 'developer')
const text = (m: Message): string => typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
// Each run has its own temp workspace; its path is the only per-run difference in the runtime-context message.
const normalized = (messages: Message[]): string => JSON.stringify(messages).replaceAll(/dsh-e2e-[A-Za-z0-9]+/g, 'dsh-e2e-X')

function patch(entries: { id: string; config: Record<string, unknown> }[]): string {
  const file = join(mkdtempSync(join(tmpdir(), 'dsh-e2e-wp-')), 'patch.yml')
  writeFileSync(file, `- insert:\n${entries.map(e => `    - id: ${e.id}\n      name: '$DSH_FORK/token-opt/dist/${e.id.replace('token-opt-', '')}.mjs'\n      config: ${JSON.stringify(e.config)}\n`).join('')}`)
  return file
}
const statsFile = (): string => join(mkdtempSync(join(tmpdir(), 'dsh-e2e-wp-stats-')), 'stats.jsonl')
const stats = (file: string): Record<string, unknown>[] => readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))

describe('tool-allowlist', () => {
  it('offers the same tools and system prompt on every request, without the denied tools and their sections', async () => {
    const file = statsFile()
    const base = await runScenario({ scenario })
    const run = await runScenario({ scenario, patch: patch([{ id: 'token-opt-tool-allowlist', config: { allow: ['bash', 'skill', 'read'], statsFile: file } }]) })
    expect(run.completed, run.stderr).toBe(true)
    const [first, ...rest] = bodies(run)
    expect(rest.length).toBeGreaterThan(0)
    for (const body of rest) {
      expect(JSON.stringify(body.tools)).toBe(JSON.stringify(first!.tools))
      expect(system(body)).toBe(system(first!))
    }
    expect(run.perRequest[0]!.toolNames.sort()).toEqual(['bash', 'read', 'skill'])
    const line = stats(file)[0]!
    expect(line.allowed).toEqual(['bash', 'skill', 'read'])
    expect((line.denied as string[]).length).toBeGreaterThan(0)
    expect((line.droppedSections as string[])).toContain('tool:grep')
    expect(system(first!)).not.toContain('grep')
    expect(system(bodies(base)[0]!).length).toBeGreaterThan(system(first!).length)
    console.log(`tool-allowlist: system ${base.perRequest[0]!.system} -> ${run.perRequest[0]!.system}, tools ${base.perRequest[0]!.tools} -> ${run.perRequest[0]!.tools}, dropped ${JSON.stringify(line.droppedSections)}`)
  }, 120_000)

  it('fails the run when allow names a tool that is not registered', async () => {
    const run = await runScenario({ scenario, patch: patch([{ id: 'token-opt-tool-allowlist', config: { allow: ['bash', 'nope'], statsFile: statsFile() } }]) })
    expect(run.completed).toBe(false)
    expect(JSON.stringify(run.final)).toContain('not registered')
  }, 120_000)
})

describe('run-hints', () => {
  it('injects its message once, after the system prompt, leaving system and tools byte-identical', async () => {
    const file = statsFile()
    const base = await runScenario({ scenario })
    const run = await runScenario({ scenario, patch: patch([{ id: 'token-opt-run-hints', config: { hints: HINT_LINES, statsFile: file } }]) })
    expect(run.completed, run.stderr).toBe(true)
    const baseBodies = bodies(base)
    const runBodies = bodies(run)
    expect(JSON.stringify(runBodies[0]!.tools)).toBe(JSON.stringify(baseBodies[0]!.tools))
    expect(system(runBodies[0]!)).toBe(system(baseBodies[0]!))
    for (const body of runBodies) expect(body.messages.filter(m => text(m).includes(HINT_LINES[0]!))).toHaveLength(1)
    const index = runBodies[0]!.messages.findIndex(m => text(m).includes(HINT_LINES[0]!))
    expect(runBodies[0]!.messages.slice(0, index).some(m => m.role === 'system' || m.role === 'developer')).toBe(true)
    expect(runBodies[0]!.messages.slice(index).every(m => m.role !== 'system' && m.role !== 'developer')).toBe(true)
    // the hints are the only difference in the conversation of request 1
    expect(normalized(conversation(runBodies[0]!).filter(m => !text(m).includes(HINT_LINES[0]!)))).toBe(normalized(conversation(baseBodies[0]!)))
    expect(stats(file)).toEqual([{ plugin: 'run-hints', event: 'injected', chars: HINTS.length }])
    console.log(`run-hints: request 1 total ${base.perRequest[0]!.total} -> ${run.perRequest[0]!.total} (+${run.perRequest[0]!.total - base.perRequest[0]!.total}), hints ${HINTS.length} chars`)
  }, 120_000)
})

describe('skill-preload dropCatalog', () => {
  const preload = (dropCatalog: boolean, file: string, extra: { id: string; config: Record<string, unknown> }[] = []): string =>
    patch([...extra, { id: 'token-opt-skill-preload', config: { maxSkills: 5, dropCatalog, statsFile: file } }])

  it('removes the catalog from every request and keeps system and tools byte-identical', async () => {
    const keep = await runScenario({ scenario, patch: preload(false, statsFile()) })
    const drop = await runScenario({ scenario, patch: preload(true, statsFile()) })
    expect(keep.completed, keep.stderr).toBe(true)
    expect(drop.completed, drop.stderr).toBe(true)
    for (const body of bodies(keep)) expect(JSON.stringify(body.messages)).toContain('<available_skills>')
    for (const body of bodies(drop)) {
      expect(JSON.stringify(body.messages)).not.toContain('<available_skills>')
      expect(JSON.stringify(body.messages)).toContain('<skill_content')
    }
    expect(JSON.stringify(bodies(drop)[0]!.tools)).toBe(JSON.stringify(bodies(keep)[0]!.tools))
    expect(system(bodies(drop)[0]!)).toBe(system(bodies(keep)[0]!))
    console.log(`dropCatalog: request chars ${keep.perRequest.map(r => r.total)} -> ${drop.perRequest.map(r => r.total)}`)
  }, 120_000)

  it('composes with run-hints: both messages appear once, catalog gone', async () => {
    const file = statsFile()
    const hintsFile = statsFile()
    const run = await runScenario({ scenario, patch: preload(true, file, [{ id: 'token-opt-run-hints', config: { hints: HINT_LINES, statsFile: hintsFile } }]) })
    expect(run.completed, run.stderr).toBe(true)
    for (const body of bodies(run)) {
      const all = JSON.stringify(body.messages)
      expect(body.messages.filter(m => text(m).includes(HINT_LINES[0]!))).toHaveLength(1)
      expect(body.messages.filter(m => m.role === 'user' && text(m).includes('<skill_content'))).toHaveLength(1)
      expect(all).not.toContain('<available_skills>')
    }
    const order = conversation(bodies(run)[0]!).map(m => text(m).includes(HINT_LINES[0]!) ? 'hints' : text(m).includes('<skill_content') ? 'skill' : m.role)
    console.log(`compose order: ${order.join(' < ')}`)
  }, 120_000)
})

describe('prefix-order', () => {
  it('puts hints, then the skill, then the rest in every request, and writes ~ for the home in the skill base directory', async () => {
    const orderFile = statsFile()
    const run = await runScenario({
      scenario,
      // Listed first on purpose: where the plugin sits in the patch makes no difference.
      patch: patch([
        { id: 'token-opt-prefix-order', config: { statsFile: orderFile } },
        { id: 'token-opt-skill-preload', config: { maxSkills: 5, dropCatalog: true, statsFile: statsFile() } },
        { id: 'token-opt-run-hints', config: { hints: HINT_LINES, statsFile: statsFile() } },
        { id: 'token-opt-workspace-preview', config: { maxDepth: 2, maxEntries: 20, maxFileBytes: 4096, maxTotalBytes: 8192, statsFile: statsFile() } },
      ]),
    })
    expect(run.completed, run.stderr).toBe(true)
    const label = (m: Message): string => text(m).includes(HINT_LINES[0]!) ? 'hints' : text(m).includes('<skill_content') ? 'skill' : text(m).includes('<workspace_preview>') ? 'preview' : text(m).includes('Current runtime context') ? 'context' : m.role
    const first = conversation(bodies(run)[0]!).map(label)
    expect(first.slice(0, 2)).toEqual(['hints', 'skill'])
    expect(first.slice(2)).toEqual(expect.arrayContaining(['user', 'context', 'preview']))
    // Each later request extends the first request's messages byte for byte.
    const firstMessages = JSON.stringify(bodies(run)[0]!.messages).slice(0, -1)
    for (const body of bodies(run).slice(1)) expect(JSON.stringify(body.messages).startsWith(firstMessages)).toBe(true)
    const skill = text(conversation(bodies(run)[0]!)[1]!)
    expect(skill).toContain('Base directory for this skill: ~/.agents/skills/sum-data')
    // Only its decision is logged, once.
    expect(stats(orderFile)).toEqual([{ plugin: 'prefix-order', event: 'ordered', order: expect.any(Array), moved: true, baseDirectoriesRewritten: 1 }])
    console.log(`prefix-order: request 1 order ${first.join(' < ')}`)
  }, 120_000)
})

describe('path-relativize and workspace-preview relativePaths', () => {
  const readScenario = resolve(import.meta.dirname, 'scenarios', 'read-twice.json')
  it('shows relative paths in new read results and in the preview', async () => {
    const file = statsFile()
    const run = await runScenario({
      scenario: readScenario,
      patch: patch([
        { id: 'token-opt-workspace-preview', config: { maxDepth: 2, maxEntries: 20, maxFileBytes: 4096, maxTotalBytes: 8192, relativePaths: true, statsFile: statsFile() } },
        { id: 'token-opt-path-relativize', config: { statsFile: file } },
      ]),
    })
    expect(run.completed, run.stderr).toBe(true)
    const last = JSON.stringify(bodies(run).at(-1)!.messages)
    expect(last).not.toMatch(/<path>\//)
    expect(last).toContain('<path>data.txt</path>')
    expect(stats(file).filter(line => line.event === 'rewritten')).toHaveLength(2)
    const [line] = stats(file)
    expect(line!.newChars as number).toBeLessThan(line!.chars as number)
  }, 120_000)
})

describe('workspace-preview', () => {
  const readScenario = resolve(import.meta.dirname, 'scenarios', 'read-twice.json')
  it('sends a plain user message whose text is exactly the rendered preview, whatever its source kind', async () => {
    const file = statsFile()
    const run = await runScenario({
      scenario: readScenario,
      patch: patch([{ id: 'token-opt-workspace-preview', config: { maxDepth: 2, maxEntries: 20, maxFileBytes: 4096, maxTotalBytes: 8192, relativePaths: true, statsFile: file } }]),
    })
    expect(run.completed, run.stderr).toBe(true)
    const data = (JSON.parse(readFileSync(readScenario, 'utf8')) as { files: Record<string, string> }).files['data.txt']!
    const expected = [
      '<workspace_preview>',
      "These are the working directory's files as they were when the session started.",
      '',
      '<listing>',
      `data.txt (${data.length} bytes)`,
      '</listing>',
      '',
      renderFile('data.txt', data),
      '</workspace_preview>',
    ].join('\n')
    // The same golden text, byte for byte, as when the injection carried the `skill-invocation` source kind.
    const previews = conversation(bodies(run)[0]!).filter(m => text(m).includes('<workspace_preview>'))
    expect(previews).toHaveLength(1)
    expect(previews[0]).toEqual({ role: 'user', content: expected })
    expect(stats(file)).toMatchObject([{ event: 'injected', files: 1, chars: expected.length }])
  }, 120_000)
})

describe('read with ~', () => {
  it('expands ~/ to the home directory, which is why a skill base directory can be written with ~', async () => {
    const run = await runScenario({ scenario: resolve(import.meta.dirname, 'scenarios', 'read-home-tilde.json') })
    expect(run.completed, run.stderr).toBe(true)
    expect(JSON.stringify(bodies(run).at(-1)!.messages)).toContain('# sum-data')
  }, 120_000)
})
