#!/usr/bin/env python3
import argparse, json
from pathlib import Path
p=argparse.ArgumentParser(description="Mine verified failures/disagreements without replacing ordinary-position sampling.")
p.add_argument("--input",required=True); p.add_argument("--output",required=True); p.add_argument("--max-records",type=int,default=10000)
a=p.parse_args(); selected=[]
for line in Path(a.input).read_text().splitlines():
    if len(selected)>=a.max_records: break
    if not line.strip(): continue
    r=json.loads(line)
    tags=[]
    if r.get("provider_disagreement") is True: tags.append("provider_disagreement")
    shallow=r.get("shallow_score_cp"); deep=r.get("deep_score_cp")
    if isinstance(shallow,(int,float)) and isinstance(deep,(int,float)) and (shallow==0 or deep==0 or shallow*deep<0 or abs(deep-shallow)>=120): tags.append("shallow_deep_reversal")
    if r.get("verified_failure") is True: tags.append("verified_failure")
    if tags:
        r["phase45_mining_tags"]=tags; selected.append(r)
Path(a.output).write_text("".join(json.dumps(r,separators=(",",":"))+"\n" for r in selected))
print(json.dumps({"selected":len(selected),"status":"pass" if selected else "review","note":"Keep a separate ordinary-position sample and untouched test set; this file is not the whole training distribution."},indent=2))
