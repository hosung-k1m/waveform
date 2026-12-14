// The shape of dsh's `read` tool output, which several plugins parse or imitate:
//   <path>P</path> / <type>file</type> / <content> / N: line ... / footer / </content>

/** A line of a `read` result's file lines: `N: text`. */
export const LINE_NUMBER_PREFIX = /^\d+: /

/** The `read` result envelope: head up to `<content>`, the body, and `</content>`. */
export const READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/

/** dsh's `read` tool caps a line at this many characters (READ_MAX_LINE_LENGTH). */
const MAX_LINE_LENGTH = 2000

export interface ReadParts {
  /** Everything before the file lines; empty for a result that is not a `read` envelope. */
  readonly head: string
  /** The `N: text` file lines of a `read` result, or every line of any other text. */
  readonly lines: string[]
  /** What follows the file lines in the body (blank line and footer); empty for any other text. */
  readonly rest: string[]
  /** Everything after the body; empty for a result that is not a `read` envelope. */
  readonly tail: string
  /** Whether the text is a `read` envelope, so `lines` are numbered. */
  readonly isRead: boolean
}

/** Split a tool result into the lines a plugin may rewrite and the envelope around them, which it must keep. */
export function splitRead(text: string): ReadParts {
  const envelope = READ_ENVELOPE.exec(text)
  if (envelope === null) return { head: '', lines: text.split('\n'), rest: [], tail: '', isRead: false }
  const [, head, body, tail] = envelope as unknown as [string, string, string, string]
  const bodyLines = body.split('\n')
  let count = 0
  while (count < bodyLines.length && LINE_NUMBER_PREFIX.test(bodyLines[count] as string)) count++
  return { head, lines: bodyLines.slice(0, count), rest: bodyLines.slice(count), tail, isRead: true }
}

/** The text as dsh's `read` tool shows a whole file: `<path>`/`<type>`/`<content>` envelope, `N: text` lines, footer. */
export function renderFile(displayPath: string, text: string): string {
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const numbered = lines.map((line, index) => {
    const stripped = line.endsWith('\r') ? line.slice(0, -1) : line
    const bounded = stripped.length > MAX_LINE_LENGTH ? `${stripped.slice(0, MAX_LINE_LENGTH)}... (line truncated to ${MAX_LINE_LENGTH} chars)` : stripped
    return `${index + 1}: ${bounded}`
  })
  const footer = `(End of file - total ${lines.length} lines)`
  const body = numbered.length > 0 ? `${numbered.join('\n')}\n\n${footer}` : footer
  return `<path>${displayPath}</path>\n<type>file</type>\n<content>\n${body}\n</content>`
}
