// Offline benchmark of the abstract's data-structure comparisons, with no network and no LLM:
//   1. dedup-exact: Bloom screen vs plain map, on the baseline transcripts' tool results and on synthetic scale-ups.
//   2. tool-select: random-hyperplane LSH vs exhaustive cosine, on the 17-tool catalog and synthetic catalogs.
// node --expose-gc bench/offline.ts [outputsDir]   (from token-opt/; writes bench/results/offline.{json,md})
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { mersenne } from 'pure-rand/generator/mersenne'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { ExactIndex } from '../plugins/dedup-exact/core.ts'
import type { IndexKind } from '../plugins/dedup-exact/core.ts'
import { buildIndex, search, searchLsh, select } from '../plugins/tool-select/core.ts'
import type { SelectConfig, ToolInfo } from '../plugins/tool-select/core.ts'

const OUTPUTS = process.argv[2] ?? join(homedir(), 'Documents/Classes/Senior/Fall/480-final/nanoagent/outputs')
const gc = (globalThis as { gc?: () => void }).gc ?? (() => { throw new Error('run with node --expose-gc') })
const RESULTS = new URL('./results/', import.meta.url)

const stats = (xs: number[]): { median: number; p95: number; mean: number } => {
  const s = [...xs].sort((a, b) => a - b)
  return { median: s[Math.floor(s.length / 2)]!, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]!, mean: s.reduce((a, b) => a + b, 0) / s.length }
}
const round = (x: number, d = 2): number => Math.round(x * 10 ** d) / 10 ** d

// ---------- transcripts ----------
interface Run { prompt: string; results: { callId: string; toolName: string; text: string }[]; toolsUsed: string[] }
function loadRuns(): Run[] {
  return readdirSync(OUTPUTS).filter(name => /^task-.*--harness-dsh--/.test(name)).sort().map((dir) => {
    const entries = JSON.parse(readFileSync(join(OUTPUTS, dir, 'transcript.json'), 'utf8')).entries as { type: string; content: unknown; tool_call_id?: string }[]
    const names = new Map<string, string>()
    for (const e of entries) if (e.type === 'assistant_tool_call') names.set(e.tool_call_id!, (e.content as { name: string }).name)
    const prompt = entries.find(e => e.type === 'user_prompt')!.content as string
    const results = entries.filter(e => e.type === 'tool_result')
      .map(e => ({ callId: e.tool_call_id!, toolName: names.get(e.tool_call_id!) ?? 'unknown', text: e.content as string }))
    return { prompt, results, toolsUsed: [...new Set(names.values())] }
  })
}

// ---------- dedup-exact ----------
interface Replay { lookups: number; micros: number[]; duplicates: number; falsePositives: number; unique: number }
function replay(kind: IndexKind, sessions: { callId: string; toolName: string; text: string }[][], capacity: number): Replay {
  const out: Replay = { lookups: 0, micros: [], duplicates: 0, falsePositives: 0, unique: 0 }
  for (const session of sessions) {
    const index = new ExactIndex({ index: kind, bloomCapacity: capacity, bloomErrorRate: 0.01 })
    for (const { callId, toolName, text } of session) {
      const start = performance.now()
      const { decision } = index.check(text, { callId, toolName })
      out.micros.push((performance.now() - start) * 1000)
      out.lookups++
      if (decision === 'duplicate') out.duplicates++
      else if (decision === 'bloom-false-positive') out.falsePositives++
      else out.unique++
    }
  }
  return out
}
const summarize = (r: Replay) => ({ lookups: r.lookups, duplicates: r.duplicates, bloomFalsePositives: r.falsePositives, micros: Object.fromEntries(Object.entries(stats(r.micros)).map(([k, v]) => [k, round(v, 3)])) })

/** Heap bytes retained by one index holding `texts` (all distinct), plus the Bloom filter's own bit array. */
function indexMemory(kind: IndexKind, texts: string[], capacity: number): { heapBytes: number; bloomBytes: number } {
  gc(); gc()
  const before = process.memoryUsage().heapUsed
  const index = new ExactIndex({ index: kind, bloomCapacity: capacity, bloomErrorRate: 0.01 })
  texts.forEach((text, i) => index.check(text, { callId: `c${i}`, toolName: 'bash' }))
  gc(); gc()
  const heapBytes = process.memoryUsage().heapUsed - before
  const bloom = (index as unknown as { bloom?: { size: number } }).bloom
  return { heapBytes, bloomBytes: bloom === undefined ? 0 : Math.ceil(bloom.size / 8) }
}

