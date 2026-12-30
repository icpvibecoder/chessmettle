#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG="$ROOT/multilingual-live-validation-logs"
rm -rf "$LOG" && mkdir -p "$LOG"
run(){ local n="$1"; shift; echo "===== $n ====="; "$@" 2>&1 | tee "$LOG/$n.log"; }
need(){ command -v "$1" >/dev/null 2>&1 || { echo "BLOCK: required command missing: $1" >&2; exit 2; }; }
for c in node sha256sum python3; do need "$c"; done

run 00-registry node src/frontend/scripts/phase47-prerender-locales.mjs --sync-public
run 01-multilingual-source node src/frontend/scripts/phase47-seo-audit.mjs --source-only
run 02-legacy-policy node src/frontend/scripts/multilingual-legacy-url-audit.mjs
run 03-seo-moat node src/frontend/scripts/phase28-32-seo-audit.mjs --source-only
run 04-final-source env CHESSANVIL_RELEASE_SOURCE_ONLY=1 node src/frontend/scripts/final-release-audit.mjs --source-only
run 05-stockfish node src/frontend/scripts/verify-stockfish-assets.mjs
run 06-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs
run 07-security-source env CHESSANVIL_SECURITY_SOURCE_ONLY=1 node src/frontend/scripts/security-audit.mjs
for phase in 48a 48b 48c 48d 48e 48f 48g 48h; do
  script="src/frontend/scripts/phase${phase}-corpus-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-pilot-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-scale-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-evidence-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-position-evidence-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-personal-intelligence-audit.mjs"
  [[ -f "$script" ]] || script="src/frontend/scripts/phase${phase}-production-audit.mjs"
  [[ -f "$script" ]] && run "08-$phase" node "$script"
done

need pnpm
run 20-frozen-install pnpm install --frozen-lockfile
run 21-typecheck pnpm -C src/frontend typecheck
run 22-biome pnpm -C src/frontend check
run 23-vitest pnpm -C src/frontend test -- --maxWorkers=1 --minWorkers=1
run 24-production-build pnpm -r --if-present run build
run 25-multilingual-built node src/frontend/scripts/phase47-seo-audit.mjs
run 26-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs
run 27-final-built node src/frontend/scripts/final-release-audit.mjs
run 28-security-built node src/frontend/scripts/security-audit.mjs
run 29-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs

need caffeine
run 30-caffeine-check caffeine check --fix
run 31-post-check-typecheck pnpm -C src/frontend typecheck
run 32-post-check-multilingual node src/frontend/scripts/phase47-seo-audit.mjs
run 33-caffeine-build caffeine build
run 34-final-multilingual node src/frontend/scripts/phase47-seo-audit.mjs
run 35-live-crawl node src/frontend/scripts/multilingual-live-crawl.mjs --origin=https://chessanvil.com

echo "FULLY LIVE-CERTIFIED MULTILINGUAL SEO"
