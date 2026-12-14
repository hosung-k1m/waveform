# Related work we checked

We searched arXiv and the web, in December 2026, for probabilistic data structures applied to agent prompts, and for
harness token reduction in general. The searches were run by research agents.

- **Verified** means the arXiv abstract page was opened.
- **Snippet** means only a search summary was seen. Treat those as leads, not citations.

**No paper we found applies a Bloom filter, Count-Min sketch, MinHash or LSH to cut the tokens an agent harness sends
and measures the saving.** Our probabilistic plugins are adaptations, not reproductions.

## Closest to our probabilistic plugins

| Work | Structure | What it does | Reported effect | Status | Use to us |
| --- | --- | --- | --- | --- | --- |
| Merlin, arXiv 2605.09990 | Hash set (xxHash3) | Byte-exact dedup of repeated passages | 13.9% input reduction (low redundancy) to over 71% (high) | verified | Supports line- and chunk-level dedup; whole-result dedup found little |
| Byte-exact dedup in RAG, arXiv 2605.09611 | Exact chunk hashes; MinHash-LSH | Dedup of retrieved context | 0.16% (clean data) to 80% (multi-turn chat); MinHash caught about 5× more duplicates than exact on WildChat | verified; MinHash figure from a snippet | Savings depend on how redundant the stream is |
| CORVUS, arXiv 2607.22711 | none | Keeps file contents in context in sync instead of re-sending reads | Redundant reads −22–86% | snippet | The idea behind line-dedup's collapse of re-reads |
| sqz (GitHub, not academic) | SimHash, then a line diff; or a SHA-256 cache | Repeated tool output becomes a short reference | Claims 86% on repeated file reads | snippet | Same idea as line-dedup |
| Harness-1, arXiv 2606.02373 | MinHash-LSH | Drops duplicate chunks in a search agent | No token figure | snippet | |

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
