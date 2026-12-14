// The driver: runs the release dsh against the mock model for one scenario.
// node e2e/run.ts --scenario <file> [--patch <extra-patch.yml>] [--out <dir>]
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, cpSync, existsSync, rmSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startMock, type MockEvent, type Scenario } from './mock-llm.ts'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const DSH = join(homedir(), 'Documents/Classes/Senior/Fall/480-final/nanoagent/benchmark/harnesses-npm/node_modules/.bin/dsh')
const KEY_ENV = 'MOCK_API_KEY'
const MODEL = 'deepseek/deepseek-v4.1-flash-1017'

export interface RequestStat {
  request: number
  tools: number
  system: number
  messages: number
  total: number
  toolResults: number
  toolNames: string[]
}
export interface RunSummary {
  final: { type: string; reason?: { kind: string }; text?: string; message?: string } | null
  completed: boolean
  exitStatus: number | null
  requests: number
  perRequest: RequestStat[]
  toolCalls: { request: number; name: string; arguments: string }[]
  missingToolEvents: MockEvent[]
  events: MockEvent[]
  out: string
  stderr: string
  /** The run's temporary root (with `workspace`, `home` and `dsh-home` inside); kept only with `keepTemp`, which makes the caller delete it. */
  root: string
  workspace: string
}

function basePatch(baseURL: string): string {
  const disabled = ['session-title-llm', 'tool-subagent', 'tool-subagent-fork', 'tool-subagent-control', 'tool-workflow']
  return (
    disabled.map((id) => `- id: ${id}\n  disabled: true\n`).join('') +
    `- id: system-prompt\n  config:\n    personaPrefix: ${JSON.stringify('You are a helpful assistant.')}\n    includeHarnessIdentity: false\n` +
    `- id: llm-pi-ai\n  config:\n    providers:\n      "openrouter":\n        apiKeyEnv: ${JSON.stringify(KEY_ENV)}\n        baseURL: ${JSON.stringify(baseURL)}\n` +
    `        models:\n          - id: ${JSON.stringify(MODEL)}\n            contextWindow: 1048576\n            input: ["text", "image"]\n` +
    `- id: agent-default-model\n  config:\n    provider: "openrouter"\n    model: ${JSON.stringify(MODEL)}\n`
  )
}

const contentLength = (c: unknown): number => (typeof c === 'string' ? c.length : JSON.stringify(c ?? '').length)

function requestStats(out: string, count: number): { perRequest: RequestStat[]; toolCalls: RunSummary['toolCalls'] } {
  const perRequest: RequestStat[] = []
  const toolCalls: RunSummary['toolCalls'] = []
  const seen = new Set<string>()
  for (let n = 1; n <= count; n++) {
    const body = JSON.parse(readFileSync(join(out, `${String(n).padStart(3, '0')}.request.json`), 'utf8'))
    const messages: { role: string; content?: unknown; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }[] = body.messages
    const system = messages.filter((m) => m.role === 'system' || m.role === 'developer')
    const rest = messages.filter((m) => m.role !== 'system' && m.role !== 'developer')
    const tools = JSON.stringify(body.tools ?? []).length
    const sys = system.reduce((sum, m) => sum + contentLength(m.content), 0)
    const msg = JSON.stringify(rest).length
    perRequest.push({
      request: n,
      tools,
      system: sys,
      messages: msg,
      total: JSON.stringify(body).length,
      toolResults: rest.filter((m) => m.role === 'tool').reduce((sum, m) => sum + contentLength(m.content), 0),
      toolNames: (body.tools ?? []).map((t: { function: { name: string } }) => t.function.name),
    })
    // Tool calls the model made, read from the assistant turns echoed back in the following request.
    for (const m of rest) {
      for (const call of m.tool_calls ?? []) {
        if (seen.has(call.id)) continue
        seen.add(call.id)
        toolCalls.push({ request: Number(call.id.split('-')[2]), name: call.function.name, arguments: call.function.arguments })
      }
    }
  }
  return { perRequest, toolCalls }
}

