#!/usr/bin/env python3
import argparse, json, math, statistics
from pathlib import Path
p=argparse.ArgumentParser(description="Paired equal-budget challenger evaluator.")
p.add_argument("--input", required=True, help="JSONL rows with baseline_score and challenger_score; higher is better.")
p.add_argument("--min-pairs", type=int, default=200)
a=p.parse_args()
d=[]
for line in Path(a.input).read_text().splitlines():
    if not line.strip(): continue
    r=json.loads(line)
    if isinstance(r.get("baseline_score"),(int,float)) and isinstance(r.get("challenger_score"),(int,float)):
        d.append(float(r["challenger_score"])-float(r["baseline_score"]))
mean=statistics.fmean(d) if d else None
se=(statistics.stdev(d)/math.sqrt(len(d))) if len(d)>1 else None
ci=None if se is None else [mean-1.96*se, mean+1.96*se]
status="pass" if len(d)>=a.min_pairs and ci is not None and ci[0]>0 else "review"
print(json.dumps({"pairs":len(d),"mean_delta":mean,"ci95":ci,"status":status,"note":"This statistical gate is necessary but not sufficient; regressions, suites, leakage and ablation must also pass."}, indent=2))
