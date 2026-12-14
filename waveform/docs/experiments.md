# Experiments: every plugin we tried, its design idea and its result

All numbers are from the nanoagent benchmark on the 13 team tasks (65 cases). "Δ input" is the change in total input
tokens against the baseline `dsh` on DeepSeek V4.1 flash, paired by case. Intervals are 95% bootstrap intervals over
cases. "1 trial" means one run per case; the final variants have 3. The per-run tables and the method are in
[results.md](results.md); the raw runs are in `../traces/`.

The work went in four rounds:

1. **The abstract's methods**: MinHash dedup, a Bloom filter screen, LSH tool selection and hashline edits, plus three
   plain plugins. Most failed. Section 1.
2. **Trace-driven plain plugins**: a fixed tool allowlist and run hints. These, with skill-preload and schema-trim,
   are where most of the saving comes from. Section 2.
3. **Probabilistic plugins on top of the best stack**: a Bloom-filter line dedup, a Count-Min table sketch, seeded
   output sampling and MinHash near-duplicate collapse, plus three plain ideas. These were screened on Qwen 3.7 flash.
   Section 3.
4. **The verdict on DeepSeek flash**: `waveform` and `waveform-final-wp-prob`, 3 trials each. Section 4.

## Summary

| Plugin | Data structure | Round | Outcome | Best evidence |
| --- | --- | --- | --- | --- |
| tool-allowlist | none | 2 | **shipped** | Δ input −31% alone; the core of the −50% `waveform-final` |
| skill-preload | none | 1 | **shipped** (with `dropCatalog`) | −6% alone without `dropCatalog`; part of `waveform-final` |
| schema-trim | none | 1 | **shipped** | No measurable effect alone; it shrinks a part of the prompt that is the same in every run |
| run-hints | none | 2 | **shipped** | Δ cost −5% alone; fewer failed commands, shorter final replies |
| workspace-preview | none | 1 | **shipped** | +1% alone; with the stack, calls 4.3 → 3.5 per run |
| line-dedup | **Bloom filter** | 3 | **shipped** | Part of −11% vs `waveform-final-wp` (`-prob`); 330–520 chars removed per run |
| table-sketch | **Count-Min (TopK)** | 3 | **shipped** | Part of −11% vs `waveform-final-wp`; baseball CSV 8.3k → 1.7k chars |
| output-cap | **seeded random sample** | 3 | **shipped** | Rarely fires on these tasks (2 of 195 runs) |
| path-relativize | none | 3 | **shipped** | About 190 chars removed per run |
| bash `description` trim | none | 3 | **shipped** (schema-trim option) | Smaller bash schema; no failures |
| prefix-order | none | 3 | not shipped | Moves cost from uncached to cached input; not a token cut |
| minhash-collapse | **MinHash LSH** | 3 | not shipped | 18 chars removed per run |
| extra hints | none | 3 | not shipped | Qwen median input +40% |
| reasoning trim | none | 3 | not built | A plugin cannot edit the outgoing request |
| dedup-exact | **Bloom filter** in front of exact index | 1 | negative | +6% (noise); 1 duplicate in 354 results; Bloom 16× slower than a map |
| dedup-minhash | **MinHash LSH** | 1 | negative | +13% (noise); almost no near-duplicate results |
| tool-select | **random-hyperplane LSH** | 1 | negative | Input −15% but cost +25%: it broke the prompt cache |
| hashline | none | 1 | negative | `hashline_edit` was never called; reads 19% larger |

The final stack is `waveform`. Against `dsh` it has input −59.4% [−66.5, −52.4], total tokens per run 44,404 →
19,643, and cost −17.5% [−25.0, −10.0]. It gets 92.8% right against 94.9%.

## 1. The abstract's methods (DeepSeek flash, 1 trial)

| Variant | Right /65 | Δ input | Δ uncached | Δ cost |
| --- | --- | --- | --- | --- |
| waveform-tool-select | 60 | −15.1% [−25.6, −4.4] | +95% | +25.2% [+14.4, +37.0] |
| waveform-skill-preload | 61 | −5.8% [−20.9, +13.4] | −8% | +4.6% |
| waveform-workspace-preview | 62 | +0.7% | −2% | +4.8% |
| waveform-hashline | 62 | +5.8% | +16% | +7.4% |
| waveform-dedup-exact | 61 | +6.1% | −3% | +3.0% |
| waveform-schema-trim | 61 | +10.2% | +36% | +23.6% |
| waveform-dedup-minhash | 62 | +12.8% | −1% | +0.6% |
| waveform-all (every plugin above) | 64 | −30.6% [−44.6, −14.2] | +53% | +9.3% |

