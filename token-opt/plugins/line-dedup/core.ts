// line-dedup's logic as pure functions, free of dsh's context. A Bloom filter holds the normalized lines the model has
// already been sent; a new tool result has each maximal run of already-sent lines replaced by one marker line. A line
// too short to be checked (a brace, a blank line) that sits between two already-sent lines stays inside the run.
import { BloomFilter } from 'bloom-filters'
import { absolutePath, bool, fraction, positiveInt, readConfig } from '../../shared/config.ts'
import { LINE_NUMBER_PREFIX, splitRead } from '../../shared/read-format.ts'

export interface Config {
  readonly statsFile: string
  /** Distinct lines the filter is sized for; remembering more throws. */
  readonly capacity: number
  /** The Bloom filter's false-positive rate at `capacity` lines. */
  readonly errorRate: number
  /** Keep an exact shadow set of the lines, solely to count the filter's false positives in the stats. */
  readonly countFalsePositives: boolean
  /** Lines with fewer normalized characters are neither checked nor remembered. */
  readonly minLineChars: number
  /** A run of seen lines collapses only when its normalized characters total at least this many. */
  readonly minRunChars: number
}

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  return readConfig<Config>('line-dedup', config, {
    statsFile: absolutePath(),
    capacity: positiveInt(20000),
    errorRate: fraction({}, 1e-6),
    countFalsePositives: bool(true),
    minLineChars: positiveInt(16),
    minRunChars: positiveInt(32),
  })
}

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
  /** Bloom positives for lines never added (collapsed all the same: the filter decides); undefined unless countFalsePositives. */
  falsePositives: number | undefined
}

/** One session's filter of lines already sent to the model. */
export class LineDedup {
  private readonly config: Config
  private readonly bloom: BloomFilter
  // Shadow of the Bloom filter, used only to tell its false positives from real repeats.
  private readonly exact: Set<string> | undefined
  private remembered = 0

  constructor(config: Config) {
    this.config = config
    this.bloom = BloomFilter.create(config.capacity, config.errorRate)
    this.exact = config.countFalsePositives ? new Set() : undefined
  }

  /** Remember the lines of text the model has been sent. Idempotent. */
  seed(text: string): void {
    for (const line of text.split('\n')) {
      const normalized = normalizeLine(line)
      if (normalized.length >= this.config.minLineChars) this.remember(normalized)
    }
  }

  /** Add a line to the filter; throws when that would be more distinct lines than the filter is sized for. */
  private remember(normalized: string): void {
    if (!this.bloom.has(normalized)) {
      if (++this.remembered > this.config.capacity) {
        throw new Error(`line-dedup: more than ${this.config.capacity} distinct lines to remember; raise capacity (the filter holds that many at error rate ${this.config.errorRate})`)
      }
      this.bloom.add(normalized)
    }
    this.exact?.add(normalized)
  }

  /** Collapse the runs of already-sent lines in a new tool result, remembering its lines. */
  collapse(text: string): CollapseResult {
    // A `read` result is checked on its numbered file lines only; its path header and footer stay as they are.
    const { head, lines: region, rest, tail, isRead } = splitRead(text)
    const numbers = isRead ? region.map(line => Number.parseInt(line, 10)) : undefined

    let bloomPositives = 0
    let falsePositives = 0
    const short = region.map(line => normalizeLine(line).length < this.config.minLineChars)
    const seen = region.map((line, i) => {
      if (short[i]) return false
      const normalized = normalizeLine(line)
      const present = this.bloom.has(normalized)
      if (present) {
        bloomPositives++
        if (this.exact !== undefined && !this.exact.has(normalized)) falsePositives++
      }
      this.remember(normalized)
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
    return { text: result, newChars: result.length, collapsedLines, bloomPositives, falsePositives: this.exact === undefined ? undefined : falsePositives }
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
