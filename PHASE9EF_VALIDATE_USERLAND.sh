#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase9ef-validation-logs"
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

run_gate 01-protected-preflight sha256sum -c PHASE9EF_PROTECTED_HASHES.sha256
run_gate 02-phase7-learning-source node src/frontend/scripts/phase7-learning-audit.mjs --source-only
run_gate 03-phase7-deep-source node src/frontend/scripts/phase7-deep-tools-audit.mjs --source-only
run_gate 04-phase8-source node src/frontend/scripts/phase8-audit.mjs --source-only
run_gate 05-phase9ab-source node src/frontend/scripts/phase9ab-audit.mjs --source-only
run_gate 06-phase9cd-source node src/frontend/scripts/phase9cd-audit.mjs --source-only
run_gate 07-phase9ef-source node src/frontend/scripts/phase9ef-audit.mjs --source-only
run_gate 08-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 09-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 10-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ]; then
  run_gate 11-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/11-caffeine-install.log"
fi

run_gate 12-biome-fix pnpm -C src/frontend fix
run_gate 13-protected-after-format sha256sum -c PHASE9EF_PROTECTED_HASHES.sha256
run_gate 14-typecheck pnpm -C src/frontend typecheck
run_gate 15-biome pnpm -C src/frontend check
run_gate 16-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 17-production-build pnpm -r --if-present run build
run_gate 18-phase7-learning-built node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 19-phase7-deep-built node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 20-phase8-built node src/frontend/scripts/phase8-audit.mjs
run_gate 21-phase9ab-built node src/frontend/scripts/phase9ab-audit.mjs
run_gate 22-phase9cd-built node src/frontend/scripts/phase9cd-audit.mjs
run_gate 23-phase9ef-built node src/frontend/scripts/phase9ef-audit.mjs
run_gate 24-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 25-security-audit node src/frontend/scripts/security-audit.mjs
run_gate 26-deployment-baseline-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 27-caffeine-check caffeine check --fix
run_gate 28-protected-after-check sha256sum -c PHASE9EF_PROTECTED_HASHES.sha256

run_gate 29-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 30-biome-repeat pnpm -C src/frontend check
run_gate 31-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 32-production-build-repeat pnpm -r --if-present run build
run_gate 33-phase7-learning-repeat node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 34-phase7-deep-repeat node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 35-phase8-repeat node src/frontend/scripts/phase8-audit.mjs
run_gate 36-phase9ab-repeat node src/frontend/scripts/phase9ab-audit.mjs
run_gate 37-phase9cd-repeat node src/frontend/scripts/phase9cd-audit.mjs
run_gate 38-phase9ef-repeat node src/frontend/scripts/phase9ef-audit.mjs
run_gate 39-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 40-security-repeat node src/frontend/scripts/security-audit.mjs

run_gate 41-caffeine-build caffeine build
run_gate 42-protected-final sha256sum -c PHASE9EF_PROTECTED_HASHES.sha256
run_gate 43-phase7-learning-final node src/frontend/scripts/phase7-learning-audit.mjs
run_gate 44-phase7-deep-final node src/frontend/scripts/phase7-deep-tools-audit.mjs
run_gate 45-phase8-final node src/frontend/scripts/phase8-audit.mjs
run_gate 46-phase9ab-final node src/frontend/scripts/phase9ab-audit.mjs
run_gate 47-phase9cd-final node src/frontend/scripts/phase9cd-audit.mjs
run_gate 48-phase9ef-final node src/frontend/scripts/phase9ef-audit.mjs
run_gate 49-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 50-security-final node src/frontend/scripts/security-audit.mjs
run_gate 51-deployment-baseline-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE9EF_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 9A + 9B + 9C + 9D + 9E + 9F final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Project: 01a0eede-0034-73f9-b74b-97f65dbe4fde / ChessAnvil"
  echo "Public indexable route invariant: 197"
  echo "Child sitemap invariant: 8"
  echo "Phase 9A: adaptive search + hash budgeting + two-pass verification + bounded cache"
  echo "Phase 9B: stability + confidence + PV tree + conservative motifs + disagreement detection"
  echo "Phase 9C: opponent modeling + human difficulty + private player-risk overlay + blunder causality"
  echo "Phase 9D: device calibration + search scheduler + strict transposition reuse + local-provider architecture"
  echo "Phase 9E: dynamic MultiPV + convergence + root/mate verification + bounded local endgame confidence"
  echo "Phase 9F: deterministic strategic signals + candidate explanations + defensive-resource detection"
  echo "Remote analysis: no cloud engine, external chess-analysis API or AI/LLM integration enabled for Phase 9E/9F"
  echo "Privacy: player evidence, device calibration and analysis cache remain device-local"
  echo "Result: all 51 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase9ef-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase9ef-validation-logs' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"

{
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/52-final-handoff.log"

echo
echo "Phase 9A/9B/9C/9D/9E/9F gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