For reference, `dsh` gets 61.7 of 65 right on average over its 3 trials.

### dedup-minhash: MinHash LSH near-duplicate dedup of tool results

- **Idea:** agents re-run commands and re-read files, so later tool results should repeat earlier ones. MinHash over
  shingles finds near-duplicates in sublinear time. Replace a near-duplicate result with a reference to the earlier
  call.
- **Design:** a `tools/post-execute` rewrite of the new result only, which is cache-safe. MinHash signatures in an LSH
  index per session. A collapsed run of lines becomes a pointer.
- **Result:** no gain. In the 65 baseline runs, 354 tool results contained 344 distinct texts and 1 exact duplicate.
  The +13% is run-to-run noise. Whole results don't repeat in short runs.

### dedup-exact: a Bloom filter screen in front of an exact index

- **Idea:** the abstract's Bloom filter. Check a result's hash against a Bloom filter first and consult the exact map
  only on "maybe". This was to be compared with a plain hash lookup.
- **Result:** no token effect, since it found the same 1 duplicate. The offline benchmark (`bench/offline.ts`,
  `bench/results/offline.md`) shows the Bloom path is slower at every size:
  - on real data, median 19.8 µs per check against 1.25 µs for a map;
  - on synthetic data from 1,000 to 1,000,000 distinct items, about 19–25 µs against about 2 µs.
- **Why:** a Bloom filter saves memory, not time, when the exact set fits in memory. Here it holds a few hundred items.
  Its memory is about 12 KB at 10k capacity, but the exact map behind it is needed anyway.

### tool-select: random-hyperplane LSH over tool descriptions

- **Idea:** send only the tools relevant to the task. Embed the tool descriptions, hash them with random hyperplanes,
  and pick the nearest buckets to the first prompt, with a `find_tools` escape hatch.
- **Result:** input −15%, but cost **+25%**. The trace analysis found 40 distinct tool lists and 15 distinct system
  prompts across the runs, so the provider's prefix cache missed, and uncached input costs 50× cached.
- **Offline:** default LSH (3 bits, 16 tables) reaches recall@3 of 0.94 but is 1.0–1.5× slower than exhaustive cosine
  on a 17-tool catalog. More bits prune, but recall collapses: 0.10 at 8 bits, 0.02 at 12 bits. Coverage missed
  `read_image` 3 times, `grep` once and `glob` once.
- **Lesson:** with a prefix cache, the prompt must be identical in every run. The fixed allowlist (section 2) is what
  this should have been.

### hashline: short line hashes in reads, with an edit tool that addresses them

- **Idea:** let the model edit by line hash instead of retyping the old text.
- **Result:** `hashline_edit` was called 0 times in 65 runs. The tasks barely edit files, and the hash prefixes made
  every read 19% larger.

### skill-preload, workspace-preview, schema-trim (first versions)

- **skill-preload** injects the task's skill on step 1, which saves the call that loads it. Alone it gave −6%. Later it
  gained `dropCatalog`, which removes the skill catalog once the skill is loaded. That makes the system prompt the same
  for every task.
- **workspace-preview** injects the workspace listing and small files on step 1, so the model need not `ls` and `cat`.
  It gave +1% alone, but cuts calls once the rest of the stack is there.
- **schema-trim** removes `sandbox_permissions` and `justification` from tool schemas when approval is impossible.
  Alone it showed +10% input. The trace analysis attributed that to cold cache replicas and noise, not the plugin.

**`waveform-all`** stacks everything and reaches −31% input, but cost rises 9% because tool-select breaks the cache.

## 2. Trace-driven plain plugins (DeepSeek flash)

An Opus trace analysis of the round-1 runs found:
- the prefix cache is shared across runs;
- tool-select and per-task prompts broke it;
- `/tmp` does not exist in the sandbox (20 failed bash calls, 11.7k output tokens);
- final replies carried about 13k tokens of prose beyond the answer;
- retyping the absolute working directory cost about 8.2k output tokens.

| Variant | Trials | Right /65 | Δ input | Δ uncached | Δ calls | Δ cost |
| --- | --- | --- | --- | --- | --- | --- |
| waveform-allowlist | 1 | 58 | −31.4% [−41.0, −21.0] | +27% | +1% | +1.7% |
| waveform-hints | 1 | 58 | +4.6% | −8% | −5% | −5.3% |
| waveform-final | 3 | 61.3 | −50.1% [−58.6, −37.3] | −8% | −24% | −10.7% [−19.0, −1.2] |
| waveform-final-wp | 3 | 62.0 | −51.2% [−60.4, −40.1] | −15% | −39% | −10.6% [−20.2, 0.0] |

