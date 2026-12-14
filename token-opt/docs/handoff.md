# Handoff

The COMP 480 final project by Bellinger, Dzialo and Kim: cutting the tokens the DeepSeek Harness (dsh) spends, with
plugins, including probabilistic data structures. This page is what a teammate needs to pick it up. The report is due
2026-12-15.

## Where things stand

- **Result:** `dshx-final-opt` cuts input tokens 59.4% (95% CI −66.5% to −52.4%) and cost 17.5% against the
  unmodified `dsh`. That is 3 trials × 65 cases on DeepSeek V4.1 flash, and total tokens per run fall from 44,404 to
  19,643. Accuracy is 92.8% against 94.9%.
- **Lower-risk alternative:** `dshx-final-wp-prob` is −56.5% at 94.9%.
- **Probabilistic data structures in the final stack:** a Bloom filter (line-dedup), a Count-Min sketch (table-sketch)
  and seeded random sampling (output-cap). Together with path-relativize and the bash `description` trim, they save
  17% on top of the plain plugins.
- **The abstract's own methods were negative:** MinHash dedup and a Bloom screen of whole results found almost nothing
  to dedup, and LSH tool selection broke the prompt cache. They are written up as negative results.
- **Details:** [experiments.md](experiments.md) (every plugin), [results.md](results.md) (numbers, method),
  [harness-design.md](harness-design.md) (architecture), [trace-findings.md](trace-findings.md) and
  [research.md](research.md).

## Repositories and branches

| What | Where | Branch | State |
| --- | --- | --- | --- |
| Plugins, docs, traces index | `github.com/hosung-k1m/dsh-experiment`, folder `token-opt/` | `token-opt` | Local commits; **not pushed yet** |
| Plugin development worktree | a second checkout of the same repo | `wp` | `token-opt` is fast-forwarded from it |
| Benchmark changes: the `dshx` harness, its variants, models | `github.com/hosung-k1m/nanoagent` (Hosung's fork of the course repo), `benchmark/` and `harnesses/dshx-*` | `dsh-token-opt` | To be pushed to the fork; **never push to upstream `RUSH-LAB/nanoagent`** |

The nanoagent changes are 12 commits on top of the course's `production` branch:
- `benchmark/harnesses.py`: the `dshx` runner, and the fix that runs dshx in the outer sandbox like dsh;
- `benchmark/run.py` and `benchmark/config.yaml`: the Qwen 3.7 flash and Nemotron models;
- `harnesses/dshx-*/harness.yaml`: one folder per variant.

They are shared as branch `dsh-token-opt` on the fork `hosung-k1m/nanoagent`. Upstream `RUSH-LAB/nanoagent` gets
nothing from this work except through the course's own pull-request process.

## Setting up to run it

You need the course's nanoagent set up as its own handoff describes (`bash install.sh`, `.env` with
`OPENROUTER_API_KEY`). Then:

1. Clone the fork and switch to `token-opt`:
   `git clone git@github.com:hosung-k1m/dsh-experiment.git && cd dsh-experiment && git switch token-opt`.
2. Install and test the plugins. Node 26 is needed, because the e2e tests run the release dsh:
   ```bash
   pnpm install                # at the repo root: dsh's workspace, tsc and vitest
   cd token-opt
   pnpm install                # the plugins' own dependencies (bloom-filters, pure-rand, esbuild)
   ../node_modules/.bin/tsc -p tsconfig.json
   ../node_modules/.bin/vitest run --config vitest.config.ts   # 257 tests, no API calls
   ```
3. Link the fork into nanoagent. `benchmark/dsh-fork` is a git-ignored symlink that `dshx` loads plugins through:
   `ln -s /path/to/dsh-experiment benchmark/dsh-fork`.
   The fork must have no uncommitted or untracked files. The run's version string names its commit, and the benchmark
   refuses a dirty fork. The ignored `token-opt/traces/` folder is fine.
