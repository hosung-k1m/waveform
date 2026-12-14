// minhash-collapse's logic as pure functions, free of dsh's context. A tool result is cut into chunks of consecutive
// lines; each chunk is MinHashed over its word 3-shingles and looked up in an LSH index of the chunks the model has
// already been sent. A chunk whose estimated Jaccard similarity to an earlier one reaches the threshold, without being
// an exact repeat (line-dedup's job), is replaced by a marker. The MinHash is bloom-filters' MinHashFactory, as in
// dedup-minhash.
import { MinHashFactory } from 'bloom-filters'
import type { MinHash } from 'bloom-filters'
import { createHash } from 'node:crypto'

export interface Config {
  readonly statsFile: string
  /** Lines per chunk. */
  readonly chunkLines: number
  /** Estimated Jaccard similarity from which a chunk counts as a near duplicate. */
  readonly threshold: number
  /** MinHash signature length; must equal bands * rows. */
  readonly numHashes: number
  /** Signature entries per LSH band. */
  readonly rows: number
}

const KEYS = ['statsFile', 'chunkLines', 'threshold', 'numHashes', 'rows']

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => !KEYS.includes(key))
  if (unknown.length > 0) throw new Error(`minhash-collapse: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile, chunkLines = 4, threshold = 0.9, numHashes = 64, rows = 4 } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) throw new Error(`minhash-collapse: statsFile must be an absolute path (got ${JSON.stringify(statsFile)})`)
  for (const [key, value] of Object.entries({ chunkLines, numHashes, rows })) {
    if (!Number.isInteger(value) || (value as number) < 1) throw new Error(`minhash-collapse: ${key} must be a positive integer (got ${JSON.stringify(value)})`)
  }
  if (typeof threshold !== 'number' || !(threshold > 0 && threshold <= 1)) throw new Error(`minhash-collapse: threshold must be in (0, 1] (got ${JSON.stringify(threshold)})`)
  if ((numHashes as number) % (rows as number) !== 0) throw new Error(`minhash-collapse: numHashes ${String(numHashes)} must be a multiple of rows ${String(rows)}`)
  return { statsFile, chunkLines: chunkLines as number, threshold, numHashes: numHashes as number, rows: rows as number }
}

const LINE_NUMBER_PREFIX = /^\d+: /
/** The `read` result envelope: head up to `<content>`, the body, and `</content>`. */
const READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/
/** The markers line-dedup and this plugin write; a chunk holding one is never collapsed or remembered. */
const MARKER = /^\[(?:lines \d+-\d+|\d+ lines) (?:already shown earlier|nearly identical to earlier)/

// Shingle hashes are folded to 24 bits so the factory's linear hash functions stay exact in doubles.
const MAX_VALUE = 2 ** 24

export interface CollapseResult {
  text: string
  /** Characters of `text`. */
  newChars: number
  /** Full chunks examined. */
  chunks: number
  collapsedChunks: number
}

interface Stored {
  signature: MinHash
}

/** One session's chunks already sent, with their LSH buckets. */
export class MinHashCollapse {
  private readonly factory: MinHashFactory
  private readonly bands: number
  private readonly buckets = new Map<string, Stored[]>()
  private readonly exact = new Set<string>()

  constructor(private readonly config: Config) {
    this.bands = config.numHashes / config.rows
    this.factory = new MinHashFactory(config.numHashes, MAX_VALUE)
  }

  /** Collapse the near-duplicate chunks of a new tool result, remembering the chunks it keeps. */
  collapse(text: string): CollapseResult {
    // A `read` result is chunked on its file lines only; its path header and footer stay as they are.
    const envelope = READ_ENVELOPE.exec(text)
    const [head, body, tail] = envelope === null ? ['', text, ''] : envelope.slice(1) as [string, string, string]
    const bodyLines = body.split('\n')
    let count = bodyLines.length
    if (envelope !== null) {
      count = 0
      while (count < bodyLines.length && LINE_NUMBER_PREFIX.test(bodyLines[count] as string)) count++
    }
    const lines = bodyLines.slice(0, count)
    const rest = bodyLines.slice(count)
    const { chunkLines } = this.config

    const out: string[] = []
    let chunks = 0
    let collapsedChunks = 0
    let pending = 0
    const flush = (): void => {
      if (pending > 0) out.push(`[${pending} lines nearly identical to earlier output; differences omitted]`)
      pending = 0
    }
    for (let start = 0; start + chunkLines <= lines.length; start += chunkLines) {
      const chunk = lines.slice(start, start + chunkLines)
      chunks++
      if (this.isNearDuplicate(chunk)) {
        const marker = `[${pending + chunkLines} lines nearly identical to earlier output; differences omitted]`
        // A marker no shorter than the chunks it stands for would not shrink the result.
        if (marker.length < lines.slice(start - pending, start + chunkLines).join('\n').length) {
          pending += chunkLines
          collapsedChunks++
          continue
        }
      }
      flush()
      out.push(...chunk)
    }
    flush()
    out.push(...lines.slice(chunks * chunkLines), ...rest)
    const result = collapsedChunks === 0 ? text : head + out.join('\n') + tail
    return { text: result, newChars: result.length, chunks, collapsedChunks }
  }

  /** Whether `chunk` is a near duplicate of an earlier chunk; otherwise it is remembered. */
  private isNearDuplicate(chunk: readonly string[]): boolean {
    if (chunk.some(line => MARKER.test(line))) return false
    const words = chunk.map(line => line.replace(LINE_NUMBER_PREFIX, '')).join(' ').split(/\s+/).filter(word => word !== '')
    const key = words.join(' ')
    if (this.exact.has(key)) return false
    const hashes = new Set<number>()
    for (let i = 0; i + 3 <= words.length; i++) {
      hashes.add(createHash('sha1').update(words.slice(i, i + 3).join(' ')).digest().readUInt32BE(0) % MAX_VALUE)
    }
    if (hashes.size === 0) return false
    const signature = this.factory.create()
    signature.bulkLoad([...hashes])
    const keys = this.bandKeys(signature)
    for (const bandKey of keys) {
      for (const stored of this.buckets.get(bandKey) ?? []) {
        if (signature.compareWith(stored.signature) >= this.config.threshold) return true
      }
    }
    const stored = { signature }
    for (const bandKey of keys) {
      const bucket = this.buckets.get(bandKey)
      if (bucket === undefined) this.buckets.set(bandKey, [stored])
      else bucket.push(stored)
    }
    this.exact.add(key)
    return false
  }

  private bandKeys(signature: MinHash): string[] {
    const { rows } = this.config
    return Array.from({ length: this.bands }, (_, band) => `${band}:${signature._signature.slice(band * rows, (band + 1) * rows).join(',')}`)
  }
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'minhash-collapse', ...fields })}\n`
}