- **tool-allowlist:** one fixed list of 5 tools (bash, read, write, skill, read_image). The system-prompt sections for
  the denied tools are dropped too. The list is the same for every task and run, so the cache keeps working.
- **run-hints:** one fixed message on step 1:
  - no `/tmp`; write scratch files in the working directory;
  - use relative paths, without `cd`;
  - the final reply is only what the skill's output format asks for.
- **waveform-final** = tool-allowlist + skill-preload (`dropCatalog: true`) + schema-trim + run-hints.
- **waveform-final-wp** adds workspace-preview.

The wrong answers in the 1-trial allowlist and hints runs were calculation errors. Several cases fail across every
harness; for example dinner-plan 003 is wrong in 11 of 12 runs.

## 3. Probabilistic plugins on top of `waveform-final-wp`

We needed at least one probabilistic data structure that saves tokens. A literature search ([research.md](research.md))
found no paper applying one to agent prompts. A second Opus trace analysis of `waveform-final-wp` measured what was left
([trace-findings.md](trace-findings.md)):
- 4% of input was tool-result lines the model had already been sent; 78 reads re-fetched files the preview had shown;
- 5% was large CSV reads in one task;
- near-duplicate chunks were about 0.3% exact-equivalent;
- cross-run boilerplate was about 0.1%.

The new variants were screened on Qwen 3.7 flash with 1 trial per case.

| Variant | Plugin added to `waveform-final-wp` | Median Δ input vs `waveform-final-wp` | Right (vs 37) | Removed at insertion |
| --- | --- | --- | --- | --- |
| -prob | line-dedup + table-sketch | **−10.5%** | 39 | 616 + 549 chars/run |
| -desc | bash `description` trimmed | −2.6% | 40 | |
| -paths | path-relativize + relative preview paths | −2.4% | 38 | |
| -cap | output-cap | +0.1% | 41 | 940 chars/run (fired once) |
| -minhash | minhash-collapse | +0.1% | 44 | 18 chars/run |
| -table | table-sketch | +0.2% | 43 | 579 chars/run |
| -dedup | line-dedup | +0.3% | 39 | 1,646 chars/run |
| -order | prefix-order | +15.2% | 45 | |
| -hints2 | three more hints | +40.1% | 44 | |

The `waveform-final-wp` reference got 36 right on the hints2 comparison, which is one case short.

**Why medians:** Qwen's input per run is heavy-tailed. The same case cost 16k tokens in one run and 949k in another
(chord 004: 3 calls against 23), depending on whether Qwen loops on scripts. Totals swung by ±60% with 1 trial, so the
per-plugin stats files were the evidence and DeepSeek gave the verdict.

### line-dedup (Bloom filter): shipped

- **Idea:** whole results rarely repeat, but lines do. A re-read of a file the preview showed, a script printing the
  same rows, a file the model just wrote. Collapse runs of lines already sent.
- **Design:**
  - `tools/post-execute` rewrites only the new result.
  - A Bloom filter, sized with `BloomFilter.create(capacity = 20000, errorRate = 1e-6)`, holds normalized lines of 16+
    characters from every message the model has seen: preview, skill, tool-call arguments, earlier results.
  - A run of seen lines worth at least 32 characters becomes `[lines 12-40 already shown earlier in this
    conversation]`. Short lines inside a run join it.
  - The filter decides, so a false positive drops a novel line. It throws past capacity; runs peak around 640
    distinct lines.
  - An exact shadow set only counts false positives for the stats: 0 in every run.
- **Result:** 330–520 characters removed per run on DeepSeek, more once re-sends are counted.
- **Risk:** in 3 of the 4 runs `waveform` newly got wrong, line-dedup had collapsed a re-read of a file the
  preview had shown in full. Other runs with the same collapse were right, so this is not established as the cause.

### table-sketch (Count-Min TopK): shipped

- **Idea:** baseball's `schedule.csv` (4–5k tokens) was read whole in every run, re-sent 3–8 times, and then processed
  with Python anyway.
- **Design:**
  - A whole-file `read` of a delimited table with 60+ rows becomes the header, the first 10 rows, each column's top 3
    values with approximate counts, and a note to use code or `read` with offset/limit for the rest.
  - The top values come from bloom-filters' TopK, which counts with a Count-Min sketch (error rate 0.001, accuracy
    0.99). Count-Min only over-counts.
  - Files the agent wrote itself and explicit offset/limit reads are left alone.
- **Dropped part:** HyperLogLog distinct counts. bloom-filters 3.0.4's HyperLogLog has no small-range correction and
  reported about 1/3 of the true count on columns with few distinct values.

