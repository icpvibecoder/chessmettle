#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase23-27-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required in UserLAnd." >&2; exit 1; }
command -v caffeine >/dev/null 2>&1 || { echo "Caffeine CLI is required in UserLAnd." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required in UserLAnd." >&2; exit 1; }
command -v zip >/dev/null 2>&1 || { echo "zip is required in UserLAnd." >&2; exit 1; }

run_gate 01-protected-preflight sha256sum -c PHASE23_27_PROTECTED_HASHES.sha256
run_gate 02-phase9ef-source node src/frontend/scripts/phase9ef-audit.mjs --source-only
run_gate 03-phase10-12-source node src/frontend/scripts/phase10-12-audit.mjs --source-only
run_gate 04-phase13-16-source node src/frontend/scripts/phase13-16-audit.mjs --source-only
run_gate 05-phase17-22-source node src/frontend/scripts/phase17-22-audit.mjs --source-only
run_gate 06-phase23-27-source node src/frontend/scripts/phase23-27-audit.mjs --source-only
run_gate 07-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 08-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 09-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 10-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/10-caffeine-install.log"
fi

run_gate 11-focused-phase23-27-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase23-27.json --pretty false
run_gate 12-biome-fix pnpm -C src/frontend fix
run_gate 13-protected-after-format sha256sum -c PHASE23_27_PROTECTED_HASHES.sha256
run_gate 14-typecheck pnpm -C src/frontend typecheck
run_gate 15-biome pnpm -C src/frontend check
run_gate 16-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 17-production-build pnpm -r --if-present run build
run_gate 18-phase9ef-built node src/frontend/scripts/phase9ef-audit.mjs
run_gate 19-phase10-12-built node src/frontend/scripts/phase10-12-audit.mjs
run_gate 20-phase13-16-built node src/frontend/scripts/phase13-16-audit.mjs
run_gate 21-phase17-22-built node src/frontend/scripts/phase17-22-audit.mjs
run_gate 22-phase23-27-built node src/frontend/scripts/phase23-27-audit.mjs
run_gate 23-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 24-security-audit node src/frontend/scripts/security-audit.mjs
run_gate 25-deployment-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 26-caffeine-check caffeine check --fix
run_gate 27-protected-after-check sha256sum -c PHASE23_27_PROTECTED_HASHES.sha256
run_gate 28-focused-repeat pnpm -C src/frontend exec tsc -p tsconfig.phase23-27.json --pretty false
run_gate 29-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 30-biome-repeat pnpm -C src/frontend check
run_gate 31-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 32-production-build-repeat pnpm -r --if-present run build
run_gate 33-phase13-16-repeat node src/frontend/scripts/phase13-16-audit.mjs
run_gate 34-phase17-22-repeat node src/frontend/scripts/phase17-22-audit.mjs
run_gate 35-phase23-27-repeat node src/frontend/scripts/phase23-27-audit.mjs
run_gate 36-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 37-security-repeat node src/frontend/scripts/security-audit.mjs
run_gate 38-deployment-repeat-2 node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 39-caffeine-build caffeine build
run_gate 40-protected-final sha256sum -c PHASE23_27_PROTECTED_HASHES.sha256
run_gate 41-phase9ef-final node src/frontend/scripts/phase9ef-audit.mjs
run_gate 42-phase10-12-final node src/frontend/scripts/phase10-12-audit.mjs
run_gate 43-phase13-16-final node src/frontend/scripts/phase13-16-audit.mjs
run_gate 44-phase17-22-final node src/frontend/scripts/phase17-22-audit.mjs
run_gate 45-phase23-27-final node src/frontend/scripts/phase23-27-audit.mjs
run_gate 46-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 47-security-final node src/frontend/scripts/security-audit.mjs
run_gate 48-deployment-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE23_27_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 23-27 product-moat final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Project: 01a0eede-0034-73f9-b74b-97f65dbe4fde / ChessAnvil"
  echo "Public indexable route invariant: 197"
  echo "Child sitemap invariant: 8"
  echo "Phase 23: Universal Chess Evidence Graph"
  echo "Phase 24: Position DNA + private Chess Search"
  echo "Phase 25: Chess MRI + proof-of-improvement measurement"
  echo "Phase 26: blind analysis + evaluation/candidate/plan lab"
  echo "Phase 27: time management + game archetypes + session reports"
  echo "AI/API rule: no AI/LLM integration and no new required external API/WebSocket/XHR/fetch path"
  echo "Result: all 48 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase23-27-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase23-27-validation-logs' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
{
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/49-final-handoff.log"

echo
echo "Phase 23-27 product-moat gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
