#!/usr/bin/env python3
import argparse, json
from pathlib import Path
p=argparse.ArgumentParser(description='Compare broad-only, mixed and staged NNUE experiment reports without auto-promoting a winner.')
p.add_argument('--run', action='append', required=True, help='JSON report path; repeat for each challenger.')
p.add_argument('--report')
a=p.parse_args(); rows=[]
for raw in a.run:
    path=Path(raw); d=json.loads(path.read_text())
    rows.append({'path':str(path),'id':d.get('experiment_id') or d.get('id'),'executed':d.get('executed'),'status':d.get('status'),'training_budget':d.get('training_budget'),'metrics':d.get('metrics'),'checkpoint_sha256':d.get('checkpoint_sha256')})
ready=len(rows)>=3 and all(x['executed'] and x['checkpoint_sha256'] and x['metrics'] for x in rows)
report={'schema':1,'status':'review','comparable_evidence_ready':ready,'runs':rows,'requirements':['same architecture/features/export contract','same frozen validation/final tests','declared examples/optimizer steps/wall time/hardware','actual .nnue export and target-runtime smoke','equal-budget playing/non-regression evidence'],'note':'No automatic winner/promotion. If budgets differ, report results as non-comparable or extra-compute.'}
if a.report: Path(a.report).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
