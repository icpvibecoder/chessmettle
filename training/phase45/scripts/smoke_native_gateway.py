#!/usr/bin/env python3
"""Live smoke for an already-running Phase 45 native gateway."""
from __future__ import annotations
import argparse, json, urllib.request, urllib.error
import chess

ap=argparse.ArgumentParser()
ap.add_argument('--base-url', required=True)
ap.add_argument('--expected-sha256')
ap.add_argument('--trusted-user')
a=ap.parse_args()
base=a.base_url.rstrip('/')
headers={'User-Agent':'ChessAnvil-Phase45-Native-Smoke/1'}
if a.trusted_user:
    headers['X-Phase45-User']=a.trusted_user

def get_json(path, body=None):
    h=dict(headers)
    data=None
    method='GET'
    if body is not None:
        data=json.dumps(body).encode(); h['content-type']='application/json'; method='POST'
    req=urllib.request.Request(base+path,data=data,headers=h,method=method)
    with urllib.request.urlopen(req,timeout=20) as r:
        return json.loads(r.read())

health=get_json('/health')
if not health.get('ready'): raise SystemExit('BLOCK: native gateway health is not ready')
sha=health.get('binarySha256')
if a.expected_sha256 and sha.lower()!=a.expected_sha256.lower():
    raise SystemExit('BLOCK: native binary SHA-256 mismatch')
if 'UCI_LimitStrength' not in health.get('supportedOptions',[]):
    print('REVIEW: native engine did not advertise UCI_LimitStrength; unsupported option must not be sent')

fen=chess.STARTING_FEN
payload={
 'schema':1,
 'identity':{
   'providerId':'stockfish-19-native-smoke','modelId':'stockfish-19-official','modelVersion':'19',
   'artifactSha256':sha,'runtime':'native-uci','license':'GPL-3.0'
 },
 'context':{'fen':fen,'origin':'startpos','movesUci':[],'historyComplete':True},
 'timeoutMs':5000,
 'budget':{'moveTimeMs':300,'threads':1,'hashMb':32},
 'searchMoves':[]
}
result=get_json('/phase45/native/stockfish/search',payload)
move=result.get('bestMove')
board=chess.Board(fen)
if not move or chess.Move.from_uci(move) not in board.legal_moves:
    raise SystemExit('BLOCK: native gateway did not return a legal start-position best move')
if result.get('readiness')!='pass': raise SystemExit('REVIEW: native gateway search not PASS')
print(json.dumps({'status':'PASS','health':health,'search':result},indent=2))