export async function runScenario(opts: { scenario: string; patch?: string; out?: string; keepTemp?: boolean }): Promise<RunSummary> {
  const scenario = JSON.parse(readFileSync(opts.scenario, 'utf8')) as Scenario
  const out = resolve(opts.out ?? mkdtempSync(join(tmpdir(), 'dsh-e2e-out-')))
  mkdirSync(out, { recursive: true })
  const requestsDir = join(out, 'model')
  const mock = await startMock(scenario, requestsDir)

  const root = mkdtempSync(join(tmpdir(), 'dsh-e2e-'))
  const workspace = join(root, 'workspace')
  const home = join(root, 'home')
  const dshHome = join(root, 'dsh-home')
  for (const dir of [workspace, home, dshHome]) mkdirSync(dir)
  for (const [path, content] of Object.entries(scenario.files ?? {})) {
    mkdirSync(dirname(join(workspace, path)), { recursive: true })
    writeFileSync(join(workspace, path), content)
  }
  const skillDir = join(home, '.agents/skills', scenario.skill.name)
  mkdirSync(skillDir, { recursive: true })
  writeFileSync(
    join(skillDir, 'SKILL.md'),
    `---\nname: ${scenario.skill.name}\ndescription: ${JSON.stringify(scenario.skill.description ?? scenario.skill.name)}\n---\n\n${scenario.skill.text}\n`,
  )

  const extra = opts.patch ? readFileSync(resolve(opts.patch), 'utf8').replaceAll('$WAVEFORM_FORK', REPO) : ''
  const patchFile = join(root, 'run.patch.yml')
  writeFileSync(patchFile, basePatch(`http://127.0.0.1:${mock.port}`) + extra)
  writeFileSync(join(out, 'run.patch.yml'), basePatch(`http://127.0.0.1:${mock.port}`) + extra)

  const child = spawn(DSH, ['--profile', 'headless', '--patch', patchFile, '--json', '--approval-policy', 'never', '-'], {
    cwd: workspace,
    env: {
      PATH: `${dirname(process.execPath)}:${process.env.PATH ?? ''}`,
      HOME: home,
      DSH_HOME: dshHome,
      [KEY_ENV]: 'mock-key-not-real',
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  let stdout = ''
  let stderr = ''
  child.stdout.on('data', (d) => (stdout += d))
  child.stderr.on('data', (d) => (stderr += d))
  child.stdin.end(scenario.prompt)
  const exitStatus = await new Promise<number | null>((res) => child.on('close', res))

  let final: RunSummary['final'] = null
  for (const line of stdout.split('\n')) {
    if (!line.trim().startsWith('{')) continue
    try {
      const event = JSON.parse(line)
      if (event.type === 'final' || event.type === 'error') final = event
    } catch {
      // a non-JSON line: dsh diagnostics
    }
  }
  writeFileSync(join(out, 'stdout.jsonl'), stdout)
  writeFileSync(join(out, 'stderr.txt'), stderr)
  if (existsSync(join(dshHome, 'waveform'))) cpSync(join(dshHome, 'waveform'), join(out, 'waveform'), { recursive: true })
  if (existsSync(join(dshHome, 'sessions'))) cpSync(join(dshHome, 'sessions'), join(out, 'sessions'), { recursive: true })
  await mock.close()

  const count = mock.requests()
  const { perRequest, toolCalls } = requestStats(requestsDir, count)
  const summary: RunSummary = {
    final,
    completed: final?.type === 'final' && final.reason?.kind === 'completed' && exitStatus === 0,
    exitStatus,
    requests: count,
    perRequest,
    toolCalls,
    missingToolEvents: mock.events.filter((e) => e.type === 'missing-tool'),
    events: mock.events,
    out,
    stderr: stderr.slice(-2000),
    root,
    workspace,
  }
  writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 2))
  if (!opts.keepTemp) rmSync(root, { recursive: true, force: true })
  return summary
}

export function parseFlags(args: string[]): Record<string, string> {
  const flags: Record<string, string> = {}
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i]
    if (!key?.startsWith('--') || args[i + 1] === undefined) throw new Error(`bad argument: ${key}`)
    flags[key.slice(2)] = args[i + 1]!
  }
  return flags
}

if (import.meta.main) {
  const flags = parseFlags(process.argv.slice(2))
  if (!flags.scenario) throw new Error('usage: node e2e/run.ts --scenario <file> [--patch <extra-patch.yml>] [--out <dir>]')
  const summary = await runScenario({ scenario: flags.scenario, ...flags.patch === undefined ? {} : { patch: flags.patch }, ...flags.out === undefined ? {} : { out: flags.out } })
  console.log(JSON.stringify(summary, null, 2))
  process.exitCode = summary.completed ? 0 : 1
}
