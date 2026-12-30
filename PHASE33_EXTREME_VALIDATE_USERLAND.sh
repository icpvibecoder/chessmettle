#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase33-extreme-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
for cmd in node pnpm caffeine zip sha256sum; do command -v "$cmd" >/dev/null 2>&1 || { echo "$cmd is required in UserLAnd." >&2; exit 1; }; done

run_gate 01-protected-preflight sha256sum -c PHASE33_EXTREME_PROTECTED_HASHES.sha256
run_gate 02-phase13-16-source node src/frontend/scripts/phase13-16-audit.mjs --source-only
run_gate 03-phase17-22-source node src/frontend/scripts/phase17-22-audit.mjs --source-only
run_gate 04-phase23-27-source node src/frontend/scripts/phase23-27-audit.mjs --source-only
run_gate 05-phase28-32-source node src/frontend/scripts/phase28-32-seo-audit.mjs --source-only
run_gate 06-phase33-source node src/frontend/scripts/phase33-audit.mjs --source-only
run_gate 07-phase33-extreme-source node src/frontend/scripts/phase33-extreme-audit.mjs --source-only
run_gate 08-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 09-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 10-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 11-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/11-caffeine-install.log"
fi
run_gate 12-focused-phase33-extreme-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase33.json --pretty false
run_gate 13-biome-fix pnpm -C src/frontend fix
run_gate 14-protected-after-format sha256sum -c PHASE33_EXTREME_PROTECTED_HASHES.sha256
run_gate 15-full-typecheck pnpm -C src/frontend typecheck
run_gate 16-biome pnpm -C src/frontend check
run_gate 17-phase33-tests pnpm -C src/frontend vitest run src/__tests__/meta-coach.test.ts src/__tests__/meta-coach-omega.test.ts --maxWorkers=1 --minWorkers=1
run_gate 18-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 19-production-build pnpm -r --if-present run build
run_gate 20-phase33-built node src/frontend/scripts/phase33-audit.mjs
run_gate 21-phase33-extreme-built node src/frontend/scripts/phase33-extreme-audit.mjs
run_gate 22-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 23-release-built node src/frontend/scripts/final-release-audit.mjs
run_gate 24-security-built node src/frontend/scripts/security-audit.mjs
run_gate 25-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 26-caffeine-check caffeine check --fix
run_gate 27-protected-after-check sha256sum -c PHASE33_EXTREME_PROTECTED_HASHES.sha256
run_gate 28-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 29-biome-repeat pnpm -C src/frontend check
run_gate 30-phase33-tests-repeat pnpm -C src/frontend vitest run src/__tests__/meta-coach.test.ts src/__tests__/meta-coach-omega.test.ts --maxWorkers=1 --minWorkers=1
run_gate 31-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 32-production-repeat pnpm -r --if-present run build
run_gate 33-phase33-repeat node src/frontend/scripts/phase33-audit.mjs
run_gate 34-phase33-extreme-repeat node src/frontend/scripts/phase33-extreme-audit.mjs
run_gate 35-seo-repeat node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 36-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 37-security-repeat node src/frontend/scripts/security-audit.mjs
run_gate 38-caffeine-build caffeine build
run_gate 39-protected-final sha256sum -c PHASE33_EXTREME_PROTECTED_HASHES.sha256
run_gate 40-phase33-final node src/frontend/scripts/phase33-audit.mjs
run_gate 41-phase33-extreme-final node src/frontend/scripts/phase33-extreme-audit.mjs
run_gate 42-seo-final node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 43-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 44-security-final node src/frontend/scripts/security-audit.mjs
run_gate 45-deployment-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE33_EXTREME_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 33 EXTREME / Omega final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Phase 33 EXTREME: Digital Twin + shadow replay + champion/challenger + regret/exploration + falsification + drift + Pareto robustness + prediction-error correction + safe rollback"
  echo "Phases 1-33 preserved/extended, not replaced"
  echo "Public SEO surface unchanged"
  echo "Result: all 45 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase33-extreme-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase33-extreme-validation-logs' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated ZIP: $OUT" | tee "$LOG_DIR/46-final-handoff.log"
cat "$OUT.sha256" | tee -a "$LOG_DIR/46-final-handoff.log"
