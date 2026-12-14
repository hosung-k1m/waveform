# Traces

Every benchmark run of this project, copied from nanoagent's `outputs/`: the baseline `dsh` and every `waveform-*`
variant, on the 13 team tasks (5 cases each), on DeepSeek V4.1 flash (`deepseek/deepseek-v4.1-flash-1017`, the model
for verdicts), Qwen 3.7 flash (`qwen/qwen3.7-flash`, screening) and the free Nemotron 3.5 Lightning (smoke tests).

Only `index.csv` and this file are in git. The run folders (about 2 GB) stay on the machine that made them; ask for
the archive, or regenerate them by running the benchmark (see `../docs/handoff.md`).

## Layout

```
traces/
  index.csv                         one row per run (below)
  runs/<model>/<harness>/<task>/case-<c>--<started-at>/
  excluded-broken-bash/...          runs made before a benchmark fix: every waveform bash call failed (not used)
  excluded-provider-error/...       runs that ended in a provider error (429, timeout, empty tool name; rerun)
```

Each run folder holds, slimmed from the benchmark's output (the workspace is dropped):

- `result.json`: the verdict (`result.check.correct`), tokens (`efficiency.tokens`: input, cached_input, output),
  `model_calls`, seconds, `cost_usd`.
- `transcript.json`: the conversation as the benchmark recorded it.
- `raw/model/NNN.request.json` (and responses): the exact request body of every model call. This is what the token
  counts are about.
- `raw/waveform/waveform/<plugin>.jsonl`: one JSON line per plugin action (`event`, `chars`, `newChars`, ...); waveform
  variants only.

## index.csv

`group, model, harness, harness_version, task, case, started_at, status, correct, input, cached_input, output,
model_calls, seconds, cost_usd, path`. `status` is `ok` for a run that finished with a verdict and `error` otherwise.
`harness_version` is `<npm dsh>+<fork commit>+<variant hash>`, so it names the plugin code a run used.

`../analysis/summarize.py` reads it to compare harnesses.