function runDedup(runs: Run[]) {
  const sessions = runs.map(run => run.results)
  const texts = sessions.flat()
  const real: Record<string, unknown> = {}
  // untimed warm-up so JIT and crypto init do not land in the first measured kind
  replay('map', sessions, 10000); replay('bloom', sessions, 10000)
  for (const kind of ['map', 'bloom'] as const) real[kind] = summarize(replay(kind, sessions, 10000))
  const distinctReal = [...new Set(texts.map(t => t.text))]
  const realMemory = Object.fromEntries((['map', 'bloom'] as const).map(kind => [kind, indexMemory(kind, distinctReal, 10000)]))
  const realChars = texts.map(t => t.text.length)

  // Synthetic: n distinct results of ~1 KiB, then the same n again as a duplicate pass (so half the lookups hit), one session.
  const synthetic = [1000, 10000, 100000, 1000000].map((n) => {
    const rng = mersenne(7)
    const make = (i: number): string => `result ${i} ${uniformInt(rng, 0, 2 ** 30)} ${'x'.repeat(1000)}`
    const distinct = Array.from({ length: n }, (_, i) => make(i))
    const stream = [...distinct, ...distinct.slice(0, Math.floor(n / 2))].map((text, i) => ({ callId: `c${i}`, toolName: 'bash', text }))
    const row: Record<string, unknown> = { distinct: n, lookups: stream.length }
    for (const kind of ['map', 'bloom'] as const) {
      // capacity = n: the filter is sized for the session, as bloomCapacity is meant to be set
      row[kind] = { ...summarize(replay(kind, [stream], n)), ...indexMemory(kind, distinct, n) }
    }
    return row
  })
  // Capacity-exceeded case: filter sized for 10k (the plugin default) but fed 100k distinct, so its false-positive rate climbs.
  const overflow = (() => {
    const distinct = Array.from({ length: 100000 }, (_, i) => `overflow ${i} ${'y'.repeat(200)}`).map((text, i) => ({ callId: `c${i}`, toolName: 'bash', text }))
    return { capacity: 10000, distinct: 100000, ...summarize(replay('bloom', [distinct], 10000)) }
  })()
  return { realRuns: runs.length, realResults: texts.length, realDistinct: distinctReal.length, realChars: { median: stats(realChars).median, p95: stats(realChars).p95, max: Math.max(...realChars) }, real, realMemory, synthetic, overflow }
}

// ---------- tool-select ----------
const lshConfigs: { label: string; bits: number; tables: number }[] = [
  { label: 'default (bits=3, tables=16)', bits: 3, tables: 16 },
  { label: 'bits=8, tables=16', bits: 8, tables: 16 },
  { label: 'bits=12, tables=8', bits: 12, tables: 8 },
]
const baseConfig: SelectConfig = { search: 'lsh', k: 3, alwaysInclude: ['bash', 'skill', 'read', 'write'], dim: 512, bits: 3, tables: 16, seed: 1 }

function syntheticCatalog(n: number, seed: number): { tools: ToolInfo[]; words: string[][] } {
  const rng = mersenne(seed)
  const vocab = Array.from({ length: 3000 }, (_, i) => `term${i}`)
  // Zipf-ish: squaring a uniform draw skews toward low-index words, so common words exist like in real descriptions.
  const word = (): string => vocab[Math.floor((uniformInt(rng, 0, 999999) / 1e6) ** 2 * vocab.length)]!
  const words = Array.from({ length: n }, () => Array.from({ length: 40 }, word))
  const tools = words.map((w, i): ToolInfo => ({ name: `tool_${i}`, description: w.join(' '), parameterNames: [w[0]!, w[1]!], chars: w.join(' ').length + 200 }))
  return { tools, words }
}

const recallAt = (lsh: string[], exact: string[]): number => exact.length === 0 ? 1 : lsh.filter(n => exact.includes(n)).length / exact.length

