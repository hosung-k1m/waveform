// A mock OpenAI-compatible /chat/completions server that answers from a scenario, streaming SSE chunks shaped like
// OpenRouter's. Run alone: node e2e/mock-llm.ts --scenario <file> --out <dir> [--port N]
import { createServer, type Server } from 'node:http'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface ToolCall {
  name: string
  arguments: Record<string, unknown>
}
export type Step = { tools: ToolCall[]; text?: string } | { text: string }
export interface Scenario {
  prompt: string
  skill: { name: string; description?: string; text: string }
  files?: Record<string, string>
  steps: Step[]
}
export interface MockEvent {
  type: 'missing-tool' | 'skill-skipped' | 'script-exhausted'
  request: number
  [key: string]: unknown
}
export interface Mock {
  port: number
  events: MockEvent[]
  requests: () => number
  close: () => Promise<void>
}

const CHUNK_BASE = { object: 'chat.completion.chunk', model: 'deepseek/deepseek-v4.1-flash-1017', provider: 'Mock' }

function sse(res: import('node:http').ServerResponse, id: string, delta: object, finish: string | null, usage?: object): void {
  const chunk = { id, ...CHUNK_BASE, created: 0, choices: [{ index: 0, delta, finish_reason: finish, native_finish_reason: finish }], ...(usage ? { usage } : {}) }
  res.write(`data: ${JSON.stringify(chunk)}\n\n`)
}

export async function startMock(scenario: Scenario, outDir: string, port = 0): Promise<Mock> {
  mkdirSync(outDir, { recursive: true })
  const events: MockEvent[] = []
  let count = 0
  let cursor = 0
  const writeSummary = (): void => writeFileSync(join(outDir, 'summary.json'), JSON.stringify({ requests: count, events }, null, 2))

  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => {
      if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
        res.writeHead(404).end('not found')
        return
      }
      const raw = Buffer.concat(chunks).toString('utf8')
      const body = JSON.parse(raw)
      count += 1
      const n = count
      writeFileSync(join(outDir, `${String(n).padStart(3, '0')}.request.json`), JSON.stringify(body, null, 2))
      const offered = new Set<string>((body.tools ?? []).map((t: { function: { name: string } }) => t.function.name))

      // Pick the step, dropping a scripted skill call whose content a skill-preload plugin already injected.
      let step: Step | undefined
      for (;;) {
        step = scenario.steps[cursor]
        if (!step) break
        if ('tools' in step) {
          const kept = step.tools.filter((call) => {
            if (call.name !== 'skill') return true
            const skipped = raw.includes('<skill_content') && raw.includes(`name=\\"${call.arguments.name}\\"`)
            if (skipped) events.push({ type: 'skill-skipped', request: n, skill: call.arguments.name })
            return !skipped
          })
          // A step whose only calls were skipped is skipped whole: its narration alone would end the run as an answer.
          if (kept.length === 0) {
            cursor += 1
            continue
          }
          step = { ...step, tools: kept }
        }
        break
      }
      if (!step) {
        events.push({ type: 'script-exhausted', request: n })
        writeSummary()
        res.writeHead(500, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'mock scenario exhausted' } }))
        return
      }
      if ('tools' in step) {
        const missing = step.tools.map((c) => c.name).filter((name) => !offered.has(name))
        if (missing.length > 0) {
          events.push({ type: 'missing-tool', request: n, tools: missing, offered: [...offered] })
          writeSummary()
          res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: `mock: scripted tool not offered: ${missing.join(', ')}` } }))
          return
        }
      }
      cursor += 1
      writeSummary()

      const id = `gen-mock-${n}`
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
      const text = step.text ?? ''
      const calls = 'tools' in step ? step.tools : []
      if (text) sse(res, id, { role: 'assistant', content: text }, null)
      calls.forEach((call, index) => {
        const callId = `call-mock-${n}-${index}`
        sse(res, id, { role: 'assistant', content: null, tool_calls: [{ index, id: callId, type: 'function', function: { name: call.name, arguments: '' } }] }, null)
        sse(res, id, { role: 'assistant', content: null, tool_calls: [{ index, function: { arguments: JSON.stringify(call.arguments) } }] }, null)
      })
      const finish = calls.length > 0 ? 'tool_calls' : 'stop'
      const prompt = Math.ceil(raw.length / 4)
      const completion = Math.ceil((text.length + JSON.stringify(calls).length) / 4)
      sse(res, id, { content: '', role: 'assistant' }, finish, {
        prompt_tokens: prompt,
        completion_tokens: completion,
        total_tokens: prompt + completion,
        prompt_tokens_details: { cached_tokens: 0 },
      })
      res.write('data: [DONE]\n\n')
      res.end()
    })
  })
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('mock failed to bind')
  writeSummary()
  return {
    port: address.port,
    events,
    requests: () => count,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const flag = (name: string): string | undefined => args[args.indexOf(`--${name}`) + 1]
  const scenarioFile = flag('scenario')
  const out = flag('out')
  if (!scenarioFile || !out) throw new Error('usage: node e2e/mock-llm.ts --scenario <file> --out <dir> [--port N]')
  const mock = await startMock(JSON.parse(readFileSync(scenarioFile, 'utf8')) as Scenario, out, Number(flag('port') ?? 0))
  console.log(`mock listening on http://127.0.0.1:${mock.port}`)
}
