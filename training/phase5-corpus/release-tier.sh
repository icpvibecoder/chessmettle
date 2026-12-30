#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
TIER="${1:-}"
INPUT_ROOT="${PHASE48B_INPUT_ROOT:-}"
OUTPUT_ROOT="${CORPUS_OUTPUT_ROOT:-}"
PARENT_VERSION="${PARENT_VERSION:-}"
if [[ ! "$TIER" =~ ^(10m|25m|50m|100m)$ ]]; then echo "usage: $0 10m|25m|50m|100m" >&2; exit 2; fi
if [[ -z "$INPUT_ROOT" || -z "$OUTPUT_ROOT" ]]; then echo "Set PHASE48B_INPUT_ROOT and CORPUS_OUTPUT_ROOT." >&2; exit 2; fi
CONFIG="$ROOT_DIR/training/phase5-corpus/${TIER}-production-config.json"
VERSION="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).releaseVersion)' "$CONFIG")"
ARGS=(build --input "$INPUT_ROOT" --output "$OUTPUT_ROOT" --config "$CONFIG")
if [[ -n "$PARENT_VERSION" ]]; then ARGS+=(--parent-version "$PARENT_VERSION"); fi
node "$ROOT_DIR/training/phase48d/scale-corpus.mjs" "${ARGS[@]}"
node "$ROOT_DIR/training/phase48d/scale-corpus.mjs" validate --output "$OUTPUT_ROOT" --version "$VERSION" --config "$CONFIG" --deep-dedup
echo "Validated $TIER candidate $VERSION. Publish only after evidence/puzzle/evaluation roots also pass Phase48H deep validation."
