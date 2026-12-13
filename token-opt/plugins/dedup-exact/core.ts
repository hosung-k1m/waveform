// Exact-duplicate detection for tool results: a SHA-256 of the text looked up in an index. `bloom` screens with a Bloom
// filter first and consults the exact Map only on "maybe present"; `map` consults the Map directly.
import { BloomFilter } from 'bloom-filters'
import { createHash } from 'node:crypto'

export type IndexKind = 'bloom' | 'map'
export type Decision = 'new' | 'duplicate' | 'bloom-false-positive'

/** The earlier tool call a duplicate points back to. */
export interface CallRef {
  callId: string
  toolName: string
}

export interface ExactCheck {
  decision: Decision
  /** The earlier call, for a duplicate. */
  ref?: CallRef
}

export interface ExactIndexOptions {
  index: IndexKind
  /** Items the Bloom filter is sized for; more items only raise its false-positive rate. */
  bloomCapacity: number
  bloomErrorRate: number
}

export function referenceText(ref: CallRef): string {
  return `[Identical to the result of tool call ${ref.callId} (${ref.toolName}) above.]`
}

/** One session's index of seen result texts. */
export class ExactIndex {
  private readonly seen = new Map<string, CallRef>()
  private readonly bloom: BloomFilter | undefined

  constructor(options: ExactIndexOptions) {
    this.bloom = options.index === 'bloom' ? BloomFilter.create(options.bloomCapacity, options.bloomErrorRate) : undefined
  }

  /** Look the text up and, when it is new, remember it as the result of `ref`. */
  check(text: string, ref: CallRef): ExactCheck {
    const hash = createHash('sha256').update(text).digest('hex')
    let decision: Decision = 'new'
    let found: CallRef | undefined
    if (this.bloom === undefined || this.bloom.has(hash)) {
      found = this.seen.get(hash)
      if (found !== undefined) decision = 'duplicate'
      else if (this.bloom !== undefined) decision = 'bloom-false-positive'
    }
    if (found !== undefined) return { decision, ref: found }
    this.seen.set(hash, ref)
    this.bloom?.add(hash)
    return { decision }
  }
}
