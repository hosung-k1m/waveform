// tool-select core: pure logic, no dsh context. Hashed bag-of-words embeddings of tool descriptions, random-hyperplane
// LSH (or exhaustive cosine) to pick the tools a request offers, and the state find_tools mutates.
// No maintained npm package does random-hyperplane LSH over dense vectors (simhash-js and minhash hash documents, not
// embeddings), so the hyperplanes are generated here; the seeded PRNG is pure-rand's and the feature hash is node:crypto.
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { mersenne } from 'pure-rand/generator/mersenne'
import { uniformInt } from 'pure-rand/distribution/uniformInt'

export interface SelectConfig {
  search: 'lsh' | 'exhaustive'
  /** How many non-always tools to offer. */
  k: number
  alwaysInclude: string[]
  /** Hash dimension of the embedding. */
  dim: number
  /** Hyperplane bits per table. */
  bits: number
  tables: number
  seed: number
}

export interface ToolInfo {
  name: string
  description: string
  parameterNames: string[]
  /** Characters of the tool's definition as sent to the model. */
  chars: number
}

type Vector = Map<number, number>

interface Embedded {
  vector: Vector
  norm: number
}

export interface Index {
  readonly tools: readonly ToolInfo[]
  readonly embedded: readonly Embedded[]
  readonly idf: ReadonlyMap<string, number>
  readonly planes: readonly (readonly Int8Array[])[]
  readonly buckets: readonly ReadonlyMap<number, readonly number[]>[]
  readonly config: SelectConfig
}

export interface Selection {
  mode: 'lsh' | 'exhaustive'
  offered: string[]
  omitted: string[]
  total: number
  droppedChars: number
  micros: number
  /** lsh only: overlap of its top-k with the exhaustive top-k, 0..1. */
  recall?: number
}

export function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 1)
}

function toolDocument(tool: ToolInfo): string[] {
  return tokenize([tool.name, tool.description, ...tool.parameterNames].join(' '))
}

function featureHash(token: string, dim: number): { slot: number; sign: 1 | -1 } {
  const digest = createHash('md5').update(token).digest()
  return { slot: digest.readUInt32LE(0) % dim, sign: ((digest[4] ?? 0) & 1) === 0 ? 1 : -1 }
}

function embed(tokens: readonly string[], idf: ReadonlyMap<string, number>, dim: number): Embedded {
  const counts = new Map<string, number>()
  for (const token of tokens) if (idf.has(token)) counts.set(token, (counts.get(token) ?? 0) + 1)
  const vector: Vector = new Map()
  for (const [token, count] of counts) {
    const { slot, sign } = featureHash(token, dim)
    vector.set(slot, (vector.get(slot) ?? 0) + sign * (1 + Math.log(count)) * idf.get(token)!)
  }
  let sum = 0
  for (const value of vector.values()) sum += value * value
  return { vector, norm: Math.sqrt(sum) }
}

function cosine(a: Embedded, b: Embedded): number {
  if (a.norm === 0 || b.norm === 0) return 0
  const [small, large] = a.vector.size <= b.vector.size ? [a.vector, b.vector] : [b.vector, a.vector]
  let dot = 0
  for (const [slot, value] of small) dot += value * (large.get(slot) ?? 0)
  return dot / (a.norm * b.norm)
}

/** Rademacher (+1/-1) hyperplanes: a valid random projection for cosine LSH, drawn from a seeded Mersenne Twister. */
function makePlanes(config: SelectConfig): Int8Array[][] {
  const rng = mersenne(config.seed)
  return Array.from({ length: config.tables }, () => Array.from({ length: config.bits }, () => {
    const plane = new Int8Array(config.dim)
    for (let slot = 0; slot < config.dim; slot++) plane[slot] = uniformInt(rng, 0, 1) === 0 ? -1 : 1
    return plane
  }))
}

