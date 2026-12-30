#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT"
STRICT=0
FULL_STRICT=0
[[ "${1:-}" == "--strict-release" ]] && STRICT=1
[[ "${1:-}" == "--strict-full" ]] && STRICT=1 && FULL_STRICT=1
ORIGIN="${CHESSANVIL_ORIGIN:-https://chessanvil.com}"
EVIDENCE="${CHESSANVIL_PHASE8_OPERATOR_EVIDENCE:-$ROOT/CHESSANVIL_PHASE8_OPERATOR_EVIDENCE.json}"
LOG="$ROOT/phase8-production-certification-logs"; rm -rf "$LOG"; mkdir -p "$LOG"
PASS=0; REVIEW=0; BLOCK=0
mark(){ local s="$1" n="$2" d="$3"; printf '%s\t%s\t%s\n' "$s" "$n" "$d" | tee -a "$LOG/status.tsv"; case "$s" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac; }
run_required(){ local n="$1"; shift; if "$@" >"$LOG/$n.log" 2>&1; then mark PASS "$n" completed; else mark BLOCK "$n" "failed; see log"; fi; }
run_review(){ local n="$1"; shift; if "$@" >"$LOG/$n.log" 2>&1; then mark PASS "$n" completed; else local rc=$?; if [[ $rc -eq 1 ]]; then mark BLOCK "$n" "failed; see log"; else mark REVIEW "$n" "not proven/available; see log"; fi; fi; }
run_core_review(){ local n="$1"; shift; if "$@" >"$LOG/$n.log" 2>&1; then mark PASS "$n" completed; else local rc=$?; if [[ $rc -eq 1 || $STRICT -eq 1 ]]; then mark BLOCK "$n" "mandatory core release evidence failed/unavailable; see log"; else mark REVIEW "$n" "not proven/available; see log"; fi; fi; }

# Source/preflight gates: product behavior is frozen before certification.
run_required 01-phase8-source node src/frontend/scripts/phase8-final-production-audit.mjs --source-only
run_required 02-phase1 node src/frontend/scripts/phase1-release-integrity-audit.mjs
run_required 03-phase2-source node src/frontend/scripts/phase2-localized-output-audit.mjs --source-only
run_required 04-phase3 node src/frontend/scripts/phase3-native-activation-audit.mjs
run_required 05-phase4 node src/frontend/scripts/phase4-product-metrics-audit.mjs
run_required 06-phase5 node src/frontend/scripts/phase5-monetization-audit.mjs
run_required 07-phase6 bash -lc 'cd src/frontend && node scripts/phase6-production-qualification-audit.mjs'
run_required 08-phase7 node src/frontend/scripts/phase7-search-mobile-audit.mjs
run_required 09-multilingual node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run_required 10-seo-activation node src/frontend/scripts/seo-activation-retention-repair-audit.mjs
run_required 11-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
run_required 12-stockfish-lite node src/frontend/scripts/verify-stockfish-assets.mjs
run_required 13-phase48h bash -lc 'cd src/frontend && node scripts/phase48h-production-audit.mjs'
run_required 14-phase48h-failure-isolation bash training/phase48h/run-tests.sh
run_required 15-protected-preflight sha256sum -c CHESSANVIL_PHASE8_PROTECTED_HASHES.sha256

# Caffeine is authoritative for Motoko stable-upgrade and generated Candid/bindings.
if command -v caffeine >/dev/null 2>&1; then
  if [[ ! -d node_modules || ! -d src/frontend/node_modules ]]; then run_required 16-caffeine-install caffeine install; else mark PASS 16-caffeine-install 'dependencies already present'; fi
  run_required 17-caffeine-check caffeine check --fix
  run_required 18-candid-parity node src/frontend/scripts/phase8-candid-parity-audit.mjs --strict --json="$LOG/candid-parity.json"
  run_required 19-protected-after-check sha256sum -c CHESSANVIL_PHASE8_PROTECTED_HASHES.sha256
