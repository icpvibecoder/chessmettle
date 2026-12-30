#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase34-35-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
for cmd in node pnpm caffeine zip sha256sum; do command -v "$cmd" >/dev/null 2>&1 || { echo "$cmd is required in UserLAnd." >&2; exit 1; }; done

run_gate 01-protected-preflight sha256sum -c PHASE34_35_PROTECTED_HASHES.sha256
run_gate 02-phase13-16-source node src/frontend/scripts/phase13-16-audit.mjs --source-only
run_gate 03-phase17-22-source node src/frontend/scripts/phase17-22-audit.mjs --source-only
run_gate 04-phase23-27-source node src/frontend/scripts/phase23-27-audit.mjs --source-only
run_gate 05-phase28-32-source node src/frontend/scripts/phase28-32-seo-audit.mjs --source-only
run_gate 06-phase33-source node src/frontend/scripts/phase33-audit.mjs --source-only
run_gate 07-phase33-extreme-source node src/frontend/scripts/phase33-extreme-audit.mjs --source-only
run_gate 08-phase34-35-source node src/frontend/scripts/phase34-35-audit.mjs --source-only
run_gate 09-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 10-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 11-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 12-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/12-caffeine-install.log"
fi

run_gate 13-focused-phase34-35-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase34-35.json --pretty false
run_gate 14-full-typecheck pnpm -C src/frontend typecheck
run_gate 15-biome pnpm -C src/frontend check
run_gate 16-phase33-35-tests pnpm -C src/frontend exec vitest run src/__tests__/meta-coach.test.ts src/__tests__/meta-coach-omega.test.ts src/__tests__/phase34-35.test.ts --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false
run_gate 17-regression-tests pnpm -C src/frontend exec vitest run --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false
run_gate 18-production-build pnpm -r --if-present run build
run_gate 19-phase33-built node src/frontend/scripts/phase33-audit.mjs
run_gate 20-phase33-extreme-built node src/frontend/scripts/phase33-extreme-audit.mjs
run_gate 21-phase34-35-built node src/frontend/scripts/phase34-35-audit.mjs
run_gate 22-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 23-release-built node src/frontend/scripts/final-release-audit.mjs
run_gate 24-security-built node src/frontend/scripts/security-audit.mjs
run_gate 25-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 26-caffeine-check caffeine check
run_gate 27-protected-after-check sha256sum -c PHASE34_35_PROTECTED_HASHES.sha256
run_gate 28-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 29-biome-repeat pnpm -C src/frontend check
run_gate 30-phase34-35-tests-repeat pnpm -C src/frontend exec vitest run src/__tests__/phase34-35.test.ts --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false
run_gate 31-production-repeat pnpm -r --if-present run build
run_gate 32-caffeine-build caffeine build
run_gate 33-protected-final sha256sum -c PHASE34_35_PROTECTED_HASHES.sha256
run_gate 34-phase34-35-final node src/frontend/scripts/phase34-35-audit.mjs
run_gate 35-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 36-security-final node src/frontend/scripts/security-audit.mjs
run_gate 37-deployment-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE34_35_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phases 34 + 35 final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Phase 34: PlayerOS + causal learning + counterfactuals + transfer/forgetting/dose + position/error genomes + precursors + evidence reliability + experiments + Research Lab"
  echo "Phase 35: Tournament Performance Twin + Opponent DNA + matchup/game-plan engine + decision reconstruction + human-engine divergence + practical difficulty + sparring targets + curriculum adversary + competitive transfer"
  echo "Phases 1-33 EXTREME/Omega preserved and extended"
  echo "Public SEO surface unchanged"
  echo "Result: all 37 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase34-35-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase34-35-validation-logs' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated ZIP: $OUT" | tee "$LOG_DIR/38-final-handoff.log"
cat "$OUT.sha256" | tee -a "$LOG_DIR/38-final-handoff.log"
