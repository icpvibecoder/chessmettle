#!/usr/bin/env bash
set -euo pipefail
ORIGIN="${CHESSMETTLE_LIVE_ORIGIN:-${1:-}}"
if [[ -z "$ORIGIN" ]]; then
  echo "Usage: CHESSMETTLE_LIVE_ORIGIN=https://your-draft-or-live-host $0" >&2
  exit 2
fi
ORIGIN="${ORIGIN%/}"
command -v curl >/dev/null || { echo "curl is required" >&2; exit 2; }

tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
pass(){ printf 'PASS %s\n' "$1"; }
fail(){ printf 'BLOCK %s\n' "$1" >&2; exit 1; }

fetch(){ local path="$1" out="$2"; local code; code=$(curl -sS -L -o "$out" -w '%{http_code}' "$ORIGIN$path"); [[ "$code" == "200" ]] || fail "$path returned HTTP $code"; }
for route in / /analysis /training /intelligence /reference; do
  f="$tmp/$(echo "$route" | tr '/?' '__').html"; fetch "$route" "$f"; pass "direct load $route";
done

grep -q 'ChessMettle' "$tmp/_.html" || fail "homepage does not contain ChessMettle"
! grep -q 'ChessAnvil' "$tmp/_.html" || fail "homepage still contains ChessAnvil"
pass "live homepage brand"

grep -Eqi 'noindex[^>]*nofollow|noindex, *nofollow' "$tmp/_intelligence.html" || fail "/intelligence direct shell is not noindex"
grep -Eqi 'noindex[^>]*nofollow|noindex, *nofollow' "$tmp/_reference.html" || fail "/reference direct shell is not noindex"
pass "private direct-load noindex shells"

fetch '/site.webmanifest' "$tmp/manifest.json"
grep -q '"ChessMettle"' "$tmp/manifest.json" || fail "PWA manifest not rebranded"
grep -q 'chessmettle-logo' "$tmp/manifest.json" || fail "PWA manifest still points at old icons"
pass "PWA brand assets"

fetch '/.well-known/ii-app-metadata' "$tmp/ii.json"
grep -q '"name": "ChessMettle"' "$tmp/ii.json" || fail "II metadata name missing"
grep -q 'chessmettle-logo.dim_512x512.png' "$tmp/ii.json" || fail "II metadata logo missing"
meta_headers=$(curl -sSI "$ORIGIN/.well-known/ii-app-metadata" | tr -d '\r')
printf '%s\n' "$meta_headers" | grep -Eqi '^content-type: *application/json' || fail "II metadata Content-Type is not application/json"
printf '%s\n' "$meta_headers" | grep -Eqi '^access-control-allow-origin: *\*' || fail "II metadata CORS header missing"
logo_headers=$(curl -sSI "$ORIGIN/assets/generated/chessmettle-logo.dim_512x512.png" | tr -d '\r')
printf '%s\n' "$logo_headers" | grep -Eqi '^access-control-allow-origin: *\*' || fail "II logo CORS header missing"
pass "Internet Identity metadata and CORS"

fetch '/sw.js' "$tmp/sw.js"
grep -q 'chessmettle-static-v1-r4' "$tmp/sw.js" || fail "new service-worker cache version missing"
pass "service worker rebrand/update path"

echo "LIVE AUDIT PASS — $ORIGIN"
