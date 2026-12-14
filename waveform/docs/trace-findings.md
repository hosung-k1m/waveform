# What the traces showed

Four analyses of the recorded requests (`traces/runs/**/raw/model/*.request.json`) drove the plugin choices.

- **Token counts:** the DeepSeek-V3.2 tokenizer, which is within about 2–5% of the provider's `prompt_tokens`.
- **"× mult":** a part is counted once per request that re-sends it. Every message is re-sent on every later call of
  the run.

## 1. The prompt cache decides cost (DeepSeek flash, round 1)

Covers 585 runs (`dsh` and 8 variants × 65) and 3,242 requests.

- **Cost split of `dsh`:** output 75.8%, uncached input 20.1%, cached input 4.1%. Uncached input costs 50× cached
  ($0.30 against $0.006 per M).
- **The provider (Nebius, vLLM) caches by prefix:**
  - every cached count is a multiple of 128 tokens;
  - the order is system prompt, then tools, then messages;
  - the cache is shared across runs: every `dsh` step 1 read exactly 3,456 cached tokens, everything before the user
    prompt;
  - consecutive requests in a run are append-only (2,931 of 2,937).
- **Step 2 often lands on another replica:** with a short first message (under about 3,960 chars), step 2 lost the
  cache in 85% of runs, against 3 of 166 otherwise. That is why skill-preload and workspace-preview, which lengthen
  the first message, kept it.
- **Re-sent reasoning:** prior reasoning goes back as `reasoning_details`, about 11.4% of input, mostly cached.
- **Where the baseline's input goes:**

  | Part | Share of input |
  | --- | --- |
  | Tool schemas (17 tools) | 43.2% |
  | Re-sent reasoning | 11.4% |
  | Skill content | 8.0% |
  | Bash call arguments | 7.9% |
  | Bash results | 7.4% |
  | Read results | 7.4% |
  | System prompt | 4.9% |
  | Runtime context | 2.7% |
  | Skill catalog | 2.6% |

  - **Never-used tools** cost 1,523 tokens per request.
  - **Bash's escalation parameters** are about 330 of its 557 schema tokens.
  - **The system prompt** spends 63% of its words on tools the tasks never use.
- **Why the round-1 variants moved cost:**
  - **tool-select** sent 40 distinct tool lists and 15 distinct system prompts across 65 runs, so step 1 lost the
    cache; cost was +24.7%. Its LSH also mostly picked irrelevant tools (todo_write in 49 of 65).
  - **schema-trim** applied one consistent tool list, but its replicas were cold, holding only dsh-shaped prefixes.
    The +21% output came from a few heavy-reasoning cases. This is noise: the near no-op dedup-exact differs from dsh
    by 27% median per-case output.
  - **hashline** rewrote the system prompt at char 306, so 0 tokens were cached on unwarmed replicas; read results
    grew 19%.
- **Avoidable output:**
  - **No `/tmp`:** it doesn't exist in the sandbox; 20 failed bash calls cost 11.7k output tokens (5%).
  - **Prose after the answer:** about 13k tokens of final-reply prose beyond the `<answer>` block, which is all the
    verifier reads.
  - **Retyped paths:** the 112-token absolute workspace path, retyped in arguments, cost 8.2k output tokens.
- **Wrong answers:** none attributable to a plugin. The same cases fail across unrelated variants; dinner-plan 003 is
  wrong under 8 of 9 harnesses.

These led to tool-allowlist, run-hints, `dropCatalog`, and the rule never to vary the system prompt or tool list per
run or task.

## 2. What was left in `waveform-final-wp` (DeepSeek flash)

Covers 195 runs and 688 requests: 3.89M prompt tokens, 19.9k per run, 84% cached.

| Part | Share of input | Re-sent (×) |
| --- | --- | --- |
| Re-sent reasoning | 18.9% | 2.6 |
| Tool schemas (5 tools) | 16.2% | 3.5 |
| Skill content | 11.8% | 3.5 |
| Bash call arguments | 11.8% | 3.0 |
| Bash results | 11.5% | 3.7 |
| Read results | 8.4% | 2.9 |
| Workspace preview | 7.0% | 3.1 |
| Runtime context | 3.6% | 3.5 |