4. In your nanoagent checkout, get the branch with the `dshx` harness and the variant folders:
   `git remote add hosung git@github.com:hosung-k1m/nanoagent.git && git fetch hosung && git switch -c dsh-token-opt hosung/dsh-token-opt`.
5. Run one case, from nanoagent's root, with Node 26 on the PATH:
   ```bash
   ./run.sh run task=pogo-calculate-verifier "case='002'" harness=dshx-final-opt model=deepseek/deepseek-v4.1-flash-1017
   ```

## Running experiments

- **One case:** `./run.sh run task=<task> "case='00N'" harness=<harness> model=<model>`. `model=` is required.
- **A sweep:** `./run.sh sweep <tasks.yaml> 'harnesses=[dsh,dshx-final-opt]' 'models=[deepseek/deepseek-v4.1-flash-1017]' repeats=3`.
  - The yaml is `sweep.SweepConfig` with `tasks: [...]`; our 13 tasks are listed in [results.md](results.md).
  - A sweep makes only the runs that are missing.
  - `max_parallel` defaults to 8. The sweep checks credit first and refuses if 8 calls in flight could exceed the
    balance; lower it then.
- **An errored run counts as finished.** Move its folder out of `outputs/` before rerunning, or the sweep skips it.
- **Variants must be committed.** A new variant folder must be committed in nanoagent before it runs, because its
  files are hashed into the version. After changing plugins, commit in the fork and rebuild `dist/` (`node build.mjs
  <plugin>`); `dist/` is committed.
- **Use cheap models while developing:**
  - `nvidia/nemotron-3.5-lightning:free` ($0) checks that a plugin loads and acts: look in
    `outputs/<run>/raw/dshx/token-opt/*.jsonl`.
  - `qwen/qwen3.7-flash` is cheap but too noisy at 1 trial to rank variants.
  - Decide on DeepSeek flash with 3 trials. About $1 buys 195 runs.
- **Compare** with `python3 analysis/summarize.py [model] [reference]`. It reads `traces/index.csv`. To include new
  runs, regenerate the traces. The collector script is described in `traces/README.md`; the simplest way is to copy
  new run folders the same way.

## Making a new variant

Copy `harnesses/dshx-final-opt/harness.yaml` in nanoagent and change its `dsh_patch` entries. Each entry needs:
- `name: '$DSH_FORK/token-opt/dist/<plugin>.mjs'`;
- a `config` with `statsFile: !!js process.env.DSH_HOME + '/token-opt/<plugin>.jsonl'` and the plugin's keys, listed in
  `token-opt/README.md`.

Every plugin rejects unknown keys, so a typo fails at startup.

## Rules we kept to

- **Cache safety:** never vary the system prompt or tool list per run or task, and never rewrite earlier messages.
  Rewrite only what is being inserted. This rule is why the stack works; [harness-design.md](harness-design.md)
  explains it.
- **No model judges anything.** The verifiers are code.
- **Use libraries for the data structures.** The structures come from `bloom-filters` and the PRNG from `pure-rand`;
  nothing is hand-implemented.
- **No secrets in commits.** `.env` holds the OpenRouter key.

## Open items

- **The report.** `announcement/report-template/` in nanoagent gives `reports/<NetID>/` with `make_numbers.py`. Every
  number here can be regenerated from `traces/index.csv` or `outputs/`.
- **The accuracy question.** Did line-dedup's collapse of previewed re-reads cause any wrong answer? A cheap test is
  `dshx-final-opt` with `minRunChars` raised, or reads of previewed files exempted, at 3 trials (about $1).
- **Not tested on DeepSeek:** prefix-order. It should raise the cached share there, since the shared prefix grows past
  128-token blocks, but it doesn't cut tokens.
- **Sharing the work.** The fork's `token-opt` branch (dsh-experiment) and the `dsh-token-opt` branch (nanoagent
  fork) are pushed together, so a nanoagent checkout always has the plugins it names. The run folders (2 GB) are not in
  git; share the archive separately if the report needs them.
