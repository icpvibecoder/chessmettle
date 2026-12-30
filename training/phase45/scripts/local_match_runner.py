#!/usr/bin/env python3
import argparse, json, os, subprocess, sys
p=argparse.ArgumentParser(description='Local Phase45 match-runner adapter for SPSA. Requires an explicit user-reviewed command template; no public submission or paid provisioning.')
p.add_argument('--params-json',required=True); p.add_argument('--games',type=int,required=True); p.add_argument('--seed',type=int,required=True)
a=p.parse_args()
params=json.loads(a.params_json)
template=os.environ.get('PHASE45_MATCH_COMMAND')
if not template:
    raise SystemExit('BLOCK: set PHASE45_MATCH_COMMAND to a local reviewed command. It may reference {params_json}, {games}, {seed}.')
command=template.format(params_json=json.dumps(params),games=a.games,seed=a.seed)
proc=subprocess.run(command,shell=True,text=True,capture_output=True)
if proc.returncode!=0:
    print(proc.stdout); print(proc.stderr,file=sys.stderr); raise SystemExit(proc.returncode)
# The reviewed command must emit a final JSON line with score + games.
line=(proc.stdout.strip().splitlines() or [''])[-1]
try: result=json.loads(line)
except Exception as e: raise SystemExit(f'BLOCK: PHASE45_MATCH_COMMAND final line is not JSON: {e}')
if not isinstance(result.get('score'),(int,float)) or not isinstance(result.get('games'),int): raise SystemExit('BLOCK: match command JSON requires numeric score and integer games')
print(json.dumps(result))