function measure(tools: ToolInfo[], queries: string[], k: number, bits: number, tables: number) {
  const config = { ...baseConfig, alwaysInclude: [], k, bits, tables }
  const t0 = performance.now()
  const index = buildIndex(tools, config)
  const buildMs = performance.now() - t0
  const lshT: number[] = [], exT: number[] = [], recalls: number[] = []
  for (const q of queries) {
    let s = performance.now(); const lsh = searchLsh(index, [q], k); lshT.push((performance.now() - s) * 1000)
    s = performance.now(); const exact = search(index, [q], k); exT.push((performance.now() - s) * 1000)
    recalls.push(recallAt(lsh, exact))
  }
  return { k, bits, tables, queries: queries.length, buildMs: round(buildMs, 1), recall: round(recalls.reduce((a, b) => a + b, 0) / recalls.length, 4), lshMicros: Object.fromEntries(Object.entries(stats(lshT)).map(([a, b]) => [a, round(b, 1)])), exhaustiveMicros: Object.fromEntries(Object.entries(stats(exT)).map(([a, b]) => [a, round(b, 1)])) }
}

function runToolSelect(runs: Run[]) {
  const catalog = JSON.parse(readFileSync(new URL('../plugins/tool-select/fixtures/catalog.json', import.meta.url), 'utf8')) as ToolInfo[]
  const prompts = runs.map(r => r.prompt)
  // warm-up
  measure(catalog, prompts, 3, 3, 16)
  const real = lshConfigs.flatMap(c => [3, 5].map(k => ({ config: c.label, ...measure(catalog, prompts, k, c.bits, c.tables) })))

  // Real catalog, plugin defaults: which tools the baseline used are offered (alwaysInclude plus the top-k picks)?
  const used = ['bash', 'skill', 'read', 'write', 'read_image', 'grep', 'glob']
  const index = buildIndex(catalog, baseConfig)
  const covered = new Map<string, { used: number; offeredLsh: number; offeredExhaustive: number }>()
  const exhaustiveIndex = buildIndex(catalog, { ...baseConfig, search: 'exhaustive' })
  let runsFullyCovered = 0, runsFullyCoveredExhaustive = 0
  runs.forEach((run) => {
    const lsh = new Set(select(index, [run.prompt]).offered)
    const ex = new Set(select(exhaustiveIndex, [run.prompt]).offered)
    for (const tool of run.toolsUsed) {
      const row = covered.get(tool) ?? { used: 0, offeredLsh: 0, offeredExhaustive: 0 }
      row.used++; if (lsh.has(tool)) row.offeredLsh++; if (ex.has(tool)) row.offeredExhaustive++
      covered.set(tool, row)
    }
    if (run.toolsUsed.every(t => lsh.has(t))) runsFullyCovered++
    if (run.toolsUsed.every(t => ex.has(t))) runsFullyCoveredExhaustive++
  })
  const offeredTools = [...new Set(runs.flatMap(r => select(index, [r.prompt]).offered))]
  const coverage = {
    alwaysInclude: baseConfig.alwaysInclude,
    baselineToolsExpected: used,
    toolsActuallyUsed: Object.fromEntries([...covered].sort()),
    runsAllUsedToolsOffered: { lsh: runsFullyCovered, exhaustive: runsFullyCoveredExhaustive, of: runs.length },
    offeredAcrossRuns: offeredTools,
    meanRecallPlugin: round(runs.reduce((s, r) => s + (select(index, [r.prompt]).recall ?? 0), 0) / runs.length, 4),
  }

  // Synthetic catalogs: queries are 12 words sampled from a random tool's description (so a true neighbour exists).
  const synthetic = [100, 1000, 10000].flatMap((n) => {
    const { tools, words } = syntheticCatalog(n, 11 + n)
    const rng = mersenne(99)
    const queries = Array.from({ length: 200 }, () => {
      const w = words[uniformInt(rng, 0, n - 1)]!
      return Array.from({ length: 12 }, () => w[uniformInt(rng, 0, w.length - 1)]).join(' ')
    })
    return lshConfigs.flatMap(c => [3, 10].map(k => ({ tools: n, config: c.label, ...measure(tools, queries, k, c.bits, c.tables) })))
  })
  return { catalogSize: catalog.length, queries: prompts.length, real, coverage, synthetic }
}

