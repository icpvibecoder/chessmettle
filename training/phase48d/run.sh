#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
exec node --no-warnings "$ROOT/training/phase48d/scale-corpus.mjs" "$@"
