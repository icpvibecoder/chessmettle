#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

pass(){ echo "[phase48h] PASS $1"; }
review(){ echo "[phase48h] REVIEW $1"; }
block(){ echo "[phase48h] BLOCK $1"; return 1; }

echo '[phase48h] focused storage/runtime TypeScript gate'
tsc -p src/frontend/tsconfig.phase48h-core.json
pass 'focused TypeScript'

echo '[phase48h] Phase 48H source/runtime gates'
(cd src/frontend && node scripts/phase48h-production-audit.mjs)
./training/phase48h/run-tests.sh
pass 'storage adapters/cache/repository/failure isolation'

echo '[phase48h] Phase 48 preservation gates'
(cd src/frontend && node scripts/phase48g-personal-intelligence-audit.mjs)
(cd src/frontend && node scripts/phase48f-position-evidence-audit.mjs)
(cd src/frontend && node scripts/phase48e-evidence-audit.mjs)
(cd src/frontend && node scripts/phase48d-scale-audit.mjs)
(cd src/frontend && node scripts/phase48c-pilot-audit.mjs)
(cd src/frontend && node scripts/phase48b-corpus-audit.mjs)
(cd src/frontend && node scripts/phase48a-corpus-audit.mjs)
(cd src/frontend && node scripts/phase47-seo-audit.mjs --source-only)
(cd src/frontend && node scripts/verify-stockfish-assets.mjs)
(cd src/frontend && node scripts/deployment-baseline-audit.mjs)
(cd src/frontend && node scripts/security-audit.mjs)
pass 'preservation/security/SEO source gates'

if command -v pnpm >/dev/null 2>&1; then
  echo '[phase48h] full application QA'
  pnpm typecheck
  pnpm --dir src/frontend check
  pnpm --dir src/frontend test
  pnpm --dir src/frontend build
  (cd src/frontend && node scripts/final-release-audit.mjs)
  pass 'typecheck/Biome/Vitest/Vite/final release'
else
  review 'pnpm unavailable: full project typecheck/Biome/Vitest/Vite build not run'
  if [[ -f src/frontend/dist/seo-route-manifest.json ]]; then
    (cd src/frontend && node scripts/final-release-audit.mjs)
  else
    review 'built-dist final release/true-404 audit unavailable before production build'
  fi
fi

if command -v caffeine >/dev/null 2>&1; then
  caffeine check --fix
  caffeine build
  pass 'Caffeine check/build'
else
  review 'Caffeine CLI unavailable'
fi

if [[ -n "${CHESSANVIL_CORPUS_ROOT:-}" && -n "${CHESSANVIL_EVIDENCE_ROOT:-}" && -n "${CHESSANVIL_PUZZLE_ROOT:-}" && -n "${CHESSANVIL_EVALUATION_ROOT:-}" ]]; then
  node training/phase48h/validate-production-corpus.mjs \
    --corpus-root "$CHESSANVIL_CORPUS_ROOT" \
    --evidence-root "$CHESSANVIL_EVIDENCE_ROOT" \
    --puzzle-root "$CHESSANVIL_PUZZLE_ROOT" \
    --evaluation-root "$CHESSANVIL_EVALUATION_ROOT" \
    --deep
  pass 'real external production corpus deep validation'
else
  echo '[phase48h] BLOCK Phase 48 production completion: set CHESSANVIL_CORPUS_ROOT, CHESSANVIL_EVIDENCE_ROOT, CHESSANVIL_PUZZLE_ROOT and CHESSANVIL_EVALUATION_ROOT to real external production data and rerun.'
  exit 2
fi
