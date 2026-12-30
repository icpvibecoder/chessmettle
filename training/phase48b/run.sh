#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
exec node --no-warnings "$HERE/corpus-ingest.mjs" "$@"
