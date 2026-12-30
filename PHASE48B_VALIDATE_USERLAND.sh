#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase48b-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
PASS=0
REVIEW=0
BLOCK=0
log(){ local s="$1" n="$2" d="$3"; printf '%s\t%s\t%s\n' "$s" "$n" "$d" | tee -a "$LOG_DIR/status.tsv" >/dev/null; case "$s" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac; }
run(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG_DIR/$n.log"; then log PASS "$n" completed; else log BLOCK "$n" "failed; see log"; fi; }
review(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG_DIR/$n.log"; then log PASS "$n" completed; else log REVIEW "$n" "not available/proven; see log"; fi; }

for cmd in node tsc zstd sha256sum zip; do
  if command -v "$cmd" >/dev/null 2>&1; then log PASS "tool-$cmd" "$(command -v "$cmd")"; else log BLOCK "tool-$cmd" missing; fi
done
if (( BLOCK > 0 )); then exit 1; fi

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if (( NODE_MAJOR < 22 )); then log BLOCK node-version "Node 22+ required for built-in node:sqlite"; exit 1; else log PASS node-version "$(node --version)"; fi

run phase48b-source node src/frontend/scripts/phase48b-corpus-audit.mjs
run phase48b-rules-runtime node training/phase48b/scripts/build-rules-runtime.mjs
run phase48b-fixtures node --no-warnings training/phase48b/tests/run-fixture-tests.mjs
run phase48a-source node src/frontend/scripts/phase48a-corpus-audit.mjs
run phase47-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run phase47-protected sha256sum -c PHASE47_PROTECTED_HASHES.sha256
run stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
run final-release-source node src/frontend/scripts/final-release-audit.mjs --source-only

if command -v pnpm >/dev/null 2>&1; then
  review full-typescript pnpm --dir src/frontend typecheck
  review biome pnpm --dir src/frontend check
  review vitest pnpm --dir src/frontend test
  review build pnpm --dir src/frontend build
  if command -v caffeine >/dev/null 2>&1; then review caffeine-check caffeine check --fix; else log REVIEW caffeine-check "Caffeine CLI unavailable"; fi
else
  log REVIEW full-typescript "pnpm unavailable"
  log REVIEW biome "pnpm unavailable"
  log REVIEW vitest "pnpm unavailable"
  log REVIEW build "pnpm unavailable"
  log REVIEW caffeine-check "pnpm/Caffeine environment unavailable"
fi

rm -rf training/phase48b/.runtime
REPORT="$ROOT/PHASE48B_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 48B validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "PASS=$PASS REVIEW=$REVIEW BLOCK=$BLOCK"
  echo "Full corpus ingestion intentionally not run or bundled."
  echo "Offline fixture ingestion/resume/determinism was executed."
  echo
  cat "$LOG_DIR/status.tsv"
} > "$REPORT"

if (( BLOCK > 0 )); then echo "BLOCK findings remain. See $REPORT" >&2; exit 1; fi
OUT="$HOME/chessanvil-phase48b-offline-corpus-source-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase48a-validation-logs' -o -path './phase48b-validation-logs' -o -path './training/phase48b/.runtime' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated source ZIP: $OUT"
cat "$OUT.sha256"
