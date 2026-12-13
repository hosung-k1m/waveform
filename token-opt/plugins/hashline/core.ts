// Pure logic of the hashline plugin: tagging read output, parsing and verifying line references, applying range edits
// and rendering a stale-reference error. No dsh context here, so tests and the offline estimator can use it directly.
import { createHash } from 'node:crypto'

/** dsh's read truncates a line to this many characters (its `readMaxLineLength` default); the hash covers no more. */
export const HASHED_LINE_CAP = 2000
/** Lines of context shown on each side of a stale range. */
export const STALE_CONTEXT = 3

export type HashChars = 2 | 3

export interface LineRef { line: number; hash: string }
export interface Edit { start: LineRef; end: LineRef; newText: string }
export interface EditArgs { filePath: string; edits: Edit[] }

export interface FileLine { text: string; eol: string }

export interface Mismatch { ref: string; reason: string }
export type ApplyResult =
  | { kind: 'ok'; content: string; applied: number; oldStringChars: number; newStringChars: number; baselineRequestChars: number }
  | { kind: 'stale'; mismatches: Mismatch[]; fresh: string }

/** Short content hash of one line (text without its line terminator). */
export function hashLine(text: string, hashChars: HashChars): string {
  return createHash('sha1').update(text.slice(0, HASHED_LINE_CAP)).digest('hex').slice(0, hashChars)
}

export function tagLine(number: number, text: string, hashChars: HashChars): string {
  return `${number}#${hashLine(text, hashChars)}: ${text}`
}

const READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/
const READ_FOOTER = /(?:^|\n\n)\((?:Output capped|Showing lines|End of file)[^\n]*\)$/
const TRUNCATION_SUFFIX = /\.\.\. \(line truncated to (\d+) chars\)$/

/**
 * Rewrite a `read` result (`<content>` holding `N: text` lines and a footer) so each line is `N#hash: text`.
 * Throws when the text is not a read result: the caller decides which results are reads.
 */
export function tagReadOutput(output: string, hashChars: HashChars): { text: string; addedChars: number; lines: number } {
  const envelope = READ_ENVELOPE.exec(output)
  if (envelope === null) throw new Error('hashline: read output does not match the expected <content> envelope')
  const [, head, body, tail] = envelope as unknown as [string, string, string, string]
  const footer = READ_FOOTER.exec(body)
  if (footer === null) throw new Error('hashline: read output has no footer')
  const lineBlock = body.slice(0, footer.index)
  const footerText = body.slice(footer.index)
  const tagged: string[] = []
  let expected: number | undefined
  if (lineBlock.length > 0) {
    for (const raw of lineBlock.split('\n')) {
      const match = /^(\d+): ([\s\S]*)$/.exec(raw)
      if (match === null) throw new Error(`hashline: read line is not "N: text": ${JSON.stringify(raw.slice(0, 40))}`)
      const number = Number(match[1])
      if (expected !== undefined && number !== expected) throw new Error(`hashline: read line numbers are not consecutive at ${number}`)
      expected = number + 1
      const shown = match[2] as string
      // A truncated line is hashed on the characters read kept, which is what verification hashes (first HASHED_LINE_CAP).
      const cut = TRUNCATION_SUFFIX.exec(shown)?.index ?? shown.length
      tagged.push(`${number}#${hashLine(shown.slice(0, cut), hashChars)}: ${shown}`)
    }
  }
  const text = head + tagged.join('\n') + footerText + tail
  return { text, addedChars: text.length - output.length, lines: tagged.length }
}

/** Split file content into lines, each keeping its own terminator ('', '\n' or '\r\n'). */
export function splitLines(content: string): FileLine[] {
  const lines: FileLine[] = []
  for (const piece of content.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const eol = piece.endsWith('\r\n') ? '\r\n' : piece.endsWith('\n') ? '\n' : ''
    lines.push({ text: piece.slice(0, piece.length - eol.length), eol })
  }
  return lines
}

export function joinLines(lines: readonly FileLine[]): string {
  return lines.map(line => line.text + line.eol).join('')
}

const REF_HASH = /^[0-9a-f]{2,3}$/

function parseRef(value: unknown, where: string, hashChars: HashChars): LineRef {
  if (typeof value !== 'object' || value === null) throw new Error(`${where} must be {line, hash}`)
  const { line, hash } = value as { line?: unknown; hash?: unknown }
  if (typeof line !== 'number' || !Number.isInteger(line) || line < 1) throw new Error(`${where}.line must be a positive integer`)
  if (typeof hash !== 'string' || !REF_HASH.test(hash) || hash.length !== hashChars) {
    throw new Error(`${where}.hash must be the ${hashChars} hex characters after "#" in the read output`)
  }
  return { line, hash }
}

