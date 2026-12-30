#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase48d-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
PASS=0; REVIEW=0; BLOCK=0
log(){ local s="$1" n="$2" d="$3"; printf '%s\t%s\t%s\n' "$s" "$n" "$d" | tee -a "$LOG_DIR/status.tsv" >/dev/null; case "$s" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac; }
run(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG_DIR/$n.log"; then log PASS "$n" completed; else log BLOCK "$n" "failed; see log"; fi; }
review(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG_DIR/$n.log"; then log PASS "$n" completed; else log REVIEW "$n" "not available/proven; see log"; fi; }
for cmd in node zstd sha256sum zip; do if command -v "$cmd" >/dev/null 2>&1; then log PASS "tool-$cmd" "$(command -v "$cmd")"; else log BLOCK "tool-$cmd" missing; fi; done
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"; if (( NODE_MAJOR < 22 )); then log BLOCK node-version "Node 22+ required"; else log PASS node-version "$(node --version)"; fi
if (( BLOCK > 0 )); then exit 1; fi
run phase48d-source node src/frontend/scripts/phase48d-scale-audit.mjs
run phase48d-fixtures env TERM=xterm node --no-warnings training/phase48d/tests/run-scale-tests.mjs
run phase48c-source node src/frontend/scripts/phase48c-pilot-audit.mjs
run phase48b-source node src/frontend/scripts/phase48b-corpus-audit.mjs
run phase48a-source node src/frontend/scripts/phase48a-corpus-audit.mjs
run phase47-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run phase47-protected sha256sum -c PHASE47_PROTECTED_HASHES.sha256
run stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
run final-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
if [[ -n "${PHASE48D_REAL_CORPUS_ROOT:-}" && -n "${PHASE48D_REAL_VERSION:-}" ]]; then
  CFG="${PHASE48D_REAL_CONFIG:-$ROOT/training/phase48d/production-config.example.json}"
  review real-10m-validation node --no-warnings training/phase48d/scale-corpus.mjs validate --output "$PHASE48D_REAL_CORPUS_ROOT" --version "$PHASE48D_REAL_VERSION" --config "$CFG" --deep-dedup
  review real-10m-query-benchmark node --no-warnings training/phase48d/query-production.mjs benchmark --root "$PHASE48D_REAL_CORPUS_ROOT" --version "$PHASE48D_REAL_VERSION"
else
  log REVIEW real-10m-validation "Set PHASE48D_REAL_CORPUS_ROOT and PHASE48D_REAL_VERSION after the external >=10M run; no 10M corpus is bundled or claimed."
  log REVIEW real-10m-query-benchmark "Requires the external >=10M production indexes."
fi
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
REPORT="$ROOT/PHASE48D_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 48D validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "PASS=$PASS REVIEW=$REVIEW BLOCK=$BLOCK"
  echo "Real >=10M exact totals are reported only when PHASE48D_REAL_CORPUS_ROOT/PHASE48D_REAL_VERSION are supplied."
  echo
  cat "$LOG_DIR/status.tsv"
} > "$REPORT"
if (( BLOCK > 0 )); then echo "BLOCK findings remain. See $REPORT" >&2; exit 1; fi
OUT="$HOME/chessanvil-phase48d-scale-source-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase48a-validation-logs' -o -path './phase48b-validation-logs' -o -path './phase48c-validation-logs' -o -path './phase48d-validation-logs' -o -path './training/phase48b/.runtime' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated source ZIP: $OUT"
cat "$OUT.sha256"