else
  [[ $STRICT -eq 1 ]] && mark BLOCK 17-caffeine-check 'Caffeine CLI required for strict release certification.' || mark REVIEW 17-caffeine-check 'Caffeine CLI unavailable; stable Motoko/Candid compatibility unproven.'
  run_review 18-candid-parity node src/frontend/scripts/phase8-candid-parity-audit.mjs --json="$LOG/candid-parity.json"
fi

# Frozen dependency-backed frontend gates.
if command -v pnpm >/dev/null 2>&1 && [[ -d src/frontend/node_modules ]]; then
  run_required 20-typecheck pnpm -C src/frontend typecheck
  run_required 21-biome pnpm -C src/frontend check
  run_required 22-vitest pnpm -C src/frontend test
  run_required 23-production-build pnpm -C src/frontend build
  run_required 24-phase2-built node src/frontend/scripts/phase2-localized-output-audit.mjs
  run_required 25-multilingual-built node src/frontend/scripts/phase47-seo-audit.mjs
  run_required 26-phase7-built node src/frontend/scripts/phase7-built-audit.mjs
  run_required 27-phase8-built node src/frontend/scripts/phase8-final-production-audit.mjs
  run_required 28-final-release node src/frontend/scripts/final-release-audit.mjs
  run_required 29-security node src/frontend/scripts/security-audit.mjs
  run_required 30-performance node src/frontend/scripts/performance-budget.mjs
  run_required 31-deployment-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
else
  [[ $STRICT -eq 1 ]] && mark BLOCK 20-dependency-backed-frontend 'pnpm + installed frontend dependencies required.' || mark REVIEW 20-dependency-backed-frontend 'pnpm/project dependencies unavailable.'
fi

# Caffeine preview is the final local release-candidate build, not an automatic deployment.
if command -v caffeine >/dev/null 2>&1; then
  run_required 32-caffeine-preview caffeine preview --build
else
  [[ $STRICT -eq 1 ]] && mark BLOCK 32-caffeine-preview 'Caffeine CLI required.' || mark REVIEW 32-caffeine-preview 'Caffeine CLI unavailable.'
fi

# Live origin: complete public crawl, true HTTP 404, PWA and crawler-facing HTML.
if [[ -n "$ORIGIN" ]]; then
  run_core_review 33-live-crawl node src/frontend/scripts/multilingual-live-crawl.mjs --origin="$ORIGIN" --csv="$LOG/live-url-audit.csv" --json="$LOG/live-crawl.json"
  run_core_review 34-live-pwa node src/frontend/scripts/phase8-live-pwa-audit.mjs --origin="$ORIGIN" --json="$LOG/live-pwa.json"
else
  [[ $STRICT -eq 1 ]] && mark BLOCK 33-live-origin 'Set CHESSANVIL_ORIGIN.' || mark REVIEW 33-live-origin 'No deployed origin supplied.'
fi

# Optional/claimed capability evidence. Missing optional providers remain REVIEW only if unclaimed.
run_review 35-full-engine-assets bash -lc 'cd src/frontend && node scripts/verify-phase45-engine-assets.mjs'
if [[ -n "${PHASE45_ORIGIN:-}" ]] && command -v pnpm >/dev/null 2>&1; then
  run_review 36-deep-browser-runtime bash -lc 'cd src/frontend && PHASE45_ORIGIN="'"${PHASE45_ORIGIN}"'" PHASE45_BROWSER_MODE=single pnpm exec node scripts/phase45-browser-worker-smoke.mjs'
  run_review 37-maximum-browser-runtime bash -lc 'cd src/frontend && PHASE45_ORIGIN="'"${PHASE45_ORIGIN}"'" PHASE45_BROWSER_MODE=multi pnpm exec node scripts/phase45-browser-worker-smoke.mjs'
else
  mark REVIEW 36-engine-browser-runtime 'Set PHASE45_ORIGIN and install browser-smoke dependencies to certify Deep/Maximum.'
