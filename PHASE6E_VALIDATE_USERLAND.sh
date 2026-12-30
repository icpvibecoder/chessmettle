#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase6e-validation-logs"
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

run_gate 01-protected-preflight sha256sum -c PHASE6_PROTECTED_HASHES.sha256
run_gate 02-source-release-audit node src/frontend/scripts/final-release-audit.mjs --source-only

if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ]; then
  run_gate 03-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/03-caffeine-install.log"
fi

run_gate 04-typecheck pnpm -C src/frontend typecheck
run_gate 05-biome pnpm -C src/frontend check
run_gate 06-regression-tests pnpm -C src/frontend test
run_gate 07-production-build pnpm -r --if-present run build
run_gate 08-release-audit node src/frontend/scripts/final-release-audit.mjs
run_gate 09-caffeine-check caffeine check --fix
run_gate 10-protected-after-check sha256sum -c PHASE6_PROTECTED_HASHES.sha256

# Repeat the user-visible/runtime gates after Caffeine's repair/check pass.
run_gate 11-regression-repeat pnpm -C src/frontend test
run_gate 12-production-build-repeat pnpm -r --if-present run build
run_gate 13-release-audit-repeat node src/frontend/scripts/final-release-audit.mjs

# Full Caffeine build is the final local deployment-compatibility build gate.
run_gate 14-caffeine-build caffeine build
run_gate 15-protected-final sha256sum -c PHASE6_PROTECTED_HASHES.sha256
run_gate 16-final-release-audit node src/frontend/scripts/final-release-audit.mjs

OUT="$HOME/chessanvil-phase6e-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \
  \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' \) -prune \
  -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"

{
  echo "ChessAnvil Phase 6E final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  echo "Validated ZIP: $OUT"
  cat "$OUT.sha256"
} | tee "$LOG_DIR/17-final-handoff.log"

echo
echo "Phase 6E gates completed."
echo "Validated ZIP: $OUT"
echo "Checksum: $OUT.sha256"
