# DeepSeek Harness (dsh) architecture and the token-opt plugins

This document explains how `@deepseek-ai/dsh` 0.2.2-rc.1 builds a model request and spends tokens, and where our `token-opt` plugins hook in. It is for teammates taking over the work and for graders. Paths are relative to the repository root (`packages/...`, `vendor/cordis/src/...`, `token-opt/...`). The release's source is this repository, so every claim about dsh below was checked in code. Numbers marked "measured" come from our trace analyses (DeepSeek flash through OpenRouter, provider Nebius/vLLM), not from dsh.

## 1. How a run works

### Plugins and load order

dsh is a tree of [cordis](../../vendor/cordis/src) plugins. `--patch <file>` is a YAML list of loader patches; an `insert:` entry adds a plugin by `id`, `name` (a file path, turned into a file URL, `packages/boot/app-boot/src/index.ts:506-560`) and `config`. A missing or unparsable patch file fails at boot.

A cordis plugin exports `apply(ctx, config)` and an `inject` list of service names. A plugin starts only when every injected service exists (`vendor/cordis/src/registry.ts:300-330`). So **load order follows service availability, not patch order**. That is why several plugins defer listener registration (section 4).

Plugins talk to dsh through events. A *waterfall* event (`ctx.on(name, (args, next) => ...)`) is an onion: each listener may run code before `await next()`, after it, or instead of it. Listeners run outermost-first in registration order, and `{ prepend: true }` registers outermost. `ctx.once` removes itself after the first call.

### The agent loop

One model call is one *step*; steps repeat until the model answers without tool calls (`packages/core/agent-loop/src/agent.ts:327` `turn`, `:435` `step`).

```mermaid
flowchart TD
  A[inbox: user task] --> B["preStep: tools.resolve, systemPrompt.assemble"]
  B --> C["waterfall agent/pre-step"]
  C --> D["core: claimed messages plus runtime-context message"]
  C --> E["listeners append or reorder new messages"]
  E --> F["step: commit system and new messages to the session log"]
  F --> G["buildRequest: session.deriveMessages, frozen"]
  G --> H["waterfall llm/stream, then provider adapter"]
  H --> I{"tool calls?"}
  I -- no --> J[turn ends]
  I -- yes --> K["tools pipeline"]
  K --> L["tool result committed, next step"]
  L --> B
```

Details that matter for tokens:

- **`agent/pre-step`** (`agent.ts:283-317`). The innermost handler returns the claimed inbox messages plus the runtime-context message. Listeners may add, remove or reorder *these new messages*. dsh then appends them to the session log, so they are persisted and repeated in every later request.
- **The request** is `session.deriveMessages()` from the log, deep-frozen (`agent.ts:656-745`). Nothing rewrites history between steps.
- **`llm/stream`** (`packages/llm/llm/src/index.ts:75`) receives that frozen request; the docs say listeners "read it, never rewrite it". `agent/request` can only change call config, never messages, and is `@deprecated` (`packages/core/agent/src/runtime-types.ts:373`).
- **Tools pipeline** (`packages/core/tools/src/pipeline.ts`): `prepare` (validate arguments) → `tools/pre-execute` waterfall (policy; `:199`) → approval for an `ask` decision (`:422`) → `tools/execute` waterfall around the tool body (`:299`; wrappers "may change only `exec.signal`", `events.ts:21`) → `tools/post-execute` waterfall (`:486`). Post-execute listeners return the content the model will see, so it is the natural place to rewrite a *new* tool result before it is committed.

### System prompt, tool list, runtime context

`SystemPrompt.assemble` (`packages/core/system-prompt/src/index.ts:621-699`) collects ordered sections (one per tool family, such as `tool:bash`), variables, and tool schemas from providers (schemas are `structuredClone`d). It then runs the `system-prompt/assemble` waterfall over sections and contexts. The waterfall cannot change tools: `assemble` restores its own `tools` afterwards. The system prompt becomes the first `system/message` in the log.