// ---------- output ----------
function markdown(d: { dedup: ReturnType<typeof runDedup>; toolSelect: ReturnType<typeof runToolSelect> }): string {
  const L: string[] = []
  const t = d.dedup
  L.push('# Offline benchmark', '', 'Generated by `bench/offline.ts`; times in microseconds. Real data: ' + `${t.realRuns} baseline dsh runs, ${t.realResults} tool results (${t.realDistinct} distinct texts; chars median ${t.realChars.median}, p95 ${t.realChars.p95}, max ${t.realChars.max}), one index per run.`, '')
  L.push('## dedup-exact: Bloom vs map', '', '| data | index | lookups | duplicates | bloom FPs | median us | p95 us | heap bytes | bloom bytes |', '|---|---|---|---|---|---|---|---|---|')
  for (const kind of ['map', 'bloom'] as const) {
    const r = t.real[kind] as ReturnType<typeof summarize>; const m = t.realMemory[kind]!
    L.push(`| real | ${kind} | ${r.lookups} | ${r.duplicates} | ${r.bloomFalsePositives} | ${r.micros.median} | ${r.micros.p95} | ${m.heapBytes} | ${m.bloomBytes} |`)
  }
  for (const s of t.synthetic as Record<string, any>[]) for (const kind of ['map', 'bloom']) {
    const r = s[kind]
    L.push(`| synthetic ${s.distinct} distinct | ${kind} | ${r.lookups} | ${r.duplicates} | ${r.bloomFalsePositives} | ${r.micros.median} | ${r.micros.p95} | ${r.heapBytes} | ${r.bloomBytes} |`)
  }
  const o = t.overflow
  L.push(`| overflow (capacity ${o.capacity}) ${o.distinct} distinct | bloom | ${o.lookups} | ${o.duplicates} | ${o.bloomFalsePositives} | ${o.micros.median} | ${o.micros.p95} | | |`, '')
  const ts = d.toolSelect
  L.push('## tool-select: LSH vs exhaustive cosine', '', `Real catalog (${ts.catalogSize} tools, ${ts.queries} first-prompt queries, no always-include in the timing runs):`, '', '| config | k | recall@k | build ms | LSH median us | LSH p95 us | exh median us | exh p95 us |', '|---|---|---|---|---|---|---|---|')
  for (const r of ts.real) L.push(`| ${r.config} | ${r.k} | ${r.recall} | ${r.buildMs} | ${(r.lshMicros as any).median} | ${(r.lshMicros as any).p95} | ${(r.exhaustiveMicros as any).median} | ${(r.exhaustiveMicros as any).p95} |`)
  L.push('', 'Synthetic catalogs (200 queries each):', '', '| tools | config | k | recall@k | build ms | LSH median us | LSH p95 us | exh median us | exh p95 us |', '|---|---|---|---|---|---|---|---|---|')
  for (const r of ts.synthetic) L.push(`| ${r.tools} | ${r.config} | ${r.k} | ${r.recall} | ${r.buildMs} | ${(r.lshMicros as any).median} | ${(r.lshMicros as any).p95} | ${(r.exhaustiveMicros as any).median} | ${(r.exhaustiveMicros as any).p95} |`)
  const c = ts.coverage
  L.push('', `Coverage on the real catalog with plugin defaults (alwaysInclude ${c.alwaysInclude.join(', ')}; k=3). Runs where every tool the model used was offered: LSH ${c.runsAllUsedToolsOffered.lsh}/${c.runsAllUsedToolsOffered.of}, exhaustive ${c.runsAllUsedToolsOffered.exhaustive}/${c.runsAllUsedToolsOffered.of}. Mean plugin-reported recall ${c.meanRecallPlugin}.`, '', '| tool | runs using it | offered (LSH) | offered (exhaustive) |', '|---|---|---|---|')
  for (const [tool, r] of Object.entries(c.toolsActuallyUsed)) L.push(`| ${tool} | ${r.used} | ${r.offeredLsh} | ${r.offeredExhaustive} |`)
  return L.join('\n') + '\n'
}

const runs = loadRuns()
const data = { dedup: runDedup(runs), toolSelect: runToolSelect(runs) }
mkdirSync(RESULTS, { recursive: true })
writeFileSync(new URL('offline.json', RESULTS), JSON.stringify(data, null, 2) + '\n')
writeFileSync(new URL('offline.md', RESULTS), markdown(data))
console.log(markdown(data))
