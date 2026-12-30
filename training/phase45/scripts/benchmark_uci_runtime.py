#!/usr/bin/env python3
import argparse, hashlib, json, os, re, resource, statistics, subprocess, time
from pathlib import Path
import chess

p=argparse.ArgumentParser(description='Repeatable native UCI runtime benchmark. Native results are never relabelled as browser/WASM results.')
p.add_argument('--engine', required=True)
p.add_argument('--profile', required=True)
p.add_argument('--fen', action='append', default=[])
p.add_argument('--movetime-ms', type=int, default=500)
p.add_argument('--threads', type=int, default=1)
p.add_argument('--hash-mb', type=int, default=64)
p.add_argument('--repetitions', type=int, default=5)
p.add_argument('--timeout', type=float, default=30)
p.add_argument('--report', required=True)
a=p.parse_args()
engine=Path(a.engine).resolve()
if not engine.is_file(): raise SystemExit('BLOCK: engine missing')
fens=a.fen or [chess.STARTING_FEN]
for fen in fens:
    if not chess.Board(fen).is_valid(): raise SystemExit(f'BLOCK: invalid FEN: {fen}')
h=hashlib.sha256(engine.read_bytes()).hexdigest()
samples=[]
for rep in range(a.repetitions):
  for fen in fens:
    started=time.perf_counter(); before=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    proc=subprocess.Popen([str(engine)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
    lines=[]
    def send(s): proc.stdin.write(s+'\n'); proc.stdin.flush()
    def until(pred):
      end=time.time()+a.timeout
      while time.time()<end:
        line=proc.stdout.readline()
        if not line: break
        line=line.rstrip(); lines.append(line)
        if pred(line): return line
      raise RuntimeError('timeout/eof')
    try:
      send('uci'); until(lambda x:x=='uciok')
      cold_ms=(time.perf_counter()-started)*1000
      text='\n'.join(lines)
      for name,val in [('Threads',a.threads),('Hash',a.hash_mb)]:
        if f'option name {name} ' in text: send(f'setoption name {name} value {val}')
      send('isready'); until(lambda x:x=='readyok')
      warm_start=time.perf_counter(); send(f'position fen {fen}'); send(f'go movetime {max(1,a.movetime_ms)}')
      until(lambda x:x.startswith('bestmove ')); useful_ms=(time.perf_counter()-warm_start)*1000
      infos=[x for x in lines if x.startswith('info ')]
      last=infos[-1] if infos else ''
      def num(key):
        m=re.search(rf'\b{re.escape(key)} (\d+)',last); return int(m.group(1)) if m else None
      best=[x for x in lines if x.startswith('bestmove ')][-1].split()[1]
      board=chess.Board(fen); legal=best=='(none)' or chess.Move.from_uci(best) in board.legal_moves
      after=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
      samples.append({'rep':rep,'fen':fen,'cold_start_ms':round(cold_ms,3),'useful_analysis_latency_ms':round(useful_ms,3),'nodes':num('nodes'),'nps':num('nps'),'depth':num('depth'),'bestmove':best,'legal_bestmove':legal,'peak_rss_kb_delta':max(0,after-before)})
    finally:
      try: send('quit')
      except Exception: pass
      try: proc.wait(timeout=2)
      except Exception: proc.kill()
if not all(x['legal_bestmove'] for x in samples): status='block'
else: status='pass'
valid_nps=[x['nps'] for x in samples if x['nps']]
valid_lat=[x['useful_analysis_latency_ms'] for x in samples]
report={'schema':1,'status':status,'runtime_kind':'native','profile':a.profile,'engine':str(engine),'engine_sha256':h,'threads':a.threads,'hash_mb':a.hash_mb,'movetime_ms':a.movetime_ms,'repetitions':a.repetitions,'samples':samples,'summary':{'median_nps':statistics.median(valid_nps) if valid_nps else None,'median_useful_latency_ms':statistics.median(valid_lat) if valid_lat else None},'note':'Speed evidence alone cannot promote a strength-changing engine/network. Browser/WASM must be benchmarked separately.'}
Path(a.report).write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps(report,indent=2)); raise SystemExit(0 if status=='pass' else 2)
