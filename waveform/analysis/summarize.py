# Each harness against a reference harness on one model, paired by (task, case), from traces/index.csv. A case's
# trials are averaged first; the 95% interval is a bootstrap over cases of the change in the metric's total.
#
#   python3 analysis/summarize.py                                   # DeepSeek flash, against dsh
#   python3 analysis/summarize.py qwen_qwen3.7-flash waveform-final-wp  # a model, a reference harness
import csv, random, statistics, sys
from pathlib import Path

MODEL = sys.argv[1] if len(sys.argv) > 1 else "deepseek_deepseek-v4.1-flash-1017"
REF = sys.argv[2] if len(sys.argv) > 2 else "dsh"
INDEX = Path(__file__).resolve().parent.parent / "traces" / "index.csv"
METRICS = ("correct", "input", "uncached", "output", "model_calls", "seconds", "cost_usd")

trials: dict[str, dict[tuple[str, str], list[dict[str, float]]]] = {}
for row in csv.DictReader(open(INDEX)):
    if row["group"] != "runs" or row["model"] != MODEL or row["status"] != "ok":
        continue
    run = {m: float(row[m]) for m in ("correct", "input", "output", "model_calls", "seconds", "cost_usd")}
    run["uncached"] = float(row["input"]) - float(row["cached_input"])
    trials.setdefault(row["harness"], {}).setdefault((row["task"], row["case"]), []).append(run)
cases = {h: {k: {m: statistics.mean(t[m] for t in ts) for m in METRICS} for k, ts in cs.items()} for h, cs in trials.items()}
if REF not in cases:
    sys.exit(f"no runs of {REF} on {MODEL} in {INDEX}")
ref = cases[REF]


def interval(h: str, keys: list[tuple[str, str]], metric: str) -> tuple[float, float]:
    rng = random.Random(0)
    changes = []
    for _ in range(2000):
        sample = rng.choices(keys, k=len(keys))
        base = sum(ref[k][metric] for k in sample)
        changes.append((sum(cases[h][k][metric] for k in sample) - base) / base)
    changes.sort()
    return changes[50], changes[1949]


print(f"{MODEL}, against {REF}; changes in totals over the cases both ran, 95% bootstrap intervals")
print(f"{'harness':24s} {'cases':>5s} {'trials':>6s} {'right':>6s} {'input':>10s} {'Δinput':>8s} {'interval':>17s} "
      f"{'Δuncached':>9s} {'Δoutput':>8s} {'Δcalls':>7s} {'Δsec':>7s} {'Δcost':>7s} {'interval':>17s}")
for h in sorted(cases, key=lambda h: (h != REF, h)):
    keys = sorted(set(cases[h]) & set(ref))
    total = {m: sum(cases[h][k][m] for k in keys) for m in METRICS}
    base = {m: sum(ref[k][m] for k in keys) for m in METRICS}
    change = {m: (total[m] - base[m]) / base[m] if base[m] else 0.0 for m in METRICS}
    n = max(len(ts) for ts in trials[h].values())
    lo, hi = interval(h, keys, "input") if h != REF else (0.0, 0.0)
    clo, chi = interval(h, keys, "cost_usd") if h != REF else (0.0, 0.0)
    print(f"{h:24s} {len(keys):5d} {n:6d} {total['correct']:6.1f} {total['input']:10.0f} {change['input']:+8.1%} "
          f"[{lo:+6.1%},{hi:+6.1%}] {change['uncached']:+9.1%} {change['output']:+8.1%} {change['model_calls']:+7.1%} "
          f"{change['seconds']:+7.1%} {change['cost_usd']:+7.1%} [{clo:+6.1%},{chi:+6.1%}]")
