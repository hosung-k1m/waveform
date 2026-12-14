// The stats file every plugin appends to: one JSON line per decision, `plugin` first, then `event` and the fields.
// The benchmark keeps the file with the run. Sizes are `chars` (before) and `newChars` (after) in every plugin.
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export interface StatsFields {
  readonly event: string
  readonly [field: string]: unknown
}

/** Creates the stats file's directory and returns the function that appends one line for `plugin`. */
export function statsWriter(plugin: string, statsFile: string): (fields: StatsFields) => void {
  mkdirSync(dirname(statsFile), { recursive: true })
  return fields => appendFileSync(statsFile, `${JSON.stringify({ plugin, ...fields })}\n`)
}
