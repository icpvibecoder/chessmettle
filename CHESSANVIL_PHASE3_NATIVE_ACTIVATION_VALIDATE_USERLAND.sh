#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
PASS=0; REVIEW=0; BLOCK=0
LOG="$ROOT/phase3-native-activation-validation-logs"
rm -rf "$LOG" && mkdir -p "$LOG"
record(){ printf '%s\t%s\t%s\n' "$1" "$2" "$3" | tee -a "$LOG/status.tsv"; case "$1" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac; }
run(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG/$n.log"; then record PASS "$n" completed; else record BLOCK "$n" failed; fi; }
for cmd in node sha256sum zip; do command -v "$cmd" >/dev/null 2>&1 && record PASS "tool-$cmd" "$(command -v "$cmd")" || record BLOCK "tool-$cmd" missing; done

run 01-phase1-integrity node src/frontend/scripts/phase1-release-integrity-audit.mjs
run 02-phase2-source node src/frontend/scripts/phase2-localized-output-audit.mjs --source-only
run 03-phase3-native-activation node src/frontend/scripts/phase3-native-activation-audit.mjs
run 04-multilingual-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run 05-repair-regression node src/frontend/scripts/seo-activation-retention-repair-audit.mjs
run 06-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs --source-only
run 07-security-source env CHESSANVIL_SECURITY_SOURCE_ONLY=1 node src/frontend/scripts/security-audit.mjs
run 08-final-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run 09-stockfish-lite-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
(cd src/frontend && node scripts/phase48h-production-audit.mjs) 2>&1 | tee "$LOG/10-phase48h.log" && record PASS 10-phase48h completed || record BLOCK 10-phase48h failed

if ! command -v pnpm >/dev/null 2>&1; then
  record REVIEW tool-pnpm missing
else
  if [[ ! -d src/frontend/node_modules ]]; then
    record REVIEW frontend-dependencies "src/frontend/node_modules missing; run the normal Caffeine install/frozen install before dependency-backed gates"
  else
    run 11-typecheck pnpm -C src/frontend typecheck
    run 12-biome pnpm -C src/frontend check
    run 13-vitest pnpm -C src/frontend test
    run 14-official-frontend-build pnpm -C src/frontend build
    run 15-phase2-built node src/frontend/scripts/phase2-localized-output-audit.mjs
    run 16-phase3-postbuild node src/frontend/scripts/phase3-native-activation-audit.mjs
    run 17-multilingual-built node src/frontend/scripts/phase47-seo-audit.mjs
    run 18-forbidden-hosts node src/frontend/scripts/check-forbidden-hosts.mjs
    run 19-security-built node src/frontend/scripts/security-audit.mjs
    run 20-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
    run 21-performance-budget node src/frontend/scripts/performance-budget.mjs
  fi
fi

if command -v caffeine >/dev/null 2>&1; then
  run 22-caffeine-check caffeine check --fix
  run 23-caffeine-preview-build caffeine preview --build
else
  record REVIEW tool-caffeine missing
fi

printf '\nPASS=%d REVIEW=%d BLOCK=%d\n' "$PASS" "$REVIEW" "$BLOCK" | tee -a "$LOG/status.tsv"
if (( BLOCK > 0 )); then echo "PHASE 3 VALIDATION: BLOCK"; exit 1; fi
if (( REVIEW > 0 )); then echo "PHASE 3 VALIDATION: REVIEW"; exit 2; fi
echo "PHASE 3 VALIDATION: PASS"