The **runtime-context message** is a user message built from the assembly's contexts. One of them is the working directory line, `Current working directory: "<absolute path>".`, hard-coded in `packages/session/working-directory/src/index.ts:173`.

### Skills

`tool-skill` (`packages/skill/tool-skill/src/index.ts`) does three things. It publishes a *catalog* message (names and short descriptions) in a pre-step listener on every step until persisted. It registers a `skill` tool that returns the full body, rendered as a `<skill_content>` block that includes the skill's base directory. And when the user types `/<name>`, it injects that same `<skill_content>` block as a user message. Without intervention a run therefore costs a catalog, a `skill` call (one extra step and request), and the body.

### Tool results

`read` and `write` print an envelope: `<path>P</path>`, `<type>file</type>`, `<content>` with `N: line` rows, a footer, `</content>` (`packages/fs/tool-fs/src/read-render.ts:165`, `write.ts:38`). `bash` renders stdout, a marked stderr section and exit markers (`packages/shell/tool-bash/src/render.ts`). It keeps only the tail of a long stream and appends `[output truncated; full output: <spill path>]` (`render.ts:14`) after writing the complete stream to a spill file. `bash` also requires a `description` string and rejects an empty one (`packages/shell/tool-bash/src/index.ts:77`).

## 2. What a request looks like and where tokens go

On the wire, in order: **system prompt → tool schemas → messages**. Measured facts:

| Fact | Value |
| --- | --- |
| Prompt cache | prefix-based, 128-token blocks, shared across runs |
| Price per M tokens | cached input $0.006, uncached input $0.30 (50x), output $1.20 |
| Baseline dsh | 40.8k input tokens and 5.7 model calls per run |
| Baseline cost split | about 76% output, 20% uncached input, 4% cached input |
| Prior reasoning | re-sent as `reasoning_details`, about 11-19% of input |

Consequences:

1. Only a byte-identical *prefix* is cached. The first byte that differs from any earlier request ends the cached region, and everything after it is billed at the uncached rate.
2. System prompt and tool list are the same in every run, so they are cached. In our best stack the first request's messages are `[system, user task, runtime context (absolute cwd), run hints, skill content (per-run random base dir), workspace preview]`. The task differs per run, so **nothing after system + tools is shared across runs**. Savings from message content therefore come from sending *fewer* tokens, not from caching them.
3. Output is the largest cost, and we cannot rewrite what the model generates. We can reduce it only indirectly: fewer steps (skill and workspace preloading), terser final replies (run hints), and fewer parameters to emit (schema trim).
4. History is re-sent on every step, so a token inserted early is paid for on every later call; compacting at insertion pays most.

```mermaid
flowchart LR
  subgraph shared["Identical in every run: cache hits"]
    S[system prompt]
    T[tool schemas]
  end
  subgraph perrun["Differs per run: uncached"]
    U[user task]
    R[runtime context, cwd]
    H[run hints]
    K["skill content, random base dir"]
    W[workspace preview]
    M["assistant and tool results, reasoning_details"]
  end
  S --> T --> U --> R --> H --> K --> W --> M
```

## 3. The cache-safety rule

Two rules shaped every plugin.

**Rewrite only content as it is inserted, never earlier history.** A new tool result (`tools/post-execute`) or a message added on an agent's first step (`agent/pre-step`) is rewritten *before* dsh commits it. From then on it is part of the log and repeats byte for byte. Rewriting something already sent would change a prefix the provider may have cached and turn cheap tokens into expensive ones.

**Keep the system prompt and tool list identical in every run.** The tool block sits before all messages. If it varies per run, the cache is lost from that point on. `tool-select` (per-query random-hyperplane LSH) offered fewer tools and fewer tokens but changed the tool list per query, so uncached input rose and cost went up despite the smaller request. `tool-allowlist` and `schema-trim` instead choose one fixed list and apply it to every run.