function signature(embedded: Embedded, planes: readonly Int8Array[]): number {
  let bits = 0
  planes.forEach((plane, bit) => {
    let dot = 0
    for (const [slot, value] of embedded.vector) dot += value * (plane[slot] ?? 0)
    if (dot > 0) bits |= 1 << bit
  })
  return bits
}

export function validateConfig(config: SelectConfig): void {
  if (config.search !== 'lsh' && config.search !== 'exhaustive') throw new Error(`tool-select: search must be 'lsh' or 'exhaustive', got ${JSON.stringify(config.search)}`)
  for (const key of ['k', 'dim', 'bits', 'tables', 'seed'] as const) {
    if (!Number.isInteger(config[key]) || config[key] < (key === 'seed' ? 0 : 1)) throw new Error(`tool-select: ${key} must be a positive integer, got ${String(config[key])}`)
  }
  if (config.bits > 30) throw new Error(`tool-select: bits must be at most 30, got ${config.bits}`)
  if (!Array.isArray(config.alwaysInclude) || config.alwaysInclude.some(name => typeof name !== 'string')) throw new Error('tool-select: alwaysInclude must be a list of tool names')
}

export function buildIndex(tools: readonly ToolInfo[], config: SelectConfig): Index {
  validateConfig(config)
  const unknown = config.alwaysInclude.filter(name => !tools.some(tool => tool.name === name))
  if (unknown.length > 0) throw new Error(`tool-select: alwaysInclude names unknown tools ${unknown.join(', ')}; known: ${tools.map(tool => tool.name).join(', ')}`)
  const documents = tools.map(toolDocument)
  const df = new Map<string, number>()
  for (const document of documents) for (const token of new Set(document)) df.set(token, (df.get(token) ?? 0) + 1)
  const idf = new Map([...df].map(([token, count]) => [token, Math.log((tools.length + 1) / (count + 1)) + 1]))
  const embedded = documents.map(document => embed(document, idf, config.dim))
  const planes = makePlanes(config)
  const buckets = planes.map((tablePlanes) => {
    const table = new Map<number, number[]>()
    embedded.forEach((tool, index) => {
      const key = signature(tool, tablePlanes)
      table.set(key, [...table.get(key) ?? [], index])
    })
    return table
  })
  return { tools, embedded, idf, planes, buckets, config }
}

