// output-cap's logic as pure functions, free of dsh's context. A long bash result keeps its first and last lines plus a
// uniform sample of the middle, drawn without replacement with a PRNG seeded from a hash of the text, so the same output
// always yields the same sample.
import { createHash } from 'node:crypto'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { mersenne } from 'pure-rand/generator/mersenne'

export interface Config {
  readonly statsFile: string
  /** A result of at most this many characters is never capped. */
  readonly maxChars: number
  readonly headLines: number
  readonly tailLines: number
  /** Lines sampled from the middle. */
  readonly sampleLines: number
}

const KEYS = ['statsFile', 'maxChars', 'headLines', 'tailLines', 'sampleLines']

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => !KEYS.includes(key))
  if (unknown.length > 0) throw new Error(`output-cap: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile, maxChars = 8000, headLines = 40, tailLines = 20, sampleLines = 20 } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) throw new Error(`output-cap: statsFile must be an absolute path (got ${JSON.stringify(statsFile)})`)
  for (const [key, value] of Object.entries({ maxChars, headLines, tailLines, sampleLines })) {
    if (!Number.isInteger(value) || (value as number) < 1) throw new Error(`output-cap: ${key} must be a positive integer (got ${JSON.stringify(value)})`)
  }
  return { statsFile, maxChars: maxChars as number, headLines: headLines as number, tailLines: tailLines as number, sampleLines: sampleLines as number }
}

/** The line bash appends when the full output went to a spill file: `[output truncated; full output: <path>]`. */
const SPILL_NOTE = /^\[(?:output truncated|some output was dropped from memory); full output: (.*)\]$/

export interface CapResult {
  /** The capped text, without any note about a file holding the full output. */
  text: string
  lines: number
  keptLines: number
  /** Whether bash's own spill note (naming an existing file) survives in `text`, so the full output is on disk already. */
  hasFullOutput: boolean
}

/** The `size` smallest-keyed indices of `indices`, in ascending index order; keys come from a PRNG seeded with `seed`. */
function sample(indices: readonly number[], size: number, seed: number): number[] {
  const rng = mersenne(seed)
  const keyed = indices.map(index => ({ index, key: uniformInt(rng, 0, 2 ** 30) }))
  keyed.sort((a, b) => a.key - b.key || a.index - b.index)
  return keyed.slice(0, size).map(entry => entry.index).sort((a, b) => a - b)
}

/**
 * Cap `text` to its first `headLines`, last `tailLines` and `sampleLines` sampled from between, in original order. A
 * sampled line is prefixed with its line number in `text`; each gap gets a `[... N lines omitted ...]` marker. bash's
 * spill note is always kept verbatim. Returns undefined when `text` fits in `maxChars` or nothing would be omitted.
 */
export function capOutput(text: string, config: Config): CapResult | undefined {
  if (text.length <= config.maxChars) return undefined
  const lines = text.split('\n')
  const notes = lines.flatMap((line, index) => SPILL_NOTE.test(line) ? [index] : [])
  const head = Math.min(config.headLines, lines.length)
  const tailStart = Math.max(head, lines.length - config.tailLines)
  const edge = new Set([...Array.from({ length: head }, (_, i) => i), ...Array.from({ length: lines.length - tailStart }, (_, i) => tailStart + i), ...notes])
  const middle = lines.flatMap((_, index) => edge.has(index) ? [] : [index])
  if (middle.length <= config.sampleLines) return undefined

  const seed = createHash('sha256').update(text).digest().readInt32BE(0)
  const sampled = new Set(sample(middle, config.sampleLines, seed))
  const kept = lines.flatMap((_, index) => edge.has(index) || sampled.has(index) ? [index] : [])
  const out: string[] = []
  let previous = -1
  for (const index of kept) {
    if (index > previous + 1) out.push(`[... ${index - previous - 1} lines omitted ...]`)
    out.push(sampled.has(index) ? `${index + 1}: ${lines[index]}` : lines[index] as string)
    previous = index
  }
  const hasFullOutput = notes.some(index => (SPILL_NOTE.exec(lines[index] as string) as RegExpExecArray)[1] !== '(unavailable)')
  return { text: out.join('\n'), lines: lines.length, keptLines: kept.length, hasFullOutput }
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'output-cap', ...fields })}\n`
}
