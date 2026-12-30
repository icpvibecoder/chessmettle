#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase33-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
for cmd in node pnpm caffeine zip sha256sum; do command -v "$cmd" >/dev/null 2>&1 || { echo "$cmd is required in UserLAnd." >&2; exit 1; }; done

run_gate 01-protected-preflight sha256sum -c PHASE33_PROTECTED_HASHES.sha256
run_gate 02-phase13-16-source node src/frontend/scripts/phase13-16-audit.mjs --source-only
run_gate 03-phase17-22-source node src/frontend/scripts/phase17-22-audit.mjs --source-only
run_gate 04-phase23-27-source node src/frontend/scripts/phase23-27-audit.mjs --source-only
run_gate 05-phase28-32-source node src/frontend/scripts/phase28-32-seo-audit.mjs --source-only
run_gate 06-phase33-source node src/frontend/scripts/phase33-audit.mjs --source-only
run_gate 07-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 08-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 09-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 10-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/10-caffeine-install.log"
fi
run_gate 11-focused-phase33-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase33.json --pretty false
run_gate 12-biome-fix pnpm -C src/frontend fix
run_gate 13-protected-after-format sha256sum -c PHASE33_PROTECTED_HASHES.sha256
run_gate 14-full-typecheck pnpm -C src/frontend typecheck
run_gate 15-biome pnpm -C src/frontend check
run_gate 16-phase33-tests pnpm -C src/frontend vitest run src/__tests__/meta-coach.test.ts --maxWorkers=1 --minWorkers=1
run_gate 17-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 18-production-build pnpm -r --if-present run build
run_gate 19-phase33-built node src/frontend/scripts/phase33-audit.mjs
run_gate 20-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 21-release-built node src/frontend/scripts/final-release-audit.mjs
run_gate 22-security-built node src/frontend/scripts/security-audit.mjs
run_gate 23-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 24-caffeine-check caffeine check --fix
run_gate 25-protected-after-check sha256sum -c PHASE33_PROTECTED_HASHES.sha256
run_gate 26-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 27-biome-repeat pnpm -C src/frontend check
run_gate 28-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 29-production-repeat pnpm -r --if-present run build
run_gate 30-phase33-repeat node src/frontend/scripts/phase33-audit.mjs
run_gate 31-seo-repeat node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 32-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 33-security-repeat node src/frontend/scripts/security-audit.mjs
run_gate 34-caffeine-build caffeine build
run_gate 35-protected-final sha256sum -c PHASE33_PROTECTED_HASHES.sha256
run_gate 36-phase33-final node src/frontend/scripts/phase33-audit.mjs
run_gate 37-seo-final node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 38-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 39-security-final node src/frontend/scripts/security-audit.mjs
run_gate 40-deployment-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE33_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 33 Meta-Coach final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Project: 01a0eede-0034-73f9-b74b-97f65dbe4fde / ChessAnvil"
  echo "Phase 33: active learning + causal diagnosis + curriculum simulation + multi-horizon optimization + learning policy + self-audit"
  echo "Phase 13-32 protected/extended, not replaced"
  echo "Public SEO surface unchanged from Phase 28-32"
  echo "Result: all 40 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase33-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase33-validation-logs' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated ZIP: $OUT" | tee "$LOG_DIR/41-final-handoff.log"
cat "$OUT.sha256" | tee -a "$LOG_DIR/41-final-handoff.log"
