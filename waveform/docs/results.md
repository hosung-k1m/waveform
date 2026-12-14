# Results and method

## Method

- **Benchmark:** nanoagent (the course's benchmark), on the 13 tasks written by our team, with 5 cases each (65
  cases):
  - access-control-policy-evaluator, baseball-elimination-proof, chord-chart-transpose, crossword-grid-numbering,
    degree-audit-checker, dependency-order-analyzer, dinner-plan-verifier, grocery-basket-optimizer,
    minesweeper-verifier, pogo-calculate-verifier, schedule-change-reconciler, secret-santa-matcher, tetris-verifier.
  - Every case is checked by deterministic code; no model judges.
- **Harnesses:**
  - `dsh` is the release `@deepseek-ai/dsh` 0.2.2-rc.1 with no changes: the baseline.
  - Each `waveform-*` is the same release plus our plugins, loaded from this fork through a `--patch` file. The variant
    configs are in nanoagent `harnesses/waveform-*/harness.yaml`.
  - A run's harness version (`0.2.2-rc.1+<fork commit>+<variant hash>`) names the exact plugin code.
- **Models (through OpenRouter):**

  | Model | ID | Provider | Price per M tokens (input / cached / output) | Used for |
  | --- | --- | --- | --- | --- |
  | DeepSeek V4.1 flash | `deepseek/deepseek-v4.1-flash-1017` | Nebius | $0.30 / $0.006 / $1.20 | Every verdict |
  | Qwen 3.7 flash | `qwen/qwen3.7-flash` | Alibaba | $0.03 / $0.006 / $0.13 | Cheap screening |
  | Nemotron 3.5 Lightning | `nvidia/nemotron-3.5-lightning:free` | | $0 | Smoke tests that a plugin loads and acts |

- **Comparison:**
  - Runs are paired by (task, case), and a case's trials are averaged first.
  - The reported change is in the metric's total over the 65 cases.
  - The 95% interval is a bootstrap over cases (2,000 resamples).
  - Errored runs (provider 429s, timeouts, `max-tokens`) were set aside and rerun; they are in
    `traces/excluded-provider-error/`.
  - `analysis/summarize.py` reproduces every table here from `traces/index.csv`.
- **Tokens** are the provider's own counts from each run's `result.json`. "Input" includes cached input, and
  "uncached" is input minus cached.

## Headline (DeepSeek flash, 3 trials × 65 cases per harness)

| Harness | Right | Input/run | Output/run | Uncached/run | Total tokens/run | Calls | $/run |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh | 94.9% | 40,838 | 3,566 | 3,734 | 44,404 | 5.74 | 0.00562 |
| waveform-final | 94.4% | 20,385 | 3,239 | 3,446 | 23,623 | 4.3 | 0.00502 |
| waveform-final-wp | 95.4% | 19,945 | 3,309 | 3,178 | 23,253 | 3.53 | 0.00502 |
| waveform-final-wp-prob | 94.9% | 17,767 | 3,182 | 2,814 | 20,948 | 3.51 | 0.00475 |
| **waveform** | 92.8% | **16,561** | **3,083** | 2,857 | **19,643** | **3.29** | **0.00464** |

Changes against `dsh` in the totals:

| Harness | Δ input | Δ uncached | Δ output | Δ calls | Δ cost |
| --- | --- | --- | --- | --- | --- |
| waveform-final | −50.1% [−58.6, −37.3] | −7.7% | −9.2% | −24.3% | −10.7% [−19.0, −1.2] |
| waveform-final-wp | −51.2% [−60.4, −40.1] | −14.9% | −7.2% | −38.5% | −10.6% [−20.2, 0.0] |
| waveform-final-wp-prob | −56.5% [−63.7, −48.8] | −24.6% | −10.8% | −38.8% | −15.5% [−23.1, −7.2] |
| **waveform** | **−59.4% [−66.5, −52.4]** | −23.5% | −13.5% | −42.6% | **−17.5% [−25.0, −10.0]** |

Where the saving comes from: each step is the difference between two variants' means, so it is approximate.

