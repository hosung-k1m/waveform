// minhash-collapse's logic as pure functions, free of dsh's context. A tool result is cut into chunks of consecutive
// lines; each chunk is MinHashed over its word 3-shingles and looked up in an LSH index of the chunks the model has
// already been sent. The LSH only finds candidates: a chunk is replaced by a marker when the exact Jaccard similarity of
// its shingle set to a candidate's reaches the threshold, without being an exact repeat (line-dedup's job). The MinHash
// is bloom-filters' MinHash class with hash functions drawn from a seeded PRNG, so the same input collapses the same way
// in every run (bloom-filters' MinHashFactory draws them from Math.random).
import { MinHash } from 'bloom-filters'
import { createHash } from 'node:crypto'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { mersenne } from 'pure-rand/generator/mersenne'
import { absolutePath, fraction, nonNegativeInt, positiveInt, readConfig } from '../../shared/config.ts'
import { LINE_NUMBER_PREFIX, splitRead } from '../../shared/read-format.ts'

export interface Config {
  readonly statsFile: string
  /** Lines per chunk. */
  readonly chunkLines: number
  /** Exact Jaccard similarity of two chunks' shingle sets from which a chunk counts as a near duplicate. */
  readonly threshold: number
  /** MinHash signature length; must equal bands * rows. */
  readonly numHashes: number
  /** Signature entries per LSH band. */
  readonly rows: number
  /** Seed of the PRNG that draws the hash functions. */
  readonly seed: number
}

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const parsed = readConfig<Config>('minhash-collapse', config, {
    statsFile: absolutePath(),
    chunkLines: positiveInt(4),
    threshold: fraction({ closed: true }, 0.9),
    numHashes: positiveInt(64),
    rows: positiveInt(4),
    seed: nonNegativeInt(1),
  })
  if (parsed.numHashes % parsed.rows !== 0) throw new Error(`minhash-collapse: numHashes ${parsed.numHashes} must be a multiple of rows ${parsed.rows}`)
  return parsed
}

/** The markers line-dedup and this plugin write; a chunk holding one is never collapsed or remembered. */
const MARKER = /^\[(?:lines \d+-\d+|\d+ lines) (?:already shown earlier|nearly identical to earlier)/

// Shingle hashes are folded to 24 bits so the linear hash functions stay exact in doubles.
const MAX_VALUE = 2 ** 24
// The modulus of the hash functions: the first prime above MAX_VALUE, as MinHashFactory computes it.
const PRIME = 16777259

/** `count` linear hash functions (a * x + b) mod PRIME, drawn from a PRNG seeded with `seed`. */
function hashFunctions(count: number, seed: number): ConstructorParameters<typeof MinHash>[1] {
  const rng = mersenne(seed)
  return Array.from({ length: count }, () => ({ a: uniformInt(rng, 1, MAX_VALUE), b: uniformInt(rng, 0, MAX_VALUE), c: PRIME }))
}

/** Exact Jaccard similarity of two sets. */
function jaccard(a: ReadonlySet<number>, b: ReadonlySet<number>): number {
  let shared = 0
  for (const value of a) if (b.has(value)) shared++
  return shared / (a.size + b.size - shared)
}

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
  shingles: ReadonlySet<number>
}

/** One session's chunks already sent, with their LSH buckets. */
export class MinHashCollapse {
  private readonly config: Config
  private readonly functions: ConstructorParameters<typeof MinHash>[1]
  private readonly bands: number
  private readonly buckets = new Map<string, Stored[]>()
  private readonly exact = new Set<string>()

  constructor(config: Config) {
    this.config = config
    this.bands = config.numHashes / config.rows
    this.functions = hashFunctions(config.numHashes, config.seed)
  }

  /** Collapse the near-duplicate chunks of a new tool result, remembering the chunks it keeps. */
  collapse(text: string): CollapseResult {
    // A `read` result is chunked on its file lines only; its path header and footer stay as they are.
    const { head, lines, rest, tail } = splitRead(text)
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
    const signature = new MinHash(this.config.numHashes, this.functions)
    signature.bulkLoad([...hashes])
    const keys = this.bandKeys(signature)
    const checked = new Set<Stored>()
    for (const bandKey of keys) {
      for (const stored of this.buckets.get(bandKey) ?? []) {
        if (checked.has(stored)) continue
        checked.add(stored)
        if (jaccard(hashes, stored.shingles) >= this.config.threshold) return true
      }
    }
    const stored = { signature, shingles: hashes }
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
    // bloom-filters has no accessor for a signature; `_signature` is a public (underscore-named) field of its typings.
    return Array.from({ length: this.bands }, (_, band) => `${band}:${signature._signature.slice(band * rows, (band + 1) * rows).join(',')}`)
  }
}
