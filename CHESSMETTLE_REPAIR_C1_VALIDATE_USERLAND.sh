#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if ! command -v node >/dev/null 2>&1; then
  echo "BLOCK: Node.js is required." >&2
  exit 2
fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "BLOCK: pnpm is required. Install/enable pnpm, then rerun this validator." >&2
  exit 2
fi

printf '\n== Install locked dependencies ==\n'
pnpm install --frozen-lockfile

printf '\n== C1 source gate ==\n'
pnpm --dir src/frontend repair-c1:audit

printf '\n== C1 focused regressions ==\n'
pnpm --dir src/frontend exec vitest run \
  src/__tests__/repair-c1-evidence-integrity.test.ts \
  src/__tests__/phase19-22-closed-loop.test.ts \
  src/__tests__/phase37-39.test.ts \
  --environment jsdom

printf '\n== Full typecheck ==\n'
pnpm run typecheck

printf '\n== Full test suite ==\n'
pnpm run test

printf '\n== Biome/source check ==\n'
pnpm run check

printf '\n== Production build and inherited gates ==\n'
pnpm run build

if command -v caffeine >/dev/null 2>&1; then
  printf '\n== Caffeine project check ==\n'
  caffeine check
else
  printf '\nNOTE: caffeine CLI not found; caffeine check was not run.\n'
fi

printf '\nC1 CONNECTED VALIDATION PASS\n'