## 4. The plugins

Each plugin is `plugins/<name>/index.ts` (dsh wiring) plus `core.ts` (pure logic, replayable offline). Shared helpers are in `token-opt/shared/` (`config.ts` validates config and rejects unknown keys; `result.ts` has `isModelFacing`, `resultText`, `withText`, `perSession`; `inject.ts` has `appendOnFirstStep`, which prepends an `agent/pre-step` listener that appends messages once per agent). The final stack is `dshx-final-opt` (a nanoagent harness config using these plugin bundles).

### Final stack, request shape (fixed across runs)

| Plugin | Hook | What it changes and why |
| --- | --- | --- |
| `tool-allowlist` (`allow: [bash, read, write, skill, read_image]`) | `agent/inbox/inserted` calls `tools.restrict({deny})`; `system-prompt/assemble` drops sections of denied tools; `agent/pre-step` rethrows a planning failure | Removes unused tool schemas and their prompt sections. One fixed list keeps the prefix cacheable. Emit-listener errors are swallowed by dsh, hence the rethrow in the pre-step. |
| `skill-preload` (`maxSkills: 1`, `dropCatalog: true`) | `agent/pre-step`, `session/event` | Injects the skill body as `<skill_content>`, rendered by the `skill` tool's own renderer, and strips the catalog. Saves the `skill` round trip and the catalog. Logs `repeat-skill-call` if the model calls the tool anyway. |
| `schema-trim` (`dropParams: {'*': [sandbox_permissions, justification], bash: [description]}`) | wraps `SystemPrompt.assemble`; `tools/execute` | Drops escalation-only parameters, and bash's `description`, from the schemas the model sees, only while the approval policy is `never`. See the contract note below. |
| `run-hints` (three one-line hints) | `agent/pre-step` (via `appendOnFirstStep`) | One user message after the runtime context: no `/tmp`, use relative paths, reply with only what the skill asks for. It steers output length and avoids failed commands. It is the same text in every run. |
| `workspace-preview` (`maxDepth 2`, `maxEntries 60`, `maxFileBytes 4096`, `maxTotalBytes 12288`, `relativePaths: true`) | `agent/pre-step` | Lists the working directory and inlines small files in `read` format, and records each via `fs/observed` so `edit` accepts them without another read. This removes early `ls` and `read` steps. `relativePaths` avoids per-run absolute paths. |
| `path-relativize` | `tools/post-execute` | Turns the absolute cwd prefix in the `<path>` of new `read`, `write`, `read_image` and `edit` results into a relative path. The tools resolve relative paths, so the model can reuse them. |

`schema-trim` and the `description` fill: bash's own validation requires `description`, so a model that never saw it would fail every call. A `tools/execute` listener fills a missing required string with `n/a` by replacing `exec.arguments` on the live execution object (`schema-trim/index.ts:55-62`). That **breaks the documented contract** that `tools/execute` wrappers change only `exec.signal` (`packages/core/tools/src/events.ts:21`). The e2e test fails loudly if dsh ever freezes the object.

### Final stack, result rewriting (probabilistic)

All three use `tools/post-execute`, rewrite only the result being inserted, and write a JSON stats line per decision.

| Plugin | Rewrites | Structure |
| --- | --- | --- |
| `table-sketch` | A whole-file `read` of a delimited table (at least `minRows` 60 data rows, no quotes, consistent field count, not a file the agent wrote) becomes header, first `headRows` 10 rows, and a per-column top-`topK` 3 summary with approximate counts | Count-Min sketch (`TopK` from `bloom-filters`) |
| `line-dedup` | Runs of lines the model has already been sent (in any earlier message or result) become `[lines A-B already shown earlier in this conversation]` | Bloom filter |
| `output-cap` | A successful `bash` result over `maxChars` 8000 keeps `headLines` 40 first, `tailLines` 20 last and `sampleLines` 20 sampled from the middle, with omitted-line markers. The full text is saved via `ctx.spillStore` and the locator is named in the last line. bash's own spill note is kept | Seeded uniform sample |

