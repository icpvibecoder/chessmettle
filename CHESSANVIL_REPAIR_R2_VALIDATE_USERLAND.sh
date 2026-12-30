#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONT="$ROOT/src/frontend"
SOURCE_ONLY=0
if [[ "${1:-}" == "--source-only" ]]; then SOURCE_ONLY=1; fi

printf '\n== ChessAnvil Repair R2 source checks ==\n'
cd "$FRONT"
node scripts/phase7-generate-runtime-i18n.mjs
node scripts/repair-r2-access-ux-audit.mjs
node scripts/repair-r1-behavioral-smoke.cjs
node scripts/repair-r1-chess-truth-audit.mjs
node scripts/mobile-ux-phase1-audit.mjs
node scripts/intelligence-discovery-phase2-audit.mjs
node scripts/activation-polish-phase3-audit.mjs
node scripts/engine-activation-phase4-audit.mjs
node scripts/corpus-reference-phase5-audit.mjs
node scripts/phase7-search-mobile-audit.mjs
node scripts/phase47-seo-audit.mjs --source-only
node scripts/phase8-final-production-audit.mjs --source-only
node scripts/phase48d-scale-audit.mjs
node scripts/phase48e-evidence-audit.mjs
node scripts/phase48f-position-evidence-audit.mjs
node scripts/phase48g-personal-intelligence-audit.mjs
node scripts/phase48h-production-audit.mjs

if [[ "$SOURCE_ONLY" == "1" ]]; then
  printf '\nR2 source validation complete. Full release gates intentionally skipped.\n'
  exit 0
fi

printf '\n== Dependency-backed release gates ==\n'
cd "$ROOT"
if command -v corepack >/dev/null 2>&1; then corepack enable >/dev/null 2>&1 || true; fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "BLOCK: pnpm is required for the locked release gates." >&2
  exit 2
fi
pnpm install --frozen-lockfile --ignore-scripts
cd "$FRONT"
pnpm typecheck
pnpm check
pnpm test
pnpm build
pnpm audit --json > "$ROOT/CHESSANVIL_REPAIR_R2_PNPM_AUDIT.json" || {
  echo "BLOCK: dependency audit reports unresolved advisories. R3 must triage/remediate them." >&2
  exit 3
}

printf '\n== Caffeine compatibility ==\n'
cd "$ROOT"
if ! command -v caffeine >/dev/null 2>&1; then
  echo "BLOCK: Caffeine CLI is not available." >&2
  exit 4
fi
caffeine check --fix

echo "R2 full validator passed. This still does not replace R4 live upgrade/device qualification."