| Step | Plugins added | Input per run | Share of the baseline |
| --- | --- | --- | --- |
| dsh | none | 40,838 | |
| waveform-final | tool-allowlist, skill-preload, schema-trim, run-hints | 20,385 | −50.1% |
| waveform-final-wp | workspace-preview | 19,945 | −1.1% |
| waveform-final-wp-prob | line-dedup (Bloom), table-sketch (Count-Min) | 17,767 | −5.3% |
| waveform | path-relativize, bash `description` trim, output-cap (sampling) | 16,561 | −3.0% |

Cost falls less than tokens because output (76% of the baseline's cost) falls only 13.5%.

## Per task (DeepSeek flash, 3 trials: right, mean input per run)

| Task | dsh | waveform-final-wp | waveform-final-wp-prob | waveform | Δ input, opt vs dsh |
| --- | --- | --- | --- | --- | --- |
| access-control-policy-evaluator | 15/15, 48.9k | 15/15, 23.9k | 15/15, 25.7k | 15/15, 17.6k | −64% |
| baseball-elimination-proof | 15/15, 92.4k | 15/15, 34.4k | 15/15, 32.9k | 15/15, 35.2k | −62% |
| chord-chart-transpose | 13/15, 39.1k | 15/15, 13.8k | 15/15, 15.0k | 14/15, 11.5k | −71% |
| crossword-grid-numbering | 15/15, 21.9k | 15/15, 9.6k | 15/15, 10.9k | 15/15, 8.3k | −62% |
| degree-audit-checker | 15/15, 31.7k | 15/15, 19.4k | 15/15, 11.6k | 13/15, 10.1k | −68% |
| dependency-order-analyzer | 13/15, 18.3k | 11/15, 5.1k | 9/15, 4.9k | 10/15, 3.8k | −79% |
| dinner-plan-verifier | 11/15, 27.7k | 11/15, 5.5k | 11/15, 5.9k | 11/15, 11.6k | −58% |
| grocery-basket-optimizer | 15/15, 20.6k | 15/15, 7.3k | 15/15, 7.0k | 13/15, 5.2k | −75% |
| minesweeper-verifier | 14/15, 27.5k | 15/15, 9.1k | 15/15, 9.9k | 15/15, 8.0k | −71% |
| pogo-calculate-verifier | 15/15, 52.4k | 15/15, 19.6k | 15/15, 18.5k | 15/15, 18.2k | −65% |
| schedule-change-reconciler | 15/15, 29.6k | 15/15, 12.0k | 15/15, 9.3k | 15/15, 7.7k | −74% |
| secret-santa-matcher | 15/15, 15.5k | 15/15, 5.1k | 15/15, 5.0k | 15/15, 4.3k | −72% |
| tetris-verifier | 14/15, 105.3k | 14/15, 94.5k | 15/15, 74.3k | 15/15, 73.9k | −30% |

Input falls on every task. Tetris falls least: its runs are long script-and-rerun loops, and the cost is the model's
own scripts and their output.

## Caveats

- **Wall time** of `-prob` and `-opt` looks 50% worse. They ran in the evening, when the provider generated about
  2.4× slower for the same output (generation 17 s against 7 s per run). Plugin work is about 8 ms per run. Time is not
  compared across sweeps made at different hours.
- **Single-trial variants** have wide intervals. Only the 3-trial rows support claims below about ±10%.
- **Qwen screening** with 1 trial could not rank variants at the run level ([experiments.md](experiments.md), section
  3), because its per-run input is heavy-tailed.
- **Accuracy** of `-opt` is 2.1 points below `dsh`. The new failures are arithmetic or ordering mistakes. Line-dedup
  had collapsed a re-read of a previewed file in 3 of the 4 newly wrong degree-audit and grocery runs; whether that
  contributed is not established. `waveform-final-wp-prob` keeps both probabilistic plugins at no accuracy cost.
- **The offline micro-benchmarks** of the data structures are in `../bench/results/offline.md`, from
  `node --expose-gc bench/offline.ts`.

## Spend

The runs in `traces/index.csv` cost $12.62:
- DeepSeek flash $10.42, including the broken-bash runs that were redone;
- Qwen $2.21;
- Nemotron $0.

A few pilot calls outside the benchmark bring the account to about $12.90.