### The three probabilistic structures

| | Bloom filter (`line-dedup`) | Count-Min TopK (`table-sketch`) | Seeded sample (`output-cap`) |
| --- | --- | --- | --- |
| Parameters as configured | `capacity` 20000 distinct lines, `errorRate` 1e-6, `minLineChars` 16, `minRunChars` 32 | `topK` 3, `topErrorRate` 0.001, `topAccuracy` 0.99 | `sampleLines` 20, seed is the first 32 bits of SHA-256 of the output text, PRNG is `mersenne` from `pure-rand` |
| Error behaviour | One-sided: no false negatives. A false positive treats a novel line as already shown and collapses it (the filter decides). Sizing: at `capacity` items the false-positive rate is `errorRate`; fewer items give less. Adding more than `capacity` distinct lines throws rather than silently degrade | One-sided: estimates never fall below the true count, and exceed it by at most about `topErrorRate` times the row count with probability `topAccuracy`. For tables of a few thousand rows this is within a count or two | Each middle line gets a PRNG key; the 20 smallest keys are kept. That is a uniform sample without replacement. The same output always gives the same sample |
| Why here | A session sees repeated lines (re-reads, repeated command output). Membership is the only question and the data is tiny. A false positive at 1e-6 costs one line | Summarising columns of a table the model rarely needs row by row; frequent values are what a head-only view misses | A head and tail miss the middle; a uniform sample gives representative coverage; determinism keeps runs reproducible and comparable |

Notes: the Bloom filter is `BloomFilter.create(capacity, errorRate)` from `bloom-filters`, so about 29 bits per line and 20 hash functions at these settings (library formulas). An optional exact shadow `Set` only counts false positives for the stats; it never changes a decision. The filter is seeded from `session.deriveMessages()` text blocks and tool-call arguments, so it reflects what was actually sent. `table-sketch` does not report distinct counts because `bloom-filters` 3.0.4's HyperLogLog undercounts small cardinalities by 2-3x (comment in `table-sketch/core.ts`). `output-cap` is a keyed selection, not a streaming reservoir; the distribution is the same when the whole output is in memory.

### Listener-order constraints

Cordis loads plugins by service availability, so registration order is not patch order. Plugins that need a position therefore register late with `{ prepend: true }`, inside `ctx.once` (README "Listener order").

`tools/post-execute`, outermost (works last) to innermost (works first):

1. `minhash-collapse` (registered at the first `agent/pre-step`).
2. `line-dedup` (registered at the first `agent/inbox/inserted`). It must see a `read` after `table-sketch` rewrote it, because its markers would break the numbered lines `table-sketch` parses.
3. Everything registered in `apply` (`table-sketch`, `output-cap`, `path-relativize`, `dedup-*`, `hashline`) in load order; none reads another's output.

`agent/pre-step`, outermost to innermost: `prefix-order` (when used), then `skill-preload`, `run-hints`, `workspace-preview` (each awaits `next()` and appends, so the last loaded appends last), then `tool-allowlist`'s rethrow. `skill-preload` sits outside `tool-skill`'s catalog listener so it can strip the catalog after it is added. Each decides once per agent, because dsh persists what a pre-step returns.

### Candidates not in the final stack

| Plugin | Hook | Idea |
| --- | --- | --- |
| `prefix-order` | `agent/pre-step` | Puts messages identical across runs (hints, skill content) before per-run ones (task, runtime context, preview) so more of the request is shared, and replaces the home directory in the skill's base-directory line with `~`. It only reorders new messages on the first step, which respects section 3. |
| `minhash-collapse` (`chunkLines 4`, `threshold 0.9`, `numHashes 64`, `rows 4`, `seed 1`) | `tools/post-execute` | Collapses 4-line chunks that are near duplicates of an earlier chunk. A MinHash LSH (hash functions from a seeded PRNG, not `Math.random`) proposes candidates; the exact Jaccard similarity of word 3-shingles decides, so output is deterministic. Skips chunks that already hold a `line-dedup` marker. |

