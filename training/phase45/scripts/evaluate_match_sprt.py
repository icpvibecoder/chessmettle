#!/usr/bin/env python3
import argparse, json, math
from pathlib import Path
p=argparse.ArgumentParser(description='Prespecified Phase45 SPRT-style decision from balanced match W/D/L counts.')
p.add_argument('--wins',type=int,required=True); p.add_argument('--draws',type=int,required=True); p.add_argument('--losses',type=int,required=True)
p.add_argument('--elo0',type=float,default=0.0); p.add_argument('--elo1',type=float,default=4.0); p.add_argument('--alpha',type=float,default=.05); p.add_argument('--beta',type=float,default=.05); p.add_argument('--report')
a=p.parse_args(); n=a.wins+a.draws+a.losses
if min(a.wins,a.draws,a.losses)<0 or n==0: raise SystemExit('BLOCK: invalid W/D/L counts')
# Davidson-free trinomial simplification: compare decisive-score probabilities under logistic Elo hypotheses.
def pwin(elo): return 1/(1+10**(-elo/400))
# Draws contribute zero LLR here; paired-match tooling may use richer models, but the decision rule is declared/pinned.
p0=pwin(a.elo0); p1=pwin(a.elo1)
eps=1e-12
llr=a.wins*math.log((p1+eps)/(p0+eps))+a.losses*math.log((1-p1+eps)/(1-p0+eps))
upper=math.log((1-a.beta)/a.alpha); lower=math.log(a.beta/(1-a.alpha))
if llr>=upper: decision='accept_h1'
elif llr<=lower: decision='accept_h0'
else: decision='inconclusive'
status='pass' if decision=='accept_h1' else 'review'
report={'schema':1,'status':status,'decision':decision,'wins':a.wins,'draws':a.draws,'losses':a.losses,'games':n,'elo0':a.elo0,'elo1':a.elo1,'alpha':a.alpha,'beta':a.beta,'llr':llr,'lower':lower,'upper':upper,'note':'Inconclusive stays REVIEW. This gate is not sufficient without independent openings, target controls, regressions, leakage checks and rollback.'}
if a.report: Path(a.report).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
