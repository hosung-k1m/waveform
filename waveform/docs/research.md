# Related work we checked

We searched arXiv and the web, in December 2026, for probabilistic data structures applied to agent prompts, and for
harness token reduction in general. The searches were run by research agents.

- **Verified** means the arXiv abstract page was opened.
- **Snippet** means only a search summary was seen. Treat those as leads, not citations.

**No paper we found applies a Bloom filter, Count-Min sketch, MinHash or LSH to cut the tokens an agent harness sends
and measures the saving.** Our probabilistic plugins are adaptations, not reproductions.

## Where each plugin's idea came from

The ideas came from three places: the four methods of our course abstract, which rest on classic probabilistic data
structures and one blog post; our own trace analyses ([trace-findings.md](trace-findings.md)); and the related work
below, which we searched after the plugins were built, so it supports or explains them more than it inspired them.
Bracketed numbers are the classic references at the end.

| Plugin | Where the idea came from | The technique it uses | Related work below | Outcome |
| --- | --- | --- | --- | --- |
| `dedup-minhash` | Abstract method 1: find overlapping tool results with MinHash, verify by exact comparison, send shared text once | MinHash [2] for candidates, LSH banding [3, 7], exact line comparison | Merlin, byte-exact dedup in RAG, Harness-1 | negative: almost no near-duplicate results |
| `minhash-collapse` | A second try at method 1, on 4-line chunks instead of whole results | MinHash LSH [2, 3, 7] with a seeded PRNG; exact Jaccard of word 3-shingles decides | same | not shipped: 18 chars per run |
| `dedup-exact` | Abstract method 2: a Bloom filter screen in front of an exact index | Bloom filter [1] | Merlin | negative: 1 duplicate in 354 results; the screen was slower than a hash map |
| `line-dedup` | Method 2 moved from whole results to lines, after the traces showed re-reads and repeated output repeat lines, not results | Bloom filter [1], 1e-6 error rate | CORVUS, sqz, Merlin | shipped |
| `tool-select` | Abstract method 3: approximate nearest-neighbour retrieval of tool descriptions | Random-hyperplane LSH [4] | MCP-Zero, RAG-MCP; Context Has a Price explains why it failed | negative: broke the prompt cache, cost +25% |
| `hashline` | Abstract method 4: line references paired with content hashes, checked by the harness before an edit | Short content hashes per line | Bölük's hashline post; nwyin's edit-bench, which found no clear winner | negative: the edit tool was never called |
| `table-sketch` | Traces: whole-file reads of tables were the biggest read results | Count-Min sketch top-k [5] (heavy hitters) | SWE-Pruner | shipped |
| `output-cap` | dsh's own pruner keeps only the tail of long output (the abstract names it); a sample also covers the middle | Seeded bottom-k sample [6], equivalent to a reservoir sample [8] of the whole output | | shipped; rarely fires |
| `tool-allowlist`, `schema-trim` | Traces: tool schemas were 43% of the baseline's input, and never-used tools 1,523 tokens per request | none | Cost Attribution of Compression Gateways | shipped: the largest saving |
| `skill-preload` | Traces: a run spends a model call fetching the skill it was asked to use | none | Cost-Inefficient Behaviors in Coding Agents | shipped |
| `workspace-preview` | Traces: the first steps were `ls` and `cat` of files a few hundred bytes long | none | | shipped |
| `run-hints` | Traces: failed `/tmp` commands, absolute paths and long final replies | none | | shipped |
| `path-relativize`, `prefix-order` | The cache rule: what is identical across runs should be identical byte for byte | none | Manus, Context Has a Price, Residency Is Not Enough | `path-relativize` shipped; `prefix-order` not |

The rule all the shipped plugins follow, rewrite only what is being inserted and keep the system prompt and tool list
the same in every run, came from our first trace analysis, where `tool-select` and `schema-trim` raised uncached input.
Context Has a Price and Residency Is Not Enough reach the same rule on larger studies.

## Closest to our probabilistic plugins

