#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
FRONTEND="$ROOT/src/frontend"

echo "== ChessAnvil Phase 5 source gates =="
cd "$FRONTEND"
node scripts/corpus-reference-phase5-audit.mjs
node scripts/engine-activation-phase4-audit.mjs
node scripts/activation-polish-phase3-audit.mjs
node scripts/intelligence-discovery-phase2-audit.mjs
node scripts/mobile-ux-phase1-audit.mjs
node scripts/phase1-release-integrity-audit.mjs
node scripts/phase3-native-activation-audit.mjs
node scripts/phase4-product-metrics-audit.mjs
node scripts/phase5-monetization-audit.mjs
node scripts/phase7-search-mobile-audit.mjs
node scripts/phase47-seo-audit.mjs --source-only
node scripts/phase48h-production-audit.mjs
node scripts/phase8-final-production-audit.mjs --source-only

echo "== Phase 48 fixture/regression tests =="
cd "$ROOT"
node training/phase48d/tests/run-scale-tests.mjs
node training/phase48e/tests/run-evidence-tests.mjs
node training/phase48f/tests/run-position-evidence-tests.mjs
bash training/phase48g/run-tests.sh
bash training/phase48h/run-tests.sh

echo "== Dependency-backed application gates =="
if command -v pnpm >/dev/null 2>&1; then
  cd "$FRONTEND"
  if [[ ! -d node_modules/@types ]]; then pnpm install --frozen-lockfile; fi
  pnpm typecheck
  pnpm check
  pnpm test
  pnpm build
else
  echo "BLOCK: pnpm is not installed; typecheck/Biome/Vitest/Vite build were not run." >&2
  exit 2
fi

echo "== Caffeine gate =="
cd "$ROOT"
if command -v caffeine >/dev/null 2>&1; then
  caffeine check --fix
else
  echo "BLOCK: Caffeine CLI is not installed; caffeine check was not run." >&2
  exit 2
fi

if [[ -n "${CORPUS_ROOT:-}" || -n "${EVIDENCE_ROOT:-}" || -n "${PUZZLE_ROOT:-}" || -n "${EVALUATION_ROOT:-}" ]]; then
  : "${CORPUS_ROOT:?Set CORPUS_ROOT}"
  : "${EVIDENCE_ROOT:?Set EVIDENCE_ROOT}"
  : "${PUZZLE_ROOT:?Set PUZZLE_ROOT}"
  : "${EVALUATION_ROOT:?Set EVALUATION_ROOT}"
  echo "== Real corpus deep production validation =="
  node training/phase48h/validate-production-corpus.mjs \
    --corpus-root "$CORPUS_ROOT" \
    --evidence-root "$EVIDENCE_ROOT" \
    --puzzle-root "$PUZZLE_ROOT" \
    --evaluation-root "$EVALUATION_ROOT" \
    --deep
else
  echo "REVIEW: no external corpus roots supplied; no production corpus tier is certified by this run."
fi

echo "PASS: Phase 5 validation chain completed."
