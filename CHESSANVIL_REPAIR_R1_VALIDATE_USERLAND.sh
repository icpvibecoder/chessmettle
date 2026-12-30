#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
FRONTEND="$ROOT/src/frontend"
EVIDENCE="$ROOT/CHESSANVIL_REPAIR_R1_USERLAND_VALIDATION.txt"
exec > >(tee "$EVIDENCE") 2>&1

echo "== ChessAnvil Repair R1: chess truth and personal evidence =="
cd "$FRONTEND"
node scripts/repair-r1-chess-truth-audit.mjs
node scripts/repair-r1-behavioral-smoke.cjs "$ROOT/CHESSANVIL_REPAIR_R1_BEHAVIORAL_VALIDATION_USERLAND.json"

echo "== Cumulative source guards =="
node scripts/mobile-ux-phase1-audit.mjs
node scripts/intelligence-discovery-phase2-audit.mjs
node scripts/activation-polish-phase3-audit.mjs
node scripts/engine-activation-phase4-audit.mjs
node scripts/corpus-reference-phase5-audit.mjs
node scripts/phase1-release-integrity-audit.mjs
node scripts/phase3-native-activation-audit.mjs
node scripts/phase4-product-metrics-audit.mjs
node scripts/phase5-monetization-audit.mjs
node scripts/phase7-search-mobile-audit.mjs
node scripts/phase47-seo-audit.mjs --source-only
node scripts/phase48h-production-audit.mjs --source-only
node scripts/phase8-final-production-audit.mjs --source-only
node scripts/deployment-baseline-audit.mjs
node scripts/verify-stockfish-assets.mjs

echo "== Phase 48 fixture/regression guards =="
cd "$ROOT"
node training/phase48d/tests/run-scale-tests.mjs
node training/phase48e/tests/run-evidence-tests.mjs
node training/phase48f/tests/run-position-evidence-tests.mjs
bash training/phase48g/run-tests.sh
bash training/phase48h/run-tests.sh
rm -rf "$ROOT/.phase48g-test-build" "$ROOT/training/phase48b/.runtime" "$ROOT/training/phase48e/.runtime"

echo "== Locked dependency install =="
if ! command -v pnpm >/dev/null 2>&1; then
  if command -v corepack >/dev/null 2>&1; then
    corepack enable
  else
    echo "BLOCK: pnpm/corepack is unavailable." >&2
    exit 2
  fi
fi
cd "$ROOT"
pnpm install --frozen-lockfile

echo "== Focused R1 behavioral regression =="
cd "$FRONTEND"
pnpm exec vitest run src/__tests__/repair-r1-chess-truth.test.ts --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false

echo "== Official application release gates =="
cd "$ROOT"
pnpm typecheck
pnpm check
pnpm test
pnpm build

echo "== Post-build security/deployment gates =="
cd "$FRONTEND"
node scripts/security-audit.mjs
node scripts/phase8-final-production-audit.mjs
node scripts/phase47-seo-audit.mjs

cd "$ROOT"
if ! command -v caffeine >/dev/null 2>&1; then
  echo "BLOCK: Caffeine CLI is unavailable; caffeine check cannot be certified." >&2
  exit 2
fi
caffeine check --fix

# Re-run the core repair/deployment guards after any Caffeine rewrite.
cd "$FRONTEND"
node scripts/repair-r1-chess-truth-audit.mjs
node scripts/repair-r1-behavioral-smoke.cjs "$ROOT/CHESSANVIL_REPAIR_R1_BEHAVIORAL_VALIDATION_POST_CAFFEINE.json"
node scripts/deployment-baseline-audit.mjs
node scripts/phase1-release-integrity-audit.mjs

echo "PASS: Repair R1 plus dependency-backed application/Caffeine gates completed."
