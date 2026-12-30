#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
for bin in node pnpm caffeine; do command -v "$bin" >/dev/null || { echo "$bin is required" >&2; exit 2; }; done

: "${VITE_SUPPORT_EMAIL:=${VITE_SUPPORT_EMAIL:-}}"
: "${VITE_SUPPORT_URL:=${VITE_SUPPORT_URL:-}}"
if [[ -z "$VITE_SUPPORT_EMAIL" && -z "$VITE_SUPPORT_URL" ]]; then
  echo "BLOCK: configure a monitored VITE_SUPPORT_EMAIL or HTTPS VITE_SUPPORT_URL before launch certification." >&2
  exit 1
fi
if [[ -n "$VITE_SUPPORT_URL" && "$VITE_SUPPORT_URL" != https://* ]]; then
  echo "BLOCK: VITE_SUPPORT_URL must use https://" >&2
  exit 1
fi

DEVICE_EVIDENCE="${CHESSMETTLE_DEVICE_EVIDENCE:-CHESSMETTLE_REPAIR_R5_DEVICE_EVIDENCE.json}"
if [[ ! -f "$DEVICE_EVIDENCE" ]]; then
  echo "BLOCK: physical-device evidence is required for R5 launch certification: $DEVICE_EVIDENCE" >&2
  echo "Capture at least three mobile sessions using window.__CHESSMETTLE_PERFORMANCE_EVIDENCE__()." >&2
  exit 1
fi

echo "== Toolchain =="
node --version
pnpm --version
caffeine --version || true

echo "== Dependency remediation from R3 =="
if [[ "${CHESSMETTLE_SKIP_DEP_REFRESH:-0}" != "1" ]]; then
  ./CHESSANVIL_REPAIR_R3_REFRESH_DEPENDENCIES_USERLAND.sh
else
  pnpm install --frozen-lockfile --ignore-scripts
fi

echo "== Caffeine install/build/check =="
caffeine install
caffeine build
caffeine check --fix

echo "== Official frontend gates =="
pnpm --dir src/frontend fix
pnpm --dir src/frontend typecheck
pnpm --dir src/frontend check
pnpm --dir src/frontend test

echo "== Cumulative repair gates =="
pnpm --dir src/frontend repair-r1:audit
pnpm --dir src/frontend repair-r2:audit
pnpm --dir src/frontend repair-r3:audit
pnpm --dir src/frontend repair-r4:audit
pnpm --dir src/frontend repair-r5:content
pnpm --dir src/frontend repair-r5:audit
pnpm --dir src/frontend phase4-engine:audit
pnpm --dir src/frontend phase5-corpus:audit

echo "== Authoritative backend/Candid parity =="
pnpm --dir src/frontend phase8:candid

echo "== Exact final build =="
caffeine build

echo "== Dependency advisory evidence =="
pnpm audit --json > CHESSMETTLE_REPAIR_R5_PNPM_AUDIT.json || true
node src/frontend/scripts/repair-r3-dependency-triage-audit.mjs CHESSMETTLE_REPAIR_R5_PNPM_AUDIT.json

echo "== Real-device evidence =="
node src/frontend/scripts/repair-r5-device-evidence-audit.mjs --required "$DEVICE_EVIDENCE"

echo "== Stable baseline identity =="
sha256sum .old/src/backend/dist/backend.most

echo "SOURCE/BUILD/DEVICE GATES PASS"
echo "Next: caffeine preview --build, then run:"
echo "  CHESSMETTLE_LIVE_ORIGIN=https://<draft-host> ./CHESSMETTLE_REPAIR_R5_LIVE_AUDIT.sh"
