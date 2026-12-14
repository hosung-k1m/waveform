// MinHash LSH over line shingles finds earlier results that may share text; every candidate is then verified by exact
// line comparison, so a false candidate costs time but never changes content.
import { MinHashFactory } from 'bloom-filters'
import type { MinHash } from 'bloom-filters'
import { createHash } from 'node:crypto'

export interface CallRef {
  callId: string
  toolName: string
}

export interface MinHashOptions {
  /** Signature length; must equal bands * rows. */
  numHashes: number
  rows: number
  /** Shortest run of identical consecutive lines worth replacing; also the shingle size. */
  minRunLines: number
  /** The rewrite is applied only when it saves at least this many chars. */
  minSavedChars: number
}

export interface MinHashCheck {
  /** The rewritten text, when the rewrite was applied. */
  text?: string
  candidates: number
  /** Candidates sharing at least one verified run. */
  verified: number
  falseCandidates: number
  runsReplaced: number
  savedChars: number
}

interface Stored {
  ref: CallRef
  lines: string[]
  signature: MinHash
}

interface Run {
  start: number
  length: number
  source: Stored
  sourceStart: number
}

// Shingle hashes are folded to 24 bits so the factory's linear hash functions stay exact in doubles.
const MAX_VALUE = 2 ** 24

function shingleHashes(lines: string[], size: number): number[] {
  const hashes = new Set<number>()
  for (let i = 0; i + size <= lines.length; i++) {
    const digest = createHash('sha1').update(lines.slice(i, i + size).join('\n')).digest()
    hashes.add(digest.readUInt32BE(0) % MAX_VALUE)
  }
  return [...hashes]
}

export function runReference(start: number, length: number, sourceStart: number, ref: CallRef): string {
  return `[lines ${start + 1}-${start + length}: identical to lines ${sourceStart + 1}-${sourceStart + length} of the result of tool call ${ref.callId}]`
}

/** One session's earlier results and their LSH buckets. */
export class MinHashIndex {
  private readonly options: MinHashOptions
  private readonly factory: MinHashFactory
  private readonly bands: number
  private readonly buckets = new Map<string, Stored[]>()

  constructor(options: MinHashOptions) {
    this.options = options
    if (options.numHashes % options.rows !== 0) throw new Error(`numHashes ${options.numHashes} is not a multiple of rows ${options.rows}`)
    this.bands = options.numHashes / options.rows
    this.factory = new MinHashFactory(options.numHashes, MAX_VALUE)
  }

  /**
   * Rewrite `text`, the result of `ref`, against earlier results; then remember what the model will see (the rewritten
   * text, so line numbers in later references match its view).
   */
  check(text: string, ref: CallRef): MinHashCheck {
    const lines = text.split('\n')
    const hashes = shingleHashes(lines, this.options.minRunLines)
    if (hashes.length === 0) return { candidates: 0, verified: 0, falseCandidates: 0, runsReplaced: 0, savedChars: 0 }
    const signature = this.factory.create()
    signature.bulkLoad(hashes)

    const found = new Map<Stored, number>()
    for (const key of this.bandKeys(signature)) {
      for (const stored of this.buckets.get(key) ?? []) {
        if (!found.has(stored)) found.set(stored, signature.compareWith(stored.signature))
      }
    }
    const candidates = [...found.entries()].sort((a, b) => b[1] - a[1]).map(([stored]) => stored)

    const covered = new Array<boolean>(lines.length).fill(false)
    const runs: Run[] = []
    let verified = 0
    for (const source of candidates) {
      const sourceRuns = this.verify(lines, source, covered)
      if (sourceRuns.length === 0) continue
      verified++
      for (const run of sourceRuns) {
        covered.fill(true, run.start, run.start + run.length)
        runs.push(run)
      }
    }

    runs.sort((a, b) => a.start - b.start)
    const savedChars = runs.reduce((sum, run) => sum + this.saving(lines, run), 0)
    const apply = runs.length > 0 && savedChars >= this.options.minSavedChars
    const result: MinHashCheck = {
      candidates: candidates.length, verified, falseCandidates: candidates.length - verified,
      runsReplaced: apply ? runs.length : 0, savedChars: apply ? savedChars : 0,
    }
    let seen = lines
    if (apply) {
      seen = []
      let i = 0
      for (const run of runs) {
        seen.push(...lines.slice(i, run.start), runReference(run.start, run.length, run.sourceStart, run.source.ref))
        i = run.start + run.length
      }
      seen.push(...lines.slice(i))
      result.text = seen.join('\n')
      seen = result.text.split('\n')
    }
    // Index the text the model sees, signed over its own shingles.
    const seenSignature = apply ? this.sign(seen) : signature
    if (seenSignature !== undefined) this.store({ ref, lines: seen, signature: seenSignature })
    return result
  }

  private sign(lines: string[]): MinHash | undefined {
    const hashes = shingleHashes(lines, this.options.minRunLines)
    if (hashes.length === 0) return undefined
    const signature = this.factory.create()
    signature.bulkLoad(hashes)
    return signature
  }

  private bandKeys(signature: MinHash): string[] {
    const { rows } = this.options
    const keys: string[] = []
    for (let band = 0; band < this.bands; band++) {
      keys.push(`${band}:${signature._signature.slice(band * rows, (band + 1) * rows).join(',')}`)
    }
    return keys
  }

  private store(stored: Stored): void {
    for (const key of this.bandKeys(stored.signature)) {
      const bucket = this.buckets.get(key)
      if (bucket === undefined) this.buckets.set(key, [stored])
      else bucket.push(stored)
    }
  }

  private saving(lines: string[], run: Run): number {
    const replaced = lines.slice(run.start, run.start + run.length).join('\n').length
    return replaced - runReference(run.start, run.length, run.sourceStart, run.source.ref).length
  }

  /** Greedy leftmost, longest runs of identical consecutive lines between `lines` and `source`, over uncovered lines. */
  private verify(lines: string[], source: Stored, covered: boolean[]): Run[] {
    const positions = new Map<string, number[]>()
    source.lines.forEach((line, index) => {
      const list = positions.get(line)
      if (list === undefined) positions.set(line, [index])
      else list.push(index)
    })
    const runs: Run[] = []
    let i = 0
    while (i < lines.length) {
      let best: Run | undefined
      if (!covered[i]) {
        for (const j of positions.get(lines[i] as string) ?? []) {
          let length = 0
          while (i + length < lines.length && j + length < source.lines.length && !covered[i + length] && lines[i + length] === source.lines[j + length]) length++
          if (length >= this.options.minRunLines && (best === undefined || length > best.length)) best = { start: i, length, source, sourceStart: j }
        }
      }
      if (best !== undefined && this.saving(lines, best) > 0) {
        runs.push(best)
        i += best.length
      } else i++
    }
    return runs
  }
}
