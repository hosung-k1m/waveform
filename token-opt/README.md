# token-opt: token-saving plugins for dsh

## How to run

You need Node 26, pnpm and Python 3. A benchmark run also needs nanoagent set up, with `OPENROUTER_API_KEY` in its
`.env`.

```bash
# 1. Install and check the plugins (no API calls).
pnpm install                                   # at the repo root (dsh's workspace: tsc, vitest)
cd token-opt && pnpm install                   # the plugins' dependencies
../node_modules/.bin/tsc -p tsconfig.json
../node_modules/.bin/vitest run --config vitest.config.ts   # unit tests and e2e against the release dsh, mock model

# 2. Rebuild a plugin's bundle after changing it (dist/ is committed), then commit.
node build.mjs line-dedup table-sketch

# 3. Run on the benchmark, from nanoagent's root, with this repo linked as benchmark/dsh-fork (committed, clean).
ln -s /path/to/dsh-experiment benchmark/dsh-fork
./run.sh run task=pogo-calculate-verifier "case='002'" harness=dshx-final-opt model=deepseek/deepseek-v4.1-flash-1017
./run.sh sweep tasks.yaml 'harnesses=[dsh,dshx-final-opt]' 'models=[deepseek/deepseek-v4.1-flash-1017]' repeats=3

# 4. Compare harnesses from the recorded runs.
python3 analysis/summarize.py                                   # DeepSeek flash, against dsh
python3 analysis/summarize.py qwen_qwen3.7-flash dshx-final-wp  # a model, a reference
```

The best stack is nanoagent's `harnesses/dshx-final-opt`: input −59.4% and cost −17.5% against `dsh`.

Documentation is in [`docs/`](docs/):
- [handoff.md](docs/handoff.md): setup, workflow, state and open items;
- [harness-design.md](docs/harness-design.md): dsh's architecture and where each plugin acts;
- [experiments.md](docs/experiments.md): every plugin tried, its idea and its result;
- [results.md](docs/results.md): numbers and method;
- [trace-findings.md](docs/trace-findings.md): what the traces showed;
- [research.md](docs/research.md): related work.

The runs themselves are under [`traces/`](traces/README.md).

## About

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
  replay recorded runs through it. `parseConfig` lives here too.
- `plugins/<plugin>/*.test.ts`: vitest tests.
- `shared/`: what several plugins use, bundled into each one (`build.mjs` treats every `plugins/*` directory as a
  plugin, so shared code cannot live there):
  - `config.ts`: `readConfig(plugin, raw, spec)` with the field validators `absolutePath`, `positiveInt`,
    `nonNegativeInt`, `bool`, `fraction`, `stringList`; rejects unknown keys and names plugin and key in every error.
  - `stats.ts`: `statsWriter(plugin, statsFile)` returns `stat({event, ...fields})`, which appends one JSON line.
  - `result.ts`: for tools/post-execute: `isModelFacing`, `resultText`, `withText`; `perSession(plugin, make)` is a
    `WeakMap` keyed by `exec.agent.session`.
  - `read-format.ts`: the `read` tool's output shape: `READ_ENVELOPE`, `LINE_NUMBER_PREFIX`, `splitRead`, `renderFile`.
  - `inject.ts`: `injectedMessage` and `appendOnFirstStep`, for the plugins that add a user message on the first step.
- `e2e/`: a mock OpenAI-compatible model server and a driver that runs the release dsh against it. These are
  integration tests that use no API credits. `e2e/stack.test.ts` runs the whole stack in one dsh.
- `dist/`: the built bundles. They are committed, so a commit names exactly what runs.

## Plugins

Every plugin also takes `statsFile`, an absolute path (required). "Required" below means no default.

Status: **shipping** is in the benchmark's final `dshx-final-opt` stack; **candidate** has been built and tested but is not in
it; **negative result** was measured and did not pay.

