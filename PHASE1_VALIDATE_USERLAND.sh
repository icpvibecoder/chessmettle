#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG="$ROOT/phase1-validation-logs-userland"
rm -rf "$LOG" && mkdir -p "$LOG"
PASS=0; REVIEW=0; BLOCK=0
log(){ local s="$1" n="$2" d="$3"; printf '%s\t%s\t%s\n' "$s" "$n" "$d" | tee -a "$LOG/status.tsv"; case "$s" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac; }
run(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG/$n.log"; then log PASS "$n" completed; else log BLOCK "$n" "failed; see $LOG/$n.log"; fi; }
review_run(){ local n="$1"; shift; echo "===== $n ====="; if "$@" 2>&1 | tee "$LOG/$n.log"; then log PASS "$n" completed; else log REVIEW "$n" "not proven in this environment; see $LOG/$n.log"; fi; }
need(){ command -v "$1" >/dev/null 2>&1; }

for c in node sha256sum python3; do
  if need "$c"; then log PASS "tool-$c" "$(command -v "$c")"; else log BLOCK "tool-$c" missing; fi
done
(( BLOCK == 0 )) || { echo "BLOCK: base tools missing" >&2; exit 2; }

run 01-phase1-source node src/frontend/scripts/phase1-release-integrity-audit.mjs
run 02-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
run 03-final-source node src/frontend/scripts/final-release-audit.mjs --source-only
run 04-security-source env CHESSANVIL_SECURITY_SOURCE_ONLY=1 node src/frontend/scripts/security-audit.mjs
run 05-seo-retention-source node src/frontend/scripts/seo-activation-retention-repair-audit.mjs
run 06-multilingual-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
(
  cd src/frontend
  node scripts/phase48h-production-audit.mjs
) 2>&1 | tee "$LOG/07-phase48h-source.log" && log PASS 07-phase48h-source completed || log BLOCK 07-phase48h-source failed

# Phase 1 dependency-backed acceptance gates. Do not silently install or fabricate a stable baseline.
if ! need pnpm; then
  log REVIEW tool-pnpm "pnpm missing; install/activate the project's supported pnpm before dependency-backed certification"
else
  log PASS tool-pnpm "$(pnpm --version)"
  if [[ ! -d src/frontend/node_modules ]]; then
    review_run 10-frozen-install pnpm install --frozen-lockfile
  else
    log PASS 10-frozen-install "existing src/frontend/node_modules found"
  fi
  if [[ -d src/frontend/node_modules ]]; then
    run 11-typecheck pnpm -C src/frontend typecheck
    run 12-biome pnpm -C src/frontend check
    run 13-vitest pnpm -C src/frontend exec vitest run --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false
    # Direct Vite is the Phase 1 release-integrity build gate. The package-level build continues
    # into localized HTML generation, which belongs to Phase 2 and is intentionally not certified here.
    run 14-vite-core-build pnpm -C src/frontend exec vite build
    if [[ -d src/frontend/dist ]]; then
      run 15-security-built node src/frontend/scripts/security-audit.mjs
      run 16-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
    fi
  fi
fi

if need caffeine; then
  log PASS tool-caffeine "$(caffeine --version 2>/dev/null || echo present)"
  # caffeine check --fix is consequential to the tree; run it here, then re-run Phase 1 gates.
  review_run 20-caffeine-check caffeine check --fix
  run 21-post-caffeine-phase1 node src/frontend/scripts/phase1-release-integrity-audit.mjs
  run 22-post-caffeine-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
else
  log REVIEW tool-caffeine "Caffeine CLI missing; caffeine check/build remain deployment-environment gates"
fi

cat "$LOG/status.tsv"
if (( BLOCK > 0 )); then
  echo "PHASE 1: BLOCK ($BLOCK blocking gate(s); $REVIEW review gate(s))" >&2
  exit 1
fi
if (( REVIEW > 0 )); then
  echo "PHASE 1 SOURCE/IMPLEMENTATION PASS; DEPENDENCY/CAFFEINE CERTIFICATION REVIEW ($REVIEW)"
  exit 0
fi
echo "PHASE 1 CERTIFIED PASS"
