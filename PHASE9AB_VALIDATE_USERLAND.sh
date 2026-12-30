#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase9ab-validation-logs"
rm -rf "$LOG_DIR"
mkdir -p "$LOG_DIR"

run_gate() {
  local name="$1"
  shift
  echo
  echo "===== $name ====="
  "$@" 2>&1 | tee "$LOG_DIR/${name}.log"
}

command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required in UserLAnd." >&2; exit 1; }
command -v caffeine >/dev/null 2>&1 || { echo "Caffeine CLI is required in UserLAnd." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required in UserLAnd." >&2; exit 1; }
command -v zip >/dev/null 2>&1 || { echo "zip is required in UserLAnd." >&2; exit 1; }

run_gate 01-protected-preflight sha256sum -c PHASE9AB_PROTECTED_HASHES.sha256
run_gate 02-phase7-learning-source node src/frontend/scripts/phase7-learning-audit.mjs --source-only
run_gate 03-phase7-deep-source node src/frontend/scripts/phase7-deep-tools-audit.mjs --source-only
run_gate 04-phase8-source node src/frontend/scripts/phase8-audit.mjs --source-only
run_gate 05-phase9ab-source node src/frontend/scripts/phase9ab-audit.mjs --source-only
run_gate 06-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 07-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 08-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ]; then
  run_gate 09-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/09-caffeine-install.log"
fi

run_gate 10-biome-fix pnpm -C src/frontend fix
run_gate 11-protected-after-format sha256sum -c PHASE9AB_PROTECTED_HASHES.sha256
run_gate 12-typecheck pnpm -C src/frontend typecheck
run_gate 13-biome pnpm -C src/frontend check
run_gate 14-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 15-production-build pnpm -r --if-present run build
run_gate 16-phase7-learning-built node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 17-phase7-deep-built node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 18-phase8-built node src/frontend/scripts/phase8-audit.mjs
run_gate 19-phase9ab-built node src/frontend/scripts/phase9ab-audit.mjs
run_gate 20-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 21-security-audit node src/frontend/scripts/security-audit.mjs
run_gate 22-deployment-baseline-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 23-caffeine-check caffeine check --fix
run_gate 24-protected-after-check sha256sum -c PHASE9AB_PROTECTED_HASHES.sha256

# Caffeine repair must not change product behavior or protected deployment state.
run_gate 25-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 26-biome-repeat pnpm -C src/frontend check
run_gate 27-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 28-production-build-repeat pnpm -r --if-present run build
run_gate 29-phase7-learning-repeat node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 30-phase7-deep-repeat node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 31-phase8-repeat node src/frontend/scripts/phase8-audit.mjs
run_gate 32-phase9ab-repeat node src/frontend/scripts/phase9ab-audit.mjs
run_gate 33-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 34-security-repeat node src/frontend/scripts/security-audit.mjs

run_gate 35-caffeine-build caffeine build
run_gate 36-protected-final sha256sum -c PHASE9AB_PROTECTED_HASHES.sha256
run_gate 37-phase7-learning-final node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 38-phase7-deep-final node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 39-phase8-final node src/frontend/scripts/phase8-audit.mjs
run_gate 40-phase9ab-final node src/frontend/scripts/phase9ab-audit.mjs
run_gate 41-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 42-security-final node src/frontend/scripts/security-audit.mjs
run_gate 43-deployment-baseline-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE9AB_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 9A + 9B final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Project: 01a0eede-0034-73f9-b74b-97f65dbe4fde / ChessAnvil"
  echo "Public indexable route invariant: 197"
  echo "Child sitemap invariant: 8"
  echo "Phase 8A: persistent player intelligence + error fingerprint"
  echo "Phase 8B: practical difficulty/fragility + counterfactual Stockfish"
  echo "Phase 8C: calculation trainer + weekly coach + adaptive sparring"
  echo "Phase 8D: explicit import + bounded local auto-review automation"
  echo "Phase 9A: adaptive search + hash budgeting + two-pass verification + bounded cache"
  echo "Phase 9B: stability + confidence + PV tree + conservative motifs + disagreement detection"
  echo "Privacy: review ledger/import queue/mistake positions remain device-local"
  echo "Result: all 43 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase9ab-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase9ab-validation-logs' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"

{
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/44-final-handoff.log"

echo
echo "Phase 9A/9B gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
