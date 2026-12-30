#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND="$ROOT/src/frontend"

echo "== ChessAnvil Phase 1 site-wide mobile UX validation =="
cd "$FRONTEND"
node scripts/mobile-ux-phase1-audit.mjs
node scripts/phase1-release-integrity-audit.mjs
node scripts/phase8-final-production-audit.mjs --source-only
node scripts/phase2-localized-output-audit.mjs --source-only
node scripts/phase3-native-activation-audit.mjs
node scripts/phase4-product-metrics-audit.mjs
node scripts/phase5-monetization-audit.mjs
node scripts/phase47-seo-audit.mjs --source-only
node scripts/phase7-search-mobile-audit.mjs
node scripts/phase48h-production-audit.mjs

if command -v pnpm >/dev/null 2>&1; then
  echo "== dependency-backed frontend gates =="
  pnpm typecheck
  pnpm check
  pnpm test
  pnpm build
else
  echo "REVIEW: pnpm unavailable; dependency-backed typecheck/lint/test/build were not run."
fi

cd "$ROOT"
if command -v caffeine >/dev/null 2>&1; then
  echo "== Caffeine upgrade/build gate =="
  caffeine check
else
  echo "REVIEW: caffeine CLI unavailable; run caffeine check in authenticated UserLAnd before deployment."
fi
