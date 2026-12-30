#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
node src/frontend/scripts/phase48f-position-evidence-audit.mjs
node --no-warnings training/phase48f/tests/run-position-evidence-tests.mjs
node src/frontend/scripts/phase48e-evidence-audit.mjs
node src/frontend/scripts/phase48d-scale-audit.mjs
node src/frontend/scripts/phase48c-pilot-audit.mjs
node src/frontend/scripts/phase48b-corpus-audit.mjs
node src/frontend/scripts/phase48a-corpus-audit.mjs
node src/frontend/scripts/phase47-seo-audit.mjs --source-only
node src/frontend/scripts/verify-stockfish-assets.mjs
node src/frontend/scripts/deployment-baseline-audit.mjs
node src/frontend/scripts/final-release-audit.mjs
if command -v pnpm >/dev/null 2>&1; then
  pnpm typecheck
  pnpm --dir src/frontend check
  pnpm --dir src/frontend test
  pnpm --dir src/frontend build
else
  echo '[phase48f] REVIEW pnpm unavailable; full project gates not run'
fi
if command -v caffeine >/dev/null 2>&1; then caffeine check --fix; else echo '[phase48f] REVIEW caffeine CLI unavailable'; fi
