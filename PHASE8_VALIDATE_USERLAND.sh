#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase8-validation-logs"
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

run_gate 01-protected-preflight sha256sum -c PHASE8_PROTECTED_HASHES.sha256
run_gate 02-phase7-learning-source node src/frontend/scripts/phase7-learning-audit.mjs --source-only
run_gate 03-phase7-deep-source node src/frontend/scripts/phase7-deep-tools-audit.mjs --source-only
run_gate 04-phase8-source node src/frontend/scripts/phase8-audit.mjs --source-only
run_gate 05-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 06-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 07-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ]; then
  run_gate 08-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/08-caffeine-install.log"
fi

run_gate 09-biome-fix pnpm -C src/frontend fix
run_gate 10-protected-after-format sha256sum -c PHASE8_PROTECTED_HASHES.sha256
run_gate 11-typecheck pnpm -C src/frontend typecheck
run_gate 12-biome pnpm -C src/frontend check
run_gate 13-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 14-production-build pnpm -r --if-present run build
run_gate 15-phase7-learning-built node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 16-phase7-deep-built node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 17-phase8-built node src/frontend/scripts/phase8-audit.mjs
run_gate 18-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 19-security-audit node src/frontend/scripts/security-audit.mjs
run_gate 20-deployment-baseline-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 21-caffeine-check caffeine check --fix
run_gate 22-protected-after-check sha256sum -c PHASE8_PROTECTED_HASHES.sha256

# Caffeine repair must not change product behavior or protected deployment state.
run_gate 23-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 24-biome-repeat pnpm -C src/frontend check
run_gate 25-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 26-production-build-repeat pnpm -r --if-present run build
run_gate 27-phase7-learning-repeat node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 28-phase7-deep-repeat node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 29-phase8-repeat node src/frontend/scripts/phase8-audit.mjs
run_gate 30-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 31-security-repeat node src/frontend/scripts/security-audit.mjs

run_gate 32-caffeine-build caffeine build
run_gate 33-protected-final sha256sum -c PHASE8_PROTECTED_HASHES.sha256
run_gate 34-phase7-learning-final node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 35-phase7-deep-final node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 36-phase8-final node src/frontend/scripts/phase8-audit.mjs
run_gate 37-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 38-security-final node src/frontend/scripts/security-audit.mjs
run_gate 39-deployment-baseline-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE8_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 8 final validation"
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
  echo "Privacy: review ledger/import queue/mistake positions remain device-local"
  echo "Result: all 39 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase8-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase8-validation-logs' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"

{
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/40-final-handoff.log"

echo
echo "Phase 8 gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