/** Validate raw tool arguments. Throws a message the model can act on. */
export function parseEditArgs(args: unknown, hashChars: HashChars): EditArgs {
  const { file_path: filePath, edits } = (args ?? {}) as { file_path?: unknown; edits?: unknown }
  if (typeof filePath !== 'string' || filePath.trim().length === 0) throw new Error('file_path must be a non-empty string')
  if (!Array.isArray(edits) || edits.length === 0) throw new Error('edits must be a non-empty array')
  return {
    filePath,
    edits: edits.map((raw: unknown, index) => {
      const { start, end, new_text: newText } = (raw ?? {}) as { start?: unknown; end?: unknown; new_text?: unknown }
      if (typeof newText !== 'string') throw new Error(`edits[${index}].new_text must be a string`)
      const edit = { start: parseRef(start, `edits[${index}].start`, hashChars), end: parseRef(end, `edits[${index}].end`, hashChars), newText }
      if (edit.end.line < edit.start.line) throw new Error(`edits[${index}]: end line ${edit.end.line} is before start line ${edit.start.line}`)
      return edit
    }),
  }
}

/** Tagged lines around [from, to] (1-based, inclusive), STALE_CONTEXT lines either side, clamped to the file. */
function renderAround(lines: readonly FileLine[], from: number, to: number, hashChars: HashChars): string {
  const first = Math.max(1, from - STALE_CONTEXT)
  const last = Math.min(lines.length, to + STALE_CONTEXT)
  const out: string[] = []
  for (let number = first; number <= last; number++) out.push(tagLine(number, (lines[number - 1] as FileLine).text, hashChars))
  return out.join('\n')
}

function newLines(newText: string, eol: string, lastEol: string): FileLine[] {
  if (newText.length === 0) return []
  const body = newText.endsWith('\n') ? newText.slice(0, newText.endsWith('\r\n') ? -2 : -1) : newText
  const texts = body.split(/\r?\n/)
  return texts.map((text, i) => ({ text, eol: i === texts.length - 1 ? lastEol : eol }))
}

/**
 * Verify every reference against `content`, then apply all edits bottom-up. Nothing is applied unless every reference
 * matches: a stale result carries the fresh tagged lines around each bad range.
 */
export function applyEdits(content: string, edits: readonly Edit[], filePath: string, hashChars: HashChars): ApplyResult {
  const lines = splitLines(content)
  const mismatches: Mismatch[] = []
  const freshBlocks: string[] = []
  for (const edit of edits) {
    const bad: Mismatch[] = []
    for (const ref of [edit.start, edit.end]) {
      const label = `${ref.line}#${ref.hash}`
      const actual = lines[ref.line - 1]
      if (actual === undefined) bad.push({ ref: label, reason: `line ${ref.line} does not exist (file has ${lines.length} lines)` })
      else if (hashLine(actual.text, hashChars) !== ref.hash) bad.push({ ref: label, reason: `line ${ref.line} now hashes to ${hashLine(actual.text, hashChars)}` })
    }
    if (bad.length > 0) {
      mismatches.push(...bad)
      const clampedFrom = Math.min(edit.start.line, Math.max(1, lines.length))
      const clampedTo = Math.min(edit.end.line, Math.max(1, lines.length))
      freshBlocks.push(renderAround(lines, clampedFrom, clampedTo, hashChars))
    }
  }
  if (mismatches.length > 0) return { kind: 'stale', mismatches, fresh: freshBlocks.join('\n...\n') }

  const ordered = [...edits].sort((a, b) => a.start.line - b.start.line)
  for (let i = 1; i < ordered.length; i++) {
    const previous = ordered[i - 1] as Edit
    const current = ordered[i] as Edit
    if (current.start.line <= previous.end.line) {
      throw new Error(`edits overlap: lines ${previous.start.line}-${previous.end.line} and ${current.start.line}-${current.end.line}`)
    }
  }

  const dominantEol = lines.find(line => line.eol !== '')?.eol ?? '\n'
  let oldStringChars = 0
  let newStringChars = 0
  let baselineRequestChars = 0
  const result = [...lines]
  for (const edit of [...ordered].reverse()) {
    const count = edit.end.line - edit.start.line + 1
    const replaced = result.slice(edit.start.line - 1, edit.end.line)
    const lastEol = (replaced.at(-1) as FileLine).eol
    const oldString = replaced.map(line => line.text).join('\n')
    oldStringChars += oldString.length
    newStringChars += edit.newText.length
    baselineRequestChars += JSON.stringify({ file_path: filePath, old_string: oldString, new_string: edit.newText }).length
    // The inserted lines end like the range did; a range that ended the file without a newline keeps ending that way.
    const inserted = newLines(edit.newText, replaced.find(line => line.eol !== '')?.eol ?? dominantEol, lastEol)
    result.splice(edit.start.line - 1, count, ...inserted)
    // Deleting a final unterminated line must not leave the new last line terminated.
    if (inserted.length === 0 && lastEol === '' && edit.start.line > 1) {
      const before = result[edit.start.line - 2] as FileLine
      result[edit.start.line - 2] = { text: before.text, eol: '' }
    }
  }
  return { kind: 'ok', content: joinLines(result), applied: edits.length, oldStringChars, newStringChars, baselineRequestChars }
}

/** The error message for a stale edit: what mismatched and the fresh tagged lines to retry with. */
export function renderStaleError(filePath: string, mismatches: readonly Mismatch[], fresh: string): string {
  return `hashline_edit rejected, nothing written to ${filePath}: ${mismatches.map(m => `${m.ref} (${m.reason})`).join('; ')}.\n`
    + `Current lines around the stale range, as N#hash: text:\n${fresh}\nRetry with these references.`
}
