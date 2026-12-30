#!/usr/bin/env python3
import argparse, hashlib, json, urllib.request
from pathlib import Path

p=argparse.ArgumentParser(description="Acquire one explicitly selected Phase45 shard with a hard byte ceiling and optional expected SHA-256.")
p.add_argument("--url", required=True)
p.add_argument("--output", required=True)
p.add_argument("--max-bytes", type=int, required=True)
p.add_argument("--expected-sha256")
p.add_argument("--terms-note", required=True)
a=p.parse_args()
if a.max_bytes <= 0: raise SystemExit("max-bytes must be positive")
out=Path(a.output)
out.parent.mkdir(parents=True, exist_ok=True)
h=hashlib.sha256(); total=0
req=urllib.request.Request(a.url, headers={"User-Agent":"ChessAnvil-Phase45-Acquirer/1"})
with urllib.request.urlopen(req, timeout=60) as r, out.open("wb") as f:
    while True:
        chunk=r.read(1024*1024)
        if not chunk: break
        total += len(chunk)
        if total > a.max_bytes:
            f.close(); out.unlink(missing_ok=True)
            raise SystemExit(f"BLOCK: selected shard exceeded max-bytes ({a.max_bytes})")
        h.update(chunk); f.write(chunk)
digest=h.hexdigest()
if a.expected_sha256 and digest.lower()!=a.expected_sha256.lower():
    out.unlink(missing_ok=True)
    raise SystemExit("BLOCK: SHA-256 mismatch")
manifest={"url":a.url,"output":str(out),"bytes":total,"sha256":digest,"terms_note":a.terms_note,"status":"acquired_unreviewed"}
(out.with_suffix(out.suffix+".provenance.json")).write_text(json.dumps(manifest,indent=2)+"\n")
print(json.dumps(manifest,indent=2))
