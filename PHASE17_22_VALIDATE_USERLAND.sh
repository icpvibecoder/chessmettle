#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase17-22-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required in UserLAnd." >&2; exit 1; }
command -v caffeine >/dev/null 2>&1 || { echo "Caffeine CLI is required in UserLAnd." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required in UserLAnd." >&2; exit 1; }
command -v zip >/dev/null 2>&1 || { echo "zip is required in UserLAnd." >&2; exit 1; }

run_gate 01-protected-preflight sha256sum -c PHASE17_22_PROTECTED_HASHES.sha256
run_gate 02-phase9ef-source node src/frontend/scripts/phase9ef-audit.mjs --source-only
run_gate 03-phase10-12-source node src/frontend/scripts/phase10-12-audit.mjs --source-only
run_gate 04-phase13-16-source node src/frontend/scripts/phase13-16-audit.mjs --source-only
run_gate 05-phase17-22-source node src/frontend/scripts/phase17-22-audit.mjs --source-only
run_gate 06-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 07-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 08-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 09-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/09-caffeine-install.log"
fi

run_gate 10-focused-phase17-22-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase17-22.json --pretty false
run_gate 11-biome-fix pnpm -C src/frontend fix
run_gate 12-protected-after-format sha256sum -c PHASE17_22_PROTECTED_HASHES.sha256
run_gate 13-typecheck pnpm -C src/frontend typecheck
run_gate 14-biome pnpm -C src/frontend check
run_gate 15-regression-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 16-production-build pnpm -r --if-present run build
run_gate 17-phase9ef-built node src/frontend/scripts/phase9ef-audit.mjs
run_gate 18-phase10-12-built node src/frontend/scripts/phase10-12-audit.mjs
run_gate 19-phase13-16-built node src/frontend/scripts/phase13-16-audit.mjs
run_gate 20-phase17-22-built node src/frontend/scripts/phase17-22-audit.mjs
run_gate 21-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 22-security-audit node src/frontend/scripts/security-audit.mjs
run_gate 23-deployment-repeat node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 24-caffeine-check caffeine check --fix
run_gate 25-protected-after-check sha256sum -c PHASE17_22_PROTECTED_HASHES.sha256
run_gate 26-focused-repeat pnpm -C src/frontend exec tsc -p tsconfig.phase17-22.json --pretty false
run_gate 27-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 28-biome-repeat pnpm -C src/frontend check
run_gate 29-regression-repeat pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 30-production-build-repeat pnpm -r --if-present run build
run_gate 31-phase13-16-repeat node src/frontend/scripts/phase13-16-audit.mjs
run_gate 32-phase17-22-repeat node src/frontend/scripts/phase17-22-audit.mjs
run_gate 33-release-repeat node src/frontend/scripts/final-release-audit.mjs
run_gate 34-security-repeat node src/frontend/scripts/security-audit.mjs
run_gate 35-deployment-repeat-2 node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 36-caffeine-build caffeine build
run_gate 37-protected-final sha256sum -c PHASE17_22_PROTECTED_HASHES.sha256
run_gate 38-phase9ef-final node src/frontend/scripts/phase9ef-audit.mjs
run_gate 39-phase10-12-final node src/frontend/scripts/phase10-12-audit.mjs
run_gate 40-phase13-16-final node src/frontend/scripts/phase13-16-audit.mjs
run_gate 41-phase17-22-final node src/frontend/scripts/phase17-22-audit.mjs
run_gate 42-release-final node src/frontend/scripts/final-release-audit.mjs
run_gate 43-security-final node src/frontend/scripts/security-audit.mjs
run_gate 44-deployment-final node src/frontend/scripts/deployment-baseline-audit.mjs

REPORT="$ROOT/PHASE17_22_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 17-22 final validation on Phase 13-16 base"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Project: 01a0eede-0034-73f9-b74b-97f65dbe4fde / ChessAnvil"
  echo "Public indexable route invariant: 197"
  echo "Child sitemap invariant: 8"
  echo "Phase 17: Endgame Mastery + concept dependency/evidence graph"
  echo "Phase 18: Calculation thought-tree capture + fingerprint"
  echo "Phase 19: Repertoire recall/understanding/handling + risk"
  echo "Phase 20: Evidence-targeted adversarial sparring plan"
  echo "Phase 21: Retention probability + transfer levels + relapse"
  echo "Phase 22: Hierarchical capability model + adaptive curriculum"
  echo "Cross-phase: evidence ledger, confidence and recency weighting"
  echo "AI/API rule: no AI/LLM integration and no new required external API/WebSocket/XHR path"
  echo "Result: all 44 validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase17-22-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase17-22-validation-logs' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
{
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/45-final-handoff.log"

echo
echo "Phase 17-22 gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
