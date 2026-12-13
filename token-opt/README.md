# token-opt: token-saving plugins for dsh

Plugins for the release `@deepseek-ai/dsh` 0.2.2-rc.1 (this branch is based on tag `dsh-v0.2.2-rc.1`). Each one is
bundled into a single ES module, `dist/<plugin>.mjs`, which dsh loads by path through a `--patch` file:

```yaml
- insert:
    - id: <plugin>
      name: '/abs/path/to/token-opt/dist/<plugin>.mjs'
      config: { ... }
```

The benchmark (nanoagent, harness `dshx`) runs the release dsh with such entries; `$DSH_FORK` there stands for this
repository's root.

## Layout

- `plugins/<plugin>/index.ts`: the dsh wiring. Exports `name`, `inject` and `apply(ctx, config)`.
- `plugins/<plugin>/core.ts`: the plugin's logic as pure functions (no dsh context), so the offline estimator can
  replay recorded runs through it.
- `plugins/<plugin>/*.test.ts`: vitest tests.
- `e2e/`: a mock OpenAI-compatible model server and a driver that runs the release dsh against it. These are
  integration tests that use no API credits.
- `dist/`: the built bundles. They are committed, so a commit names exactly what runs.

## Rules

- Import dsh's packages (`@deepseek-ai/*`) with `import type` only. A runtime import would load a second copy beside
  the release's; `build.mjs` fails on one. Use what `ctx` provides.
- Validate `config` inside `apply` and throw with a clear message on a bad value. Don't export a schemastery
  `Config`, because that would be a runtime import.
- No fallbacks: if the intended path can't succeed, fail clearly.
- Stats: every plugin takes a required `statsFile` config (an absolute path) and appends one JSON line per decision it
  makes, e.g. `{"plugin":"dedup-exact","event":"hit","savedChars":1234,"micros":12}`. The benchmark keeps the file
  with the run. Never append new session record kinds: the benchmark fails a run on any record kind it doesn't know.
- Prefer an npm library over hand-written versions of standard algorithms or data structures (Bloom filter and MinHash
  come from `bloom-filters`). Add a dependency with `pnpm add <pkg>` in this folder, then say so in your report.

## Commands (run from `token-opt/`, with Node 26)

```sh
export PATH=~/.nvm/versions/node/v26.12.1/bin:$PATH
corepack pnpm@11.28.5 install   # this folder is its own pnpm workspace
node build.mjs                  # dist/<plugin>.mjs for every plugin
../node_modules/.bin/tsc -p tsconfig.json
../node_modules/.bin/vitest run --config vitest.config.ts
```

The release dsh, for load tests: `~/Documents/Classes/Senior/Fall/480-final/nanoagent/benchmark/harnesses-npm/node_modules/.bin/dsh`.
Its source at this version is this repository (`packages/`), so read the seams there.