- **Exact line redundancy:** tool-result lines already sent earlier in the run.
  - They were 4.0% of input × mult (3.3% at an 8-character minimum, 2.8% at 16).
  - 74 of 113 reads were over 80% redundant: 78 reads fetched a file the preview had already shown in full (`dsh`: 3
    of 172).
  - A Bloom filter of 8 KiB with k = 7 had 0 false positives in replay; the most distinct lines in any run was 638.
  - This led to **line-dedup**.
- **Large outputs:**
  - The 45 results over 1,000 tokens are 51% of tool-result input × mult.
  - 17 of the 18 over 3,000 tokens are baseball's `schedule.csv` (4–5k tokens, re-sent 3–8 times). Every baseball run
    then processed it with Python anyway.
  - This led to **table-sketch** (about 5% of input in replay).
- **Near-duplicate chunks** (Jaccard on word 3-shingles, beyond exact lines): 0.3% at J ≥ 0.9 and 1.9% at J ≥ 0.7.
  The higher figure is lossy and mostly tetris boards that differ only in numbers. This led to **minhash-collapse**,
  which later saved almost nothing.
- **Cross-run redundancy:**
  - Lines seen in an earlier run of the same case are the task data itself, which can't be dropped.
  - Task-independent boilerplate is 0.08%.
  - A 2,048 × 4 Count-Min sketch was too small and falsely flagged 40k tokens.
  - Nothing is worth learning across runs.
- **Reasoning:** exact and near-duplicate repeats are under 0.2%. Keeping only the latest turn's reasoning would save
  11.5%, but plugins can't edit the outgoing request.
- **Absolute paths:** 7.2% of input. The harness writes 5.0% of it; this led to **path-relativize**.
- **Step-1 caching:** run-specific text starts at about token 1,029. The runtime context precedes the skill, and the
  skill block names a random per-run directory. This led to **prefix-order**.

## 3. Qwen 3.7 flash behaves differently (screening model)

Covers 87 runs (dsh and waveform-final-wp) on 41 shared cases.

- **Input per run:** dsh 78.8k, waveform-final-wp 48.6k (−38%). Calls per run have a median of 2 but run up to 19. The 7
  runs with 10 or more calls carry 65% of input.
- **Where Qwen's input goes:** about 60% is the model's own scripts, their output and its reasoning:
  - bash results 21.1% (×7.5);
  - bash arguments 17.2%;
  - re-sent reasoning 22.2%.
- **The cache is weaker on Alibaba:**
  - 65–72% cached;
  - 28% of requests lose their prefix;
  - the smallest cache hit seen is 2,240 tokens, so a shared prefix under that never caches.
- **Qwen-specific waste:**
  - scripts re-sent whole each step (41% of their lines repeat);
  - one 21.9k-token bash dump re-sent 11 times, 12% of all input, which led to **output-cap**;
  - missing bash `description` arguments, 5 failures each forcing a retry, which led to the **description trim**;
  - `/tmp` writes despite the hint.
- **Plugin-caused failures:** one. The answer-only hint led Qwen to drop the `<answer>` tags in grocery 003. Qwen's
  other new failures were hand calculations in runs that ran no code: with code it was right 17/18 times, without
  8/23.

## 4. The final stack's new failures (DeepSeek flash)

- **Trigger:** `waveform` lost 2 of 15 on degree-audit and on grocery.
- **What line-dedup did:** in 3 of the 4 newly wrong runs it had collapsed a whole re-read of a file the preview
  showed (e.g. `requirements.txt`, lines 1-45). The model then had to use the preview's copy.
- **Not causal:** the answers were wrong in arithmetic (`Credits: 127` for 130, a $47.90 total for $45.30), and other
  runs with the same collapse were right. With this few runs the effect can't be separated from noise.