| Work | Structure | What it does | Reported effect | Status | Use to us |
| --- | --- | --- | --- | --- | --- |
| Merlin, arXiv 2605.09990 | Hash set (xxHash3) | Byte-exact dedup of repeated passages | 13.9% input reduction (low redundancy) to over 71% (high) | verified | Supports line- and chunk-level dedup; whole-result dedup found little |
| Byte-exact dedup in RAG, arXiv 2605.09611 | Exact chunk hashes; MinHash-LSH | Dedup of retrieved context | 0.16% (clean data) to 80% (multi-turn chat); MinHash caught about 5× more duplicates than exact on WildChat | verified; MinHash figure from a snippet | Savings depend on how redundant the stream is |
| CORVUS, arXiv 2607.22711 | none | Keeps file contents in context in sync instead of re-sending reads | Redundant reads −22–86% | snippet | The idea behind line-dedup's collapse of re-reads |
| sqz (GitHub, not academic) | SimHash, then a line diff; or a SHA-256 cache | Repeated tool output becomes a short reference | Claims 86% on repeated file reads | snippet | Same idea as line-dedup |
| Harness-1, arXiv 2606.02373 | MinHash-LSH | Drops duplicate chunks in a search agent | No token figure | snippet | |
| Hashline, Can Bölük, "I Improved 15 LLMs at Coding in One Afternoon. Only the Harness Changed." (blog) | Per-line content hashes | Edits address `line#hash` tags instead of reproducing old text | Reported better edit success across models | snippet | Source of abstract method 4 |
| edit-bench, nwyin, "Hashline vs Replace: Does the Edit Format Matter?" (DEV Community) | none | Independent benchmark of hashline against replace edits | No clear winner; depends on language and model | snippet | Consistent with our negative `hashline` result |

## Harness token reduction

| Work | Technique | Reported effect | Status | Use to us |
| --- | --- | --- | --- | --- |
| Context Has a Price, arXiv 2611.22238 | Adding and removing context under prefix caching (SWE-bench, 20k+ runs) | Removing old observations cut cost 19–36% without a cache discount, but raised it 38–116% with one | verified | Rewrite only at insertion; price cached tokens separately |
| Residency Is Not Enough, arXiv 2612.11419 | Survey of 19 harnesses; history stabilizer | Rewriting old tool output breaks the cache; batching rewrites cut prefill 40% | verified | Same rule |
| DMC-5, arXiv 2611.30412 | Append-only history, compressor model | Input −38.5–57.0%, cost −14.5–28.0% | verified | Too heavy for runs of 3–6 calls |
| SWE-Pruner, arXiv 2601.16746 | Learned skimmer prunes read results | −23–54% tokens; reads were 76% of tokens | snippet | Motivates trimming reads at insertion (table-sketch) |
| The Complexity Trap, arXiv 2508.21433 | Observation masking against LLM summaries | About half the cost, equal solve rate | snippet | Our runs are too short to have old observations |
| Cost Attribution of Compression Gateways, arXiv 2609.22114 | Tool-schema filtering against content compression | Schema filtering 21–57k tokens per turn, the only reliable lever | verified | Matches tool-allowlist and schema-trim |
| Cost-Inefficient Behaviors in Coding Agents, arXiv 2609.30725 | Measurement | Redundant retrieval and re-runs are up to 22.75% of cost; written skills cut cost up to 41.73% | verified | Matches skill-preload |
| MCP-Zero, RAG-MCP, TSCG and others | Tool retrieval and schema compression for large catalogs | 50–99% of tool tokens | snippet | Per-query selection breaks the cache; tool-select confirmed it |
| Do LLMs Benefit From Their Own Words?, arXiv 2602.24287 | Dropping prior assistant replies | Up to 10× less context, small quality loss on some models | snippet | Reasoning trim; blocked in dsh |
| Manus, "Context Engineering for AI Agents" (blog) | Stable prefix, append-only, deterministic serialization | | snippet | Matches our design rules |

## What it meant for us

1. **The prefix cache rewards an identical prompt.** A plugin may shrink the prompt but must not make it vary. It may
   rewrite only what it inserts.
2. **Removing fixed overhead pays most:** tool schemas, unused prompt sections, the skill catalog. Our stack's −50%
   came from there.
3. **Dedup pays only below result level.** Our measurement matched the papers: almost no whole results repeat. Lines
   do, especially re-reads of shown files.
4. **There was no published probabilistic method to copy.** We built line-dedup (Bloom), table-sketch (Count-Min) and
   output-cap (seeded sampling), and measured them ourselves.

## Classic references

1. B. H. Bloom. Space/time trade-offs in hash coding with allowable errors. *Communications of the ACM* 13(7), 1970.
2. A. Z. Broder. On the resemblance and containment of documents. *Compression and Complexity of Sequences*, 1997.
3. P. Indyk and R. Motwani. Approximate nearest neighbors: towards removing the curse of dimensionality. *STOC*, 1998.
4. M. S. Charikar. Similarity estimation techniques from rounding algorithms. *STOC*, 2002.
5. G. Cormode and S. Muthukrishnan. An improved data stream summary: the Count-Min sketch and its applications.
   *Journal of Algorithms* 55(1), 2005.
6. E. Cohen and H. Kaplan. Summarizing data using bottom-k sketches. *PODC*, 2007.
7. J. Leskovec, A. Rajaraman and J. D. Ullman. *Mining of Massive Datasets*, chapter 3 (MinHash and LSH banding).
8. J. S. Vitter. Random sampling with a reservoir. *ACM Transactions on Mathematical Software* 11(1), 1985.