fi

if [[ -n "${CHESSANVIL_CORPUS_ROOT:-}" && -n "${CHESSANVIL_EVIDENCE_ROOT:-}" && -n "${CHESSANVIL_PUZZLE_ROOT:-}" && -n "${CHESSANVIL_EVALUATION_ROOT:-}" ]]; then
  ARGS=(training/phase6/qualify-production.mjs --corpus-root "$CHESSANVIL_CORPUS_ROOT" --evidence-root "$CHESSANVIL_EVIDENCE_ROOT" --puzzle-root "$CHESSANVIL_PUZZLE_ROOT" --evaluation-root "$CHESSANVIL_EVALUATION_ROOT" --output src/frontend/src/data/corpus/phase6-production-qualification.json)
  [[ -n "${PHASE45_ORIGIN:-}" ]] && ARGS+=(--origin "$PHASE45_ORIGIN")
  run_review 38-corpus-production node "${ARGS[@]}"
  cp src/frontend/src/data/corpus/phase6-production-qualification.json src/frontend/public/data/chessanvil-production-qualification.json
  run_required 39-corpus-claim-audit bash -lc 'cd src/frontend && node scripts/phase6-production-qualification-audit.mjs'
else
  mark REVIEW 38-corpus-production 'External corpus roots not supplied; production corpus remains unclaimed/NONE.'
fi

# Manual/device/account evidence is deliberately explicit rather than inferred.
if [[ -f "$EVIDENCE" ]]; then
  run_core_review 40-operator-evidence node src/frontend/scripts/phase8-operator-evidence-audit.mjs --file="$EVIDENCE" --json="$LOG/operator-evidence-audit.json"
else
  [[ $STRICT -eq 1 ]] && mark BLOCK 40-operator-evidence "Create $EVIDENCE from the example with real Android/analytics/ad evidence." || mark REVIEW 40-operator-evidence 'Operator evidence file absent; Android/analytics/ad live proof remains unproven.'
fi

# Protected application/deployment source must still match after every allowed generator/check step.
run_required 41-protected-final sha256sum -c CHESSANVIL_PHASE8_PROTECTED_HASHES.sha256

CORE_CERTIFIED=false
FULL_CERTIFIED=false
if [[ $STRICT -eq 1 && $BLOCK -eq 0 ]]; then CORE_CERTIFIED=true; fi
if [[ $STRICT -eq 1 && $BLOCK -eq 0 && $REVIEW -eq 0 ]]; then FULL_CERTIFIED=true; fi
# In non-strict mode reviews are expected; never call the release certified.
[[ $STRICT -eq 0 ]] && CORE_CERTIFIED=false && FULL_CERTIFIED=false
cat > CHESSANVIL_PHASE8_CERTIFICATION_STATUS.json <<JSON
{
  "generatedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "strictReleaseMode": $([[ $STRICT -eq 1 ]] && echo true || echo false),
  "strictFullMode": $([[ $FULL_STRICT -eq 1 ]] && echo true || echo false),
  "origin": "$ORIGIN",
  "pass": $PASS,
  "review": $REVIEW,
  "block": $BLOCK,
  "coreReleaseCertified": $CORE_CERTIFIED,
  "fullProductionCertified": $FULL_CERTIFIED,
  "status": "$([[ $BLOCK -gt 0 ]] && echo BLOCK || ([[ $REVIEW -gt 0 ]] && echo REVIEW || echo PASS))"
}
JSON
printf '\nPASS=%d REVIEW=%d BLOCK=%d CORE_CERTIFIED=%s FULL_CERTIFIED=%s\n' "$PASS" "$REVIEW" "$BLOCK" "$CORE_CERTIFIED" "$FULL_CERTIFIED" | tee -a "$LOG/status.tsv"
(( BLOCK == 0 )) || exit 1
if [[ $FULL_STRICT -eq 1 && $REVIEW -gt 0 ]]; then exit 2; fi
exit 0
