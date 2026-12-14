// table-sketch's logic as pure functions, free of dsh's context. A `read` of a whole delimited table is replaced by its
// header, its first rows and a per-column summary of its most frequent values (TopK, which counts with a Count-Min
// sketch). bloom-filters 3.0.4's HyperLogLog has no small-range correction and undercounts a column with few distinct
// values by 2-3x, so the summary gives no distinct counts.
import { TopK } from 'bloom-filters'

export interface Config {
  readonly statsFile: string
  /** Fewer data rows than this and the table is left alone. */
  readonly minRows: number
  /** Data rows kept verbatim after the header. */
  readonly headRows: number
  /** Most frequent values listed per column. */
  readonly topK: number
  /** Count-Min error rate of the TopK counters. */
  readonly topErrorRate: number
  /** Count-Min accuracy (probability the error bound holds) of the TopK counters. */
  readonly topAccuracy: number
}

const KEYS = ['statsFile', 'minRows', 'headRows', 'topK', 'topErrorRate', 'topAccuracy']

/** Validate the plugin's config and apply defaults; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => !KEYS.includes(key))
  if (unknown.length > 0) throw new Error(`table-sketch: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile, minRows = 60, headRows = 10, topK = 3, topErrorRate = 0.001, topAccuracy = 0.99 } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) throw new Error(`table-sketch: statsFile must be an absolute path (got ${JSON.stringify(statsFile)})`)
  for (const [key, value] of Object.entries({ minRows, headRows, topK })) {
    if (!Number.isInteger(value) || (value as number) < 1) throw new Error(`table-sketch: ${key} must be a positive integer (got ${JSON.stringify(value)})`)
  }
  if ((headRows as number) >= (minRows as number)) throw new Error(`table-sketch: headRows must be less than minRows (got ${String(headRows)} and ${String(minRows)})`)
  for (const [key, value] of Object.entries({ topErrorRate, topAccuracy })) {
    if (typeof value !== 'number' || !(value > 0 && value < 1)) throw new Error(`table-sketch: ${key} must be in (0, 1) (got ${JSON.stringify(value)})`)
  }
  return {
    statsFile, minRows: minRows as number, headRows: headRows as number,
    topK: topK as number, topErrorRate: topErrorRate as number, topAccuracy: topAccuracy as number,
  }
}

/**
 * Whether a `read` call is one to sketch: it asks for the whole file (no `offset` or `limit`), and the file is not one
 * the agent wrote itself (it knows that content already).
 */
export function isSketchableRead(args: unknown, path: string, written: ReadonlySet<string>): boolean {
  const record = (args ?? {}) as Record<string, unknown>
  return record.offset === undefined && record.limit === undefined && !written.has(path)
}

export interface SketchResult {
  text: string
  /** Data rows in the table as read. */
  rows: number
  columns: number
}

const READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/
const READ_FOOTER = /(?:^|\n\n)\((?:Output capped|Showing lines|End of file)[^\n]*\)$/
const NUMBERED_LINE = /^(\d+): ([\s\S]*)$/
const TRUNCATED_LINE = /\.\.\. \(line truncated to \d+ chars\)$/
const DELIMITERS = [',', '\t'] as const

function count(text: string, char: string): number {
  return text.split(char).length - 1
}

/**
 * Replace a `read` result holding a delimited table with its sketch, or return undefined when it is not one: not a
 * read result, fewer than `minRows` data rows, a line with a different field count, a double quote anywhere (quoted
 * fields would need a real CSV parser), or a line the read tool truncated.
 */
export function sketchTable(output: string, config: Config): SketchResult | undefined {
  const envelope = READ_ENVELOPE.exec(output)
  if (envelope === null) return undefined
  const [, head, body, tail] = envelope as unknown as [string, string, string, string]
  const footer = READ_FOOTER.exec(body)
  if (footer === null) return undefined
  const lines: { number: number; line: string; text: string }[] = []
  for (const line of body.slice(0, footer.index).split('\n')) {
    const match = NUMBERED_LINE.exec(line)
    if (match === null) return undefined
    lines.push({ number: Number(match[1]), line, text: match[2] as string })
  }
  // The empty last line of a file that ends in a newline is not a row.
  while (lines.at(-1)?.text.trim() === '') lines.pop()
  const [header, ...rows] = lines
  if (header === undefined || rows.length < config.minRows) return undefined
  if (lines.some(line => line.text.includes('"') || TRUNCATED_LINE.test(line.text))) return undefined

  // The delimiter is the one the header has more of; a tie is not a table we understand.
  const [best, other] = DELIMITERS.map(d => ({ d, n: count(header.text, d) })).sort((a, b) => b.n - a.n) as [{ d: string; n: number }, { n: number }]
  if (best.n === 0 || best.n === other.n) return undefined
  const names = header.text.split(best.d)
  if (rows.some(row => count(row.text, best.d) + 1 !== names.length)) return undefined

  const tops = names.map(() => new TopK(config.topK, config.topErrorRate, config.topAccuracy))
  for (const row of rows) {
    row.text.split(best.d).forEach((value, column) => {
      tops[column]?.add(value)
    })
  }

  const kept = lines.slice(0, config.headRows + 1)
  const wholeFile = !/^\((?:Showing lines|Output capped)/.test(footer[0].replace(/^\n\n/, ''))
  const summary = [
    wholeFile
      ? `[Summary of the whole table: ${rows.length} data rows, ${names.length} columns; counts are approximate]`
      : `[Summary of the ${rows.length} data rows in this read, ${names.length} columns; counts are approximate]`,
    ...names.map((name, column) => {
      const values = (tops[column] as TopK).values().map(entry => `${JSON.stringify(entry.value)} (~${entry.frequency})`).join(', ')
      return `- ${name.trim()}: top ${values}`
    }),
  ]
  const notShown = `[Rows ${(kept.at(-1) as { number: number }).number + 1}-${(lines.at(-1) as { number: number }).number} not shown. To use every row, process the file with code, or call read with an offset and limit.]`
  const footerText = wholeFile ? '' : `\n\n${footer[0].replace(/^\n\n/, '')}`
  const text = `${head}${[...kept.map(line => line.line), '', ...summary, notShown].join('\n')}${footerText}${tail}`
  return { text, rows: rows.length, columns: names.length }
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'table-sketch', ...fields })}\n`
}
