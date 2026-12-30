#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase47-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
run_gate(){ local name="$1"; shift; echo; echo "===== $name ====="; "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; }
for cmd in node sha256sum zip python3; do command -v "$cmd" >/dev/null 2>&1 || { echo "$cmd is required." >&2; exit 1; }; done

run_gate 00-protected-baseline sha256sum -c PHASE47_PROTECTED_HASHES.sha256
run_gate 01-phase47-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run_gate 02-phase28-32-source node src/frontend/scripts/phase28-32-seo-audit.mjs --source-only
run_gate 03-release-source node src/frontend/scripts/final-release-audit.mjs --source-only
run_gate 04-stockfish-integrity node src/frontend/scripts/verify-stockfish-assets.mjs
run_gate 05-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs

for cmd in pnpm caffeine; do command -v "$cmd" >/dev/null 2>&1 || { echo "$cmd is required for production validation (UserLAnd/Caffeine environment)." >&2; exit 1; }; done
if [ ! -d node_modules ] || [ ! -d src/frontend/node_modules ] || [ ! -x src/frontend/node_modules/.bin/tsc ]; then
  run_gate 06-caffeine-install caffeine install
else
  echo "Dependencies already installed" | tee "$LOG_DIR/06-caffeine-install.log"
fi
run_gate 07-typecheck pnpm -C src/frontend typecheck
run_gate 08-biome pnpm -C src/frontend check
run_gate 09-tests pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run_gate 10-production-build pnpm -r --if-present run build
run_gate 11-phase47-built node src/frontend/scripts/phase47-seo-audit.mjs
run_gate 12-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs
run_gate 13-release-built node src/frontend/scripts/final-release-audit.mjs
run_gate 14-security-built node src/frontend/scripts/security-audit.mjs
run_gate 15-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs
run_gate 16-caffeine-check caffeine check --fix
run_gate 16b-protected-after-check sha256sum -c PHASE47_PROTECTED_HASHES.sha256
run_gate 17-typecheck-repeat pnpm -C src/frontend typecheck
run_gate 18-phase47-repeat node src/frontend/scripts/phase47-seo-audit.mjs
run_gate 19-caffeine-build caffeine build
run_gate 20-phase47-final node src/frontend/scripts/phase47-seo-audit.mjs

REPORT="$ROOT/PHASE47_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 47 multilingual SEO final validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Node: $(node --version)"
  echo "pnpm: $(pnpm --version)"
  echo "Caffeine: $(caffeine --version 2>/dev/null || true)"
  node - <<'NODE'
const fs=require('fs');
const r=JSON.parse(fs.readFileSync('src/frontend/public/phase47-route-manifest.json','utf8'));
console.log(`Semantic page IDs: ${r.semanticPageCount}`);
console.log(`Localized published routes: ${r.count}`);
console.log(`Locales: ${r.locales.map(x=>`${x.locale} (${x.hreflang})`).join(', ')}`);
NODE
  echo "Result: all production validation gates passed"
} > "$REPORT"

OUT="$HOME/chessanvil-phase47-multilingual-seo-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase47-validation-logs' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated ZIP: $OUT"
cat "$OUT.sha256"
