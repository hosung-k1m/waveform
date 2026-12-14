// line-dedup's logic as pure functions, free of dsh's context. A Bloom filter holds the normalized lines the model has
// already been sent; a new tool result has each maximal run of already-sent lines replaced by one marker line. A line
// too short to be checked (a brace, a blank line) that sits between two already-sent lines stays inside the run.
import { BloomFilter } from 'bloom-filters'

export interface Config {
  readonly statsFile: string
  readonly bloomBits: number
  readonly hashes: number
  /** Lines with fewer normalized characters are neither checked nor remembered. */
  readonly minLineChars: number
  /** A run of seen lines collapses only when its normalized characters total at least this many. */
  readonly minRunChars: number
}

const KEYS = ['statsFile', 'bloomBits', 'hashes', 'minLineChars', 'minRunChars']

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => !KEYS.includes(key))
  if (unknown.length > 0) throw new Error(`line-dedup: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile, bloomBits = 65536, hashes = 7, minLineChars = 16, minRunChars = 32 } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) throw new Error(`line-dedup: statsFile must be an absolute path (got ${JSON.stringify(statsFile)})`)
  for (const [key, value] of Object.entries({ bloomBits, hashes, minLineChars, minRunChars })) {
    if (!Number.isInteger(value) || (value as number) < 1) throw new Error(`line-dedup: ${key} must be a positive integer (got ${JSON.stringify(value)})`)
  }
  return { statsFile, bloomBits: bloomBits as number, hashes: hashes as number, minLineChars: minLineChars as number, minRunChars: minRunChars as number }
}

const LINE_NUMBER_PREFIX = /^\d+: /

/** A line as compared: without a `read` tool line-number prefix (`N: `) and without surrounding whitespace. */
export function normalizeLine(line: string): string {
  return line.replace(LINE_NUMBER_PREFIX, '').trim()
}

export interface CollapseResult {
  text: string
  /** Characters of `text`. */
  newChars: number
  /** Lines replaced by markers. */
  collapsedLines: number
  /** Lines the Bloom filter reported present. */
  bloomPositives: number
  /** Bloom positives for lines the shadow exact set had not seen. */
  falsePositives: number
}

/** The `read` result envelope: head up to `<content>`, the body, and `</content>`. */
const READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/

/** One session's filter of lines already sent to the model. */
export class LineDedup {
  private readonly bloom: BloomFilter
  // Shadow of the Bloom filter, used only to tell its false positives from real repeats.
  private readonly exact = new Set<string>()

  constructor(private readonly config: Config) {
    this.bloom = new BloomFilter(config.bloomBits, config.hashes)
  }

  /** Remember the lines of text the model has been sent. Idempotent. */
  seed(text: string): void {
    for (const line of text.split('\n')) {
      const normalized = normalizeLine(line)
      if (normalized.length < this.config.minLineChars) continue
      this.bloom.add(normalized)
      this.exact.add(normalized)
    }
  }

  /** Collapse the runs of already-sent lines in a new tool result, remembering its lines. */
  collapse(text: string): CollapseResult {
    // A `read` result is checked on its numbered file lines only; its path header and footer stay as they are.
    const envelope = READ_ENVELOPE.exec(text)
    const [head, body, tail] = envelope === null ? ['', text, ''] : envelope.slice(1) as [string, string, string]
    const bodyLines = body.split('\n')
    let count = 0
    if (envelope !== null) while (count < bodyLines.length && LINE_NUMBER_PREFIX.test(bodyLines[count] as string)) count++
    const region = envelope === null ? bodyLines : bodyLines.slice(0, count)
    const rest = envelope === null ? [] : bodyLines.slice(count)
    const numbers = envelope === null ? undefined : region.map(line => Number.parseInt(line, 10))

    let bloomPositives = 0
    let falsePositives = 0
    const short = region.map(line => normalizeLine(line).length < this.config.minLineChars)
    const seen = region.map((line, i) => {
      if (short[i]) return false
      const normalized = normalizeLine(line)
      const present = this.bloom.has(normalized)
      if (present) {
        bloomPositives++
        if (!this.exact.has(normalized)) falsePositives++
      }
      this.bloom.add(normalized)
      this.exact.add(normalized)
      return present
    })

    const out: string[] = []
    let collapsedLines = 0
    for (let i = 0; i < region.length;) {
      if (!seen[i]) { out.push(region[i] as string); i++; continue }
      let end = i
      while (end < region.length) {
        // Short lines join the run only when an already-sent line follows them; at the run's edge they stay outside.
        let next = end
        while (next < region.length && short[next]) next++
        if (next < region.length && seen[next]) end = next + 1
        else break
      }
      const run = region.slice(i, end)
      const normalizedChars = run.reduce((sum, line) => sum + normalizeLine(line).length, 0)
      const first = numbers?.[i]
      const last = numbers?.[end - 1]
      const marker = first !== undefined && last !== undefined
        ? `[lines ${first}-${last} already shown earlier in this conversation]`
        : `[${run.length} lines already shown earlier in this conversation]`
      // A run no longer than its marker would not shrink, so it stays.
      if (normalizedChars >= this.config.minRunChars && marker.length < run.join('\n').length) {
        out.push(marker)
        collapsedLines += run.length
      } else out.push(...run)
      i = end
    }
    const result = collapsedLines === 0 ? text : head + [...out, ...rest].join('\n') + tail
    return { text: result, newChars: result.length, collapsedLines, bloomPositives, falsePositives }
  }
}

/** Every string a message block contributes: text blocks, and the string leaves of a tool call's JSON arguments. */
export function blockTexts(block: { type: string; text?: string; arguments?: string }): string[] {
  if (block.type === 'text' && typeof block.text === 'string') return [block.text]
  if (block.type !== 'tool-call' || typeof block.arguments !== 'string') return []
  try {
    return stringLeaves(JSON.parse(block.arguments))
  } catch {
    return [block.arguments]
  }
}

function stringLeaves(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(stringLeaves)
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(stringLeaves)
  return []
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'line-dedup', ...fields })}\n`
}