| Plugin | Status | Hook | Config keys (defaults) |
| --- | --- | --- | --- |
| `tool-allowlist` | shipping | `agent/inbox/inserted` (restricts the tools), `system-prompt/assemble` (drops sections of denied tools), `agent/pre-step` (rethrows a failed plan) | `allow` (required: tool names) |
| `skill-preload` | shipping | `agent/pre-step`, `session/event` | `maxSkills` (required), `dropCatalog` (required) |
| `schema-trim` | shipping | wraps `SystemPrompt.assemble`; `tools/execute` fills a dropped required string | `dropParams` (required: `{"*": [names], <tool>: [names]}`; `*` applies to every tool) |
| `run-hints` | shipping | `agent/pre-step` | `hints` (required: single-line strings) |
| `workspace-preview` | shipping | `agent/pre-step` | `maxDepth`, `maxEntries`, `maxFileBytes`, `maxTotalBytes` (all required), `relativePaths` (false) |
| `prefix-order` | candidate | `agent/pre-step` | none |
| `path-relativize` | shipping | `tools/post-execute` | none |
| `table-sketch` | shipping | `tools/post-execute` | `minRows` (60), `headRows` (10), `topK` (3), `topErrorRate` (0.001), `topAccuracy` (0.99) |
| `line-dedup` | shipping | `tools/post-execute` | `capacity` (20000 lines), `errorRate` (1e-6), `countFalsePositives` (true), `minLineChars` (16), `minRunChars` (32) |
| `minhash-collapse` | candidate | `tools/post-execute` | `chunkLines` (4), `threshold` (0.9, exact Jaccard), `numHashes` (64), `rows` (4), `seed` (1) |
| `output-cap` | shipping | `tools/post-execute` | `maxChars` (8000), `headLines` (40), `tailLines` (20), `sampleLines` (20) |
| `dedup-exact` | negative result | `tools/post-execute` | `index` (required: `bloom` or `map`), `minChars` (200), `bloomCapacity` (10000), `bloomErrorRate` (0.01) |
| `dedup-minhash` | negative result | `tools/post-execute` | `minChars` (200), `minRunLines` (3), `minSavedChars` (100), `numHashes` (64), `rows` (2) |
| `hashline` | negative result | `tools/post-execute` (on `read`), adds `hashline_edit` | `hashChars` (required: 2 or 3), `hideEdit` (required) |
| `tool-select` | negative result | `agent/inbox/inserted`, `tools/pre-execute`, `system-prompt/assemble`, adds `find_tools` | `search` (`lsh`), `k` (3), `alwaysInclude` (`bash`, `skill`, `read`, `write`), `dim` (512), `bits` (3), `tables` (16), `seed` (1) |

Notes on the ones whose behaviour is not obvious from the table:

- `line-dedup` sizes its Bloom filter for `capacity` distinct lines at `errorRate` and throws when asked to remember
  more. A false positive is collapsed like any other hit (the filter decides); the exact shadow set exists only to count
  them in the stats, and `countFalsePositives: false` drops it.
- `minhash-collapse` finds candidates with a MinHash LSH whose hash functions come from a PRNG seeded with `seed`, and
  decides with the exact Jaccard similarity of the shingle sets, so the same input collapses the same way in every run.
- `output-cap` saves a capped result's full text through `ctx.spillStore` (the release bundle loads spill-local) and
  names the locator and the store's retrieval hint in the last line. A result that bash itself already spilled keeps
  bash's own note.
- `schema-trim` only trims while the approval policy is `never`. A dropped parameter the tool requires (bash's
  `description`) is filled with `n/a` when the call omits it; that fill replaces `exec.arguments` on the live
  execution object, which `tools/execute` listeners are documented not to do.
- `workspace-preview` and `skill-preload` add user messages with their own source kinds (`workspace-preview` and
  `skill-invocation`); `run-hints` uses `run-hints`. dsh accepts unknown source kinds, and the model sees only the text.

## Listener order

