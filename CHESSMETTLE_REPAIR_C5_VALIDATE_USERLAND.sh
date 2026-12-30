#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

: "${CHESSMETTLE_RELEASE_ORIGIN:?Set CHESSMETTLE_RELEASE_ORIGIN to the final deployed HTTPS origin}"
DEVICE_EVIDENCE="${CHESSMETTLE_R5_DEVICE_EVIDENCE:-$ROOT/CHESSMETTLE_REPAIR_R5_DEVICE_EVIDENCE.json}"
R5_OPERATOR_EVIDENCE="${CHESSANVIL_PHASE8_OPERATOR_EVIDENCE:-$ROOT/CHESSANVIL_PHASE8_OPERATOR_EVIDENCE.json}"
C5_OPERATOR_EVIDENCE="${CHESSMETTLE_C5_OPERATOR_EVIDENCE:-$ROOT/CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE.json}"

corepack enable
pnpm install --frozen-lockfile

# Source and adversarial release contracts.
pnpm --dir src/frontend repair-c5:audit

# Dependency-backed quality gates. One canonical report covers the exact same revision.
node src/frontend/scripts/repair-c5-official-gates.mjs
pnpm --dir src/frontend repair-c5:built

# Physical-device and deployed-runtime evidence. Missing evidence is a block.
node src/frontend/scripts/repair-r5-device-evidence-audit.mjs --required "$DEVICE_EVIDENCE"
CHESSANVIL_PHASE8_OPERATOR_EVIDENCE="$R5_OPERATOR_EVIDENCE" node src/frontend/scripts/phase8-operator-evidence-audit.mjs
node src/frontend/scripts/repair-c5-operator-evidence-audit.mjs --required --file="$C5_OPERATOR_EVIDENCE"
node src/frontend/scripts/phase8-live-pwa-audit.mjs --origin="$CHESSMETTLE_RELEASE_ORIGIN" --json="$ROOT/CHESSMETTLE_REPAIR_C5_LIVE_PWA.json"

# Fail-closed production-provider/corpus declarations remain part of certification.
pnpm --dir src/frontend phase6:audit
node src/frontend/scripts/repair-c5-release-status.mjs --require-production

cat > "$ROOT/CHESSMETTLE_REPAIR_C5_PRODUCTION_CERTIFICATION.txt" <<CERT
ChessMettle Repair C5 production certification: PASS
Origin: $CHESSMETTLE_RELEASE_ORIGIN
Device evidence: $DEVICE_EVIDENCE
R5 operator evidence: $R5_OPERATOR_EVIDENCE
C5 operator evidence: $C5_OPERATOR_EVIDENCE
Certified at: $(date -u +%Y-%m-%dT%H:%M:%SZ)
CERT
printf '\nC5 PRODUCTION CERTIFICATION PASS\n'
