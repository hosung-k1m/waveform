// Bundles each plugins/<name>/index.ts into dist/<name>.mjs: one self-contained ES module that dsh's --patch loads by
// path. dsh's own packages are imported for types only: a runtime import of one would load a second copy beside the
// release's, so the build fails on any.
import { build } from 'esbuild'
import { readdirSync, readFileSync } from 'node:fs'

const here = new URL('.', import.meta.url).pathname
// Every plugin, or only those named on the command line.
const names = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(`${here}plugins`, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
for (const name of names) {
  const outfile = `${here}dist/${name}.mjs`
  await build({ entryPoints: [`${here}plugins/${name}/index.ts`], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node24', logLevel: 'warning' })
  const leaked = readFileSync(outfile, 'utf8').match(/from\s*["']@deepseek-ai\/[^"']+["']|import\(["']@deepseek-ai\/[^"']+["']\)/g)
  if (leaked) throw new Error(`dist/${name}.mjs imports dsh at runtime (${leaked.join(', ')}); import dsh's packages with "import type" only`)
  console.log(`dist/${name}.mjs`)
}