### output-cap (seeded sampling): shipped

- **Idea:** a long bash result is re-sent on every later call. On Qwen, a single 21.9k-token dump re-sent 11 times was
  12% of all input.
- **Design:**
  - Bash results over 8,000 characters keep the first 40 lines, the last 20, and 20 middle lines sampled uniformly
    without replacement.
  - The sample comes from a Mersenne Twister seeded by the output's SHA-256, so the same output always gives the same
    sample.
  - The full text goes to dsh's spill store, and the result names where to read it.
- **Result:** it fired in 2 of 195 DeepSeek runs. Harmless, and it bounds the worst case.

### path-relativize and the bash `description` trim: shipped

- **path-relativize:** absolute working-directory paths were about 7% of input on DeepSeek. Read, write, read_image
  and edit result headers now show relative paths, and so does workspace-preview with `relativePaths: true`. The
  runtime-context line is hard-coded in dsh, so it stays absolute.
- **schema-trim:** `dropParams` is now per tool, and `bash: [description]` drops bash's required `description`. dsh
  validates arguments against the registered schema, so a model that never saw the field would fail every call.
  schema-trim therefore fills `n/a` when the call omits it. That fill breaks dsh's documented `tools/execute`
  contract; the e2e tests guard it.

### Not shipped

- **minhash-collapse (MinHash LSH):** collapses 4-line chunks with exact Jaccard ≥ 0.9 to an earlier chunk.
  - The design review found the first version nondeterministic: lodash random seeded its hash functions. It now
    seeds them with a PRNG and decides on exact Jaccard; LSH only proposes candidates.
  - It removed 18 characters per run. Near-duplicate outputs differ in exactly the numbers the model checks.
- **prefix-order:** moves the hints and skill ahead of the per-run task and runtime context, and writes the skill's
  base directory under `~`, so those tokens are cached across runs. The token count doesn't change, only the
  uncached/cached split. Alibaba's smallest cache hit (about 2.2k tokens) is above the shared prefix, so Qwen could
  not show it.
- **hints2:** don't re-read previewed files; keep reused code in a `.py` file; keep the output format's tags. Qwen was
  more accurate (44 vs 36) but used 40% more input, because it wrote and re-ran script files.
- **reasoning trim:** prior reasoning is 11–22% of input. dsh gives plugins no way to edit the outgoing request:
  `llm/stream` receives a frozen request and `agent/request` is deprecated.

## 4. The verdict (DeepSeek flash, 3 trials)

| Harness | Right | Input/run | Total tokens/run | Calls | $/run | Δ input vs dsh | Δ cost vs dsh |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh | 94.9% | 40,838 | 44,404 | 5.7 | 0.00562 | | |
| waveform-final | 94.4% | 20,385 | 23,623 | 4.3 | 0.00502 | −50.1% | −10.7% |
| waveform-final-wp | 95.4% | 19,945 | 23,253 | 3.5 | 0.00502 | −51.2% | −10.6% |
| waveform-final-wp-prob | 94.9% | 17,767 | 20,948 | 3.5 | 0.00475 | −56.5% [−63.7, −48.8] | −15.5% [−23.1, −7.2] |
| **waveform** | 92.8% | **16,561** | **19,643** | **3.3** | **0.00464** | **−59.4% [−66.5, −52.4]** | **−17.5% [−25.0, −10.0]** |

- **Against `waveform-final-wp`:** `-opt` is −17% in total and −16% median per case. `-prob` is −11% in total.
- **Wall time** for `-prob` and `-opt` is about 50% higher. That is the provider: generation took 17 s per run in the
  evening sweep against 7 s in the afternoon, for the same output. The plugins add about 8 ms per run.
- **Accuracy:** `-opt` lost 2 of 15 on degree-audit and grocery, and dependency-order was 10/15 against 13/15 for
  `dsh`. All the new failures are arithmetic or ordering mistakes in the answer.

## 5. Bugs found along the way

- **Every `waveform` bash call failed** in the first sweep ("no sandbox backend is usable"). The benchmark set
  `DSH_PERMISSION_MODE` only for `dsh`. After the fix in nanoagent `benchmark/harnesses.py`, about 95 runs were redone;
  the broken ones are in `traces/excluded-broken-bash/`.
- **line-dedup's first Bloom filter** used fixed bits and hashes, so false positives grew with run length: 409 per 1000
  novel lines after 20k remembered. It is now sized for a capacity and error rate.
- **output-cap first wrote its files into the task workspace,** which the verifiers inspect. It now uses the spill
  store.
