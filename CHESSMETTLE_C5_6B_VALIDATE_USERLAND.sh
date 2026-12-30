#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required. Enable/install the project-pinned package manager before qualification." >&2
  exit 2
fi

if [ ! -d src/frontend/node_modules ]; then
  pnpm install --frozen-lockfile
fi

SOURCE_IDENTITY="$(find . -type f \
  -not -path './src/frontend/node_modules/*' \
  -not -path './src/frontend/dist/*' \
  -not -path './.git/*' \
  -print0 | sort -z | xargs -0 sha256sum | sha256sum | awk '{print $1}')"
export CHESSMETTLE_SOURCE_IDENTITY="$SOURCE_IDENTITY"

echo "Source identity: $SOURCE_IDENTITY"
node src/frontend/scripts/repair-c56b-source-audit.mjs
node src/frontend/scripts/repair-c5-adversarial-probes.cjs
node src/frontend/scripts/repair-c5-official-gates.mjs
node src/frontend/scripts/repair-c5-release-status.mjs || true

echo "C5.6B official gates completed. Inspect CHESSMETTLE_REPAIR_C5_OFFICIAL_GATES.json and CHESSMETTLE_REPAIR_C5_RELEASE_STATUS.json."
