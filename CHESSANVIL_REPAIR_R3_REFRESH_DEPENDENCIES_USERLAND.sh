#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

command -v node >/dev/null || { echo "node is required" >&2; exit 2; }
command -v pnpm >/dev/null || { echo "pnpm is required" >&2; exit 2; }

echo "== Confirm the source package starts from its shipped lockfile =="
pnpm install --frozen-lockfile --ignore-scripts

echo "== Add narrow security overrides for compatible transitive patch lines =="
node <<'NODE'
const fs = require('node:fs');
const path = 'package.json';
const pkg = JSON.parse(fs.readFileSync(path, 'utf8'));
pkg.pnpm ??= {};
pkg.pnpm.overrides ??= {};
Object.assign(pkg.pnpm.overrides, {
  seroval: '^1.5.3',
  nanoid: '^3.3.18',
  browserslist: '^4.28.7',
});
fs.writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`);
NODE

echo "== Move direct release tooling to patched branches =="
pnpm --dir src/frontend add -D 'vite@^6.4.3' 'vitest@^4.1.11' 'postcss@^8.5.23'

# Regenerate/prune the lock after removed direct dependencies and the narrow
# transitive security overrides. Do not broadly upgrade unrelated product deps.
pnpm install --no-frozen-lockfile --ignore-scripts

echo "== Dependency audit after refresh =="
pnpm audit --json > CHESSANVIL_REPAIR_R3_PNPM_AUDIT_AFTER_REFRESH.json || true
node src/frontend/scripts/repair-r3-dependency-triage-audit.mjs \
  CHESSANVIL_REPAIR_R3_PNPM_AUDIT_AFTER_REFRESH.json

echo "Dependency refresh/triage gate passed."
