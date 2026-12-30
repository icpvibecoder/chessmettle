#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
python3 "$ROOT/scripts/verify_manifests.py"
echo "REVIEW: source/manifests are ready, but no training is run by default."
echo "Provide audited bounded data and explicit trainer configuration before invoking task-specific training scripts."