### Negative results (measured, did not pay)

| Plugin | Idea | Note |
| --- | --- | --- |
| `dedup-exact` | Replace a result identical to an earlier one with a reference; Bloom filter in front of an exact index | Offline benchmark (`token-opt/bench/results/offline.md`): 1 exact duplicate in 354 real results, and the Bloom variant was more than 10x slower per lookup than a plain `Map` with no benefit at this scale. |
| `dedup-minhash` | Replace shared runs of lines by reference using MinHash candidates plus exact line comparison | Did not pay. See its `core.ts`. |
| `tool-select` | Offer only the top-k tools per query via random-hyperplane LSH, plus a `find_tools` escape hatch | Fewer tokens but a per-run tool list defeats the cache (section 3); cost rose. |
| `hashline` | Tag `read` lines with `N#hash` and add a `hashline_edit` tool | Did not pay. See its `index.ts` for the design. |

## 5. Limits we found

- **Plugins cannot rewrite the outgoing request.** `llm/stream` gets a frozen request; `agent/request` is deprecated and cannot touch messages; `agent/pre-step` only returns *new* messages. So old reasoning (`reasoning_details`, 11-19% of input) cannot be trimmed from a plugin. Doing it would need a change in dsh core, and would also alter cached prefixes.
- **`schema-trim`'s argument fill breaks the `tools/execute` contract** (above). It is a deliberate, tested violation.
- **The working-directory line is hard-coded** in `packages/session/working-directory/src/index.ts:173`, in the runtime-context message that precedes everything we inject. It carries the per-run absolute cwd, so the message cannot be shared across runs and no plugin can change its text from outside. `prefix-order` can move shared messages ahead of it but cannot make it shared.
- **Skill content carries a per-run base directory** in the final stack, so it is not shared across runs. `prefix-order` rewrites the home-directory part of that line to `~`; its header comment says this makes the block identical across runs, which we did not re-measure here.
- **Approximation can hide information**: a falsely collapsed line (Bloom) or a sample that misses the key line. `output-cap` keeps the full text in the spill store, and `table-sketch` tells the model how to see every row.

## 6. Where to change things

| Goal | File |
| --- | --- |
| Change which tools are offered | `token-opt/plugins/tool-allowlist/core.ts` (`SECTION_TOOLS` maps sections to tools), config `allow` |
| Drop or keep tool parameters | `token-opt/plugins/schema-trim/core.ts`, config `dropParams` |
| Change the hints or first-step messages | `token-opt/plugins/run-hints/`, `token-opt/shared/inject.ts` |
| Change what the workspace preview inlines | `token-opt/plugins/workspace-preview/core.ts` |
| Tune Bloom capacity or error rate | `token-opt/plugins/line-dedup/core.ts` (`parseConfig`) |
| Tune table summaries | `token-opt/plugins/table-sketch/core.ts` |
| Tune bash output caps or sampling | `token-opt/plugins/output-cap/core.ts` |
| Add a plugin or change listener order | `token-opt/README.md` "Listener order", the plugin's `index.ts` |
| Change a plugin's stats output | `token-opt/shared/stats.ts` |
| Change the per-run working-directory line | `packages/session/working-directory/src/index.ts:173` (core change, not a plugin) |
| Change what the request contains | `packages/core/agent-loop/src/agent.ts:283` (pre-step), `:656` (`buildRequest`) |
| Change how skills reach the model | `packages/skill/tool-skill/src/index.ts` |
| Compose the stack for a benchmark run | the harness's patch file (`dsh_patch` in the nanoagent harness yaml) |
