// Runs a scenario without and with an extra patch and prints a side-by-side table.
// node e2e/compare.ts --scenario <file> --patch <extra-patch.yml>
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseFlags, runScenario, type RunSummary } from './run.ts'

const flags = parseFlags(process.argv.slice(2))
if (!flags.scenario || !flags.patch) throw new Error('usage: node e2e/compare.ts --scenario <file> --patch <extra-patch.yml>')

const root = flags.out ?? mkdtempSync(join(tmpdir(), 'dsh-e2e-compare-'))
const base = await runScenario({ scenario: flags.scenario, out: join(root, 'base') })
const plug = await runScenario({ scenario: flags.scenario, patch: flags.patch, out: join(root, 'patched') })

const sum = (s: RunSummary, key: 'total' | 'tools' | 'toolResults'): number => s.perRequest.reduce((a, r) => a + r[key], 0)
const rows: [string, number, number][] = [
  ['requests', base.requests, plug.requests],
  ['total request chars', sum(base, 'total'), sum(plug, 'total')],
  ['tools chars', sum(base, 'tools'), sum(plug, 'tools')],
  ['tool-result chars', sum(base, 'toolResults'), sum(plug, 'toolResults')],
]
const pct = (a: number, b: number): string => (a === 0 ? 'n/a' : `${(((b - a) / a) * 100).toFixed(1)}%`)
console.log(`${'metric'.padEnd(22)}${'base'.padStart(12)}${'patched'.padStart(12)}${'delta'.padStart(10)}`)
for (const [name, a, b] of rows) console.log(`${name.padEnd(22)}${String(a).padStart(12)}${String(b).padStart(12)}${pct(a, b).padStart(10)}`)
const verdict = (s: RunSummary): string => (s.completed ? 'PASS' : `FAIL (${s.final?.type}${s.final?.reason ? ' ' + s.final.reason.kind : ''}${s.final?.message ? ': ' + s.final.message : ''})`)
console.log(`base completed: ${verdict(base)}`)
console.log(`patched completed: ${verdict(plug)}`)
if (plug.missingToolEvents.length) console.log(`patched missing-tool events: ${JSON.stringify(plug.missingToolEvents)}`)
console.log(`outputs: ${root}`)
process.exitCode = base.completed && plug.completed ? 0 : 1