function rank(index: Index, query: Embedded, candidates: Iterable<number>): number[] {
  return [...candidates]
    .map(position => ({ position, score: cosine(query, index.embedded[position]!) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .map(entry => entry.position)
}

function exhaustiveTop(index: Index, query: Embedded, k: number, skip: ReadonlySet<string>): number[] {
  const all = index.tools.map((_, position) => position).filter(position => !skip.has(index.tools[position]!.name))
  return rank(index, query, all).slice(0, k)
}

function lshTop(index: Index, query: Embedded, k: number, skip: ReadonlySet<string>): number[] {
  const candidates = new Set<number>()
  index.planes.forEach((planes, table) => {
    for (const position of index.buckets[table]!.get(signature(query, planes)) ?? []) candidates.add(position)
  })
  return rank(index, query, [...candidates].filter(position => !skip.has(index.tools[position]!.name))).slice(0, k)
}

/** Top-k tools for a query by exhaustive cosine, with no always-include handling: used by find_tools. */
export function search(index: Index, texts: readonly string[], k: number): string[] {
  const query = embed(tokenize(texts.join(' ')), index.idf, index.config.dim)
  return exhaustiveTop(index, query, k, new Set()).map(position => index.tools[position]!.name)
}

/** Top-k tools for a query by LSH candidates ranked by cosine, with no always-include handling: for benchmarking against `search`. */
export function searchLsh(index: Index, texts: readonly string[], k: number): string[] {
  const query = embed(tokenize(texts.join(' ')), index.idf, index.config.dim)
  return lshTop(index, query, k, new Set()).map(position => index.tools[position]!.name)
}

export function select(index: Index, texts: readonly string[]): Selection {
  const { config } = index
  const start = performance.now()
  const query = embed(tokenize(texts.join(' ')), index.idf, config.dim)
  const always = new Set(config.alwaysInclude)
  const exhaustive = exhaustiveTop(index, query, config.k, always)
  const chosen = config.search === 'lsh' ? lshTop(index, query, config.k, always) : exhaustive
  const offered = new Set([...always, ...chosen.map(position => index.tools[position]!.name)])
  const micros = Math.round((performance.now() - start) * 1000)
  const omittedTools = index.tools.filter(tool => !offered.has(tool.name))
  const recall = config.search === 'lsh'
    ? exhaustive.length === 0 ? 1 : chosen.filter(position => exhaustive.includes(position)).length / exhaustive.length
    : undefined
  return {
    mode: config.search,
    offered: index.tools.filter(tool => offered.has(tool.name)).map(tool => tool.name),
    omitted: omittedTools.map(tool => tool.name),
    total: index.tools.length,
    droppedChars: omittedTools.reduce((sum, tool) => sum + tool.chars, 0),
    micros,
    ...recall === undefined ? {} : { recall },
  }
}

/** The tools the model may call now, and the find_tools description that names the rest. */
export class ToolSelection {
  readonly index: Index
  private offered: Set<string>

  constructor(index: Index, initial: Selection) {
    this.index = index
    this.offered = new Set(initial.offered)
  }

  get offeredNames(): readonly string[] {
    return this.index.tools.map(tool => tool.name).filter(name => this.offered.has(name))
  }

  get omittedNames(): readonly string[] {
    return this.index.tools.map(tool => tool.name).filter(name => !this.offered.has(name))
  }

  isOmitted(name: string): boolean {
    return this.index.tools.some(tool => tool.name === name) && !this.offered.has(name)
  }

  /** Re-enable tools by exact names and/or a query; unknown names fail. Returns the newly enabled names. */
  enable(input: { names?: readonly string[]; query?: string }): string[] {
    const known = new Set(this.index.tools.map(tool => tool.name))
    const unknown = (input.names ?? []).filter(name => !known.has(name))
    if (unknown.length > 0) throw new Error(`find_tools: unknown tool ${unknown.join(', ')}; omitted tools: ${this.omittedNames.join(', ') || '(none)'}`)
    const wanted = [...input.names ?? [], ...input.query === undefined ? [] : search(this.index, [input.query], this.index.config.k)]
    if (wanted.length === 0) throw new Error(`find_tools: pass names or a query; omitted tools: ${this.omittedNames.join(', ') || '(none)'}`)
    const added = [...new Set(wanted)].filter(name => !this.offered.has(name))
    for (const name of added) this.offered.add(name)
    return added
  }
}

export function findToolsDescription(omitted: readonly string[]): string {
  return omitted.length === 0
    ? 'Enable omitted tools. None are omitted now.'
    : `Some tools are not offered. Omitted: ${omitted.join(', ')}. Call find_tools with names and/or a query to enable them from your next step.`
}

/** Guidance sections that belong to a group of tools, keyed by the section name the tool plugin registers. */
export const SECTION_TOOLS: Readonly<Record<string, readonly string[]>> = {
  'tool:jobs': ['job_list', 'job_output', 'job_kill'],
  'tool:goal': ['create_goal', 'update_goal', 'get_goal'],
  'tool:web_fetch': ['web_fetch'],
  'tool:web_search': ['web_search'],
  'tool:grep': ['grep'],
  'tool:glob': ['glob'],
  'tool:read': ['read'],
  'tool:write': ['write'],
  'tool:edit': ['edit'],
  'tool:bash': ['bash'],
}

/** Sections to drop: those with registered tools of which none is offered. */
export function sectionsToDrop(registered: ReadonlySet<string>, offered: ReadonlySet<string>): string[] {
  return Object.entries(SECTION_TOOLS)
    .filter(([, tools]) => tools.some(tool => registered.has(tool)) && !tools.some(tool => offered.has(tool)))
    .map(([section]) => section)
}
