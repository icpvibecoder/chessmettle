#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
: "${CHESSMETTLE_RELEASE_ORIGIN:?Set CHESSMETTLE_RELEASE_ORIGIN to the exact final deployed HTTPS origin}"
: "${CHESSMETTLE_RELEASE_ARCHIVE_SHA256:?Set CHESSMETTLE_RELEASE_ARCHIVE_SHA256 to the SHA-256 of the exact C5.6C ZIP}"
DEVICE_EVIDENCE="${CHESSMETTLE_R5_DEVICE_EVIDENCE:-$ROOT/CHESSMETTLE_REPAIR_R5_DEVICE_EVIDENCE.json}"
R5_OPERATOR_EVIDENCE="${CHESSANVIL_PHASE8_OPERATOR_EVIDENCE:-$ROOT/CHESSANVIL_PHASE8_OPERATOR_EVIDENCE.json}"
C5_OPERATOR_EVIDENCE="${CHESSMETTLE_C5_OPERATOR_EVIDENCE:-$ROOT/CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE.json}"
if ! command -v pnpm >/dev/null 2>&1; then corepack enable; fi
pnpm install --frozen-lockfile
SOURCE_IDENTITY="$(find . -type f \
  -not -path './src/frontend/node_modules/*' \
  -not -path './src/frontend/dist/*' \
  -not -path './.git/*' \
  -not -name 'CHESSMETTLE_REPAIR_C5_OFFICIAL_*.log' \
  -not -name 'CHESSMETTLE_REPAIR_C5_OFFICIAL_GATES.json' \
  -not -name 'CHESSMETTLE_C5_6C_RELEASE_EVIDENCE.json' \
  -not -name 'CHESSMETTLE_C5_6C_FINAL_CERTIFICATION.json' \
  -print0 | sort -z | xargs -0 sha256sum | sha256sum | awk '{print $1}')"
export CHESSMETTLE_SOURCE_IDENTITY="$SOURCE_IDENTITY"
echo "C5.6C source identity: $SOURCE_IDENTITY"
node src/frontend/scripts/repair-c5-release-source-audit.mjs
node src/frontend/scripts/repair-c5-adversarial-probes.cjs
node src/frontend/scripts/repair-c5-official-gates.mjs
pnpm --dir src/frontend repair-c5:built
node src/frontend/scripts/repair-r5-device-evidence-audit.mjs --required "$DEVICE_EVIDENCE"
CHESSANVIL_PHASE8_OPERATOR_EVIDENCE="$R5_OPERATOR_EVIDENCE" node src/frontend/scripts/phase8-operator-evidence-audit.mjs
node src/frontend/scripts/repair-c5-operator-evidence-audit.mjs --required --file="$C5_OPERATOR_EVIDENCE"
node src/frontend/scripts/repair-c56c-live-origin-audit.mjs --origin="$CHESSMETTLE_RELEASE_ORIGIN"
pnpm --dir src/frontend phase6:audit
node src/frontend/scripts/repair-c56c-bind-evidence.mjs \
  --source-identity="$SOURCE_IDENTITY" \
  --archive-sha256="$CHESSMETTLE_RELEASE_ARCHIVE_SHA256" \
  --origin="$CHESSMETTLE_RELEASE_ORIGIN"
node src/frontend/scripts/repair-c56c-final-certification-audit.mjs
cat > "$ROOT/CHESSMETTLE_C5_6C_PRODUCTION_CERTIFICATION.txt" <<CERT
ChessMettle C5.6C production certification: PASS
Source identity: $SOURCE_IDENTITY
Archive SHA-256: $CHESSMETTLE_RELEASE_ARCHIVE_SHA256
Origin: $CHESSMETTLE_RELEASE_ORIGIN
Certified at: $(date -u +%Y-%m-%dT%H:%M:%SZ)
CERT
printf '\nC5.6C PRODUCTION CERTIFICATION PASS\n'