Cordis runs a waterfall's listeners outermost-first in registration order, and loads plugins in the order their
injected services become available, not in patch order. A listener that does its work after `await next()` therefore
works last when it is outermost. So that the order does not depend on load order, the plugins that need a place in it
register late with `{ prepend: true }`: `ctx.once` on the first `agent/inbox/inserted` (after every plugin's `apply`) or
on the first `agent/pre-step`.

`tools/post-execute`, outermost (works last) to innermost (works first):

1. `minhash-collapse`, registered at the first `agent/pre-step`.
2. `line-dedup`, registered at the first `agent/inbox/inserted`. It must see a `read` after `table-sketch` has rewritten
   it, because its markers would break the numbered lines `table-sketch` parses; `minhash-collapse` must see it after
   both, because it skips chunks holding a line-dedup marker.
3. Everything registered in `apply` (`table-sketch`, `output-cap`, `path-relativize`, `dedup-*`, `hashline`), in load
   order; none of them reads another's output.

`agent/pre-step`, outermost to innermost:

1. `prefix-order`, registered at the first `agent/inbox/inserted`: it orders the messages the others appended
   (run hints, skill content first; the rest behind) and rewrites the home directory in a skill's base-directory line.
2. `skill-preload`, `run-hints`, `workspace-preview` (prepended in `apply`, so in load order among themselves): each
   awaits `next()` and appends its message, so the last loaded appends last; `prefix-order` makes that irrelevant.
   `skill-preload` is outside tool-skill's catalog listener, so it appends after the catalog message and strips it.
3. `tool-allowlist`'s failure rethrow, prepended in `apply`.

dsh persists what a pre-step returns, so each plugin decides once per agent and every later request repeats the
messages byte for byte.

## Stats format

Each plugin appends one JSON line per decision to its `statsFile`: `{"plugin": "<name>", "event": "<event>", ...}`.
`event` is always present. Sizes are `chars` (before) and `newChars` (after), in characters. `micros` is the time the
decision took. The benchmark keeps the file with the run; never append new session record kinds, because it fails a run
on any record kind it does not know.

| Plugin | Events (fields besides `plugin` and `event`) |
| --- | --- |
| `tool-allowlist` | `allowlist` (`allowed`, `denied`, `droppedSections`) |
| `skill-preload` | `preloaded` (`catalog`, `preloaded`, `chars`, `dropCatalog`), `skipped` (`catalog`, `preloaded`, `chars`, `maxSkills`), `repeat-skill-call` (`skill`) |
| `schema-trim` | `trim` (`tool`, `dropped`, `chars`, `newChars`), once per tool |
| `run-hints` | `injected` (`chars`) |
| `workspace-preview` | `injected` (`entries`, `truncated`, `files`, `bytes`, `skipped`, `chars`, `micros`) |
| `prefix-order` | `ordered` (`order`, `moved`, `baseDirectoriesRewritten`), once per agent |
| `path-relativize` | `rewritten` (`callId`, `tool`, `chars`, `newChars`) |
| `table-sketch` | `sketched`, `kept` (`callId`, `tool`, `path`, `chars`, `newChars`, `rows`, `columns`, `micros`) |
| `line-dedup` | `collapsed`, `kept` (`callId`, `tool`, `chars`, `newChars`, `collapsedLines`, `bloomPositives`, `falsePositives`, `micros`) |
| `minhash-collapse` | `collapsed`, `kept` (`callId`, `tool`, `chars`, `newChars`, `chunks`, `collapsedChunks`, `micros`) |
| `output-cap` | `capped` (`callId`, `chars`, `newChars`, `lines`, `keptLines`, `micros`) |
| `dedup-exact`, `dedup-minhash`, `hashline`, `tool-select` | unchanged from before; see their `index.ts` (`savedChars` stays in `dedup-*`) |

## Rules

- Import dsh's packages (`@deepseek-ai/*`) with `import type` only. A runtime import would load a second copy beside
  the release's; `build.mjs` fails on one. Use what `ctx` provides.
- Validate `config` with `readConfig` and throw with a clear message on a bad value. Don't export a schemastery
  `Config`, because that would be a runtime import.
- Per-session and per-agent state is a `WeakMap` keyed by the session or agent object (`perSession` for the former).
- No fallbacks: if the intended path can't succeed, fail clearly.
- Prefer an npm library over hand-written versions of standard algorithms or data structures (Bloom filter and MinHash
  come from `bloom-filters`, the PRNG from `pure-rand`). Add a dependency with `pnpm add <pkg>` in this folder, then say
  so in your report.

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
