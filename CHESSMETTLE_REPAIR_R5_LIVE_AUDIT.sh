#!/usr/bin/env bash
set -euo pipefail
ORIGIN="${CHESSMETTLE_LIVE_ORIGIN:-${1:-}}"
[[ -n "$ORIGIN" ]] || { echo "Usage: CHESSMETTLE_LIVE_ORIGIN=https://your-draft-or-live-host $0" >&2; exit 2; }
[[ "$ORIGIN" == https://* ]] || { echo "BLOCK live origin must use HTTPS" >&2; exit 1; }
ORIGIN="${ORIGIN%/}"
command -v curl >/dev/null || { echo "curl is required" >&2; exit 2; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
pass(){ printf 'PASS %s\n' "$1"; }
fail(){ printf 'BLOCK %s\n' "$1" >&2; exit 1; }
fetch(){ local path="$1" out="$2"; local code; code=$(curl -sS -L -o "$out" -w '%{http_code}' "$ORIGIN$path"); [[ "$code" == "200" ]] || fail "$path returned HTTP $code"; }
for route in / /play/computer /en/play /contact /analysis /training /intelligence /reference; do f="$tmp/$(echo "$route" | tr '/?' '__').html"; fetch "$route" "$f"; pass "direct load $route"; done

grep -q 'ChessMettle' "$tmp/_.html" || fail "homepage does not contain ChessMettle"
! grep -q 'ChessAnvil' "$tmp/_.html" || fail "homepage still contains ChessAnvil"
pass "live ChessMettle brand"

grep -Eqi 'noindex[^>]*nofollow|noindex, *nofollow' "$tmp/_intelligence.html" || fail "/intelligence shell is not noindex"
grep -Eqi 'noindex[^>]*nofollow|noindex, *nofollow' "$tmp/_reference.html" || fail "/reference shell is not noindex"
pass "private direct-load shells"

direct_title=$(grep -oi '<title>[^<]*' "$tmp/_play_computer.html" | head -1 | sed 's/<title>//I')
localized_title=$(grep -oi '<title>[^<]*' "$tmp/_en_play.html" | head -1 | sed 's/<title>//I')
[[ -n "$direct_title" && -n "$localized_title" && "$direct_title" != "$localized_title" ]] || fail "Play product and English landing titles are not distinct"
pass "Play SEO intent separation"

fetch '/site.webmanifest' "$tmp/manifest.json"
grep -q '"ChessMettle"' "$tmp/manifest.json" || fail "PWA manifest not branded"
fetch '/.well-known/ii-app-metadata' "$tmp/ii.json"
grep -q '"name": "ChessMettle"' "$tmp/ii.json" || fail "II metadata not branded"
meta_headers=$(curl -sSI "$ORIGIN/.well-known/ii-app-metadata" | tr -d '\r')
printf '%s\n' "$meta_headers" | grep -Eqi '^content-type: *application/json' || fail "II metadata Content-Type is not application/json"
printf '%s\n' "$meta_headers" | grep -Eqi '^access-control-allow-origin: *\*' || fail "II metadata CORS missing"
pass "PWA and Internet Identity metadata"

fetch '/sw.js' "$tmp/sw.js"
grep -q 'chessmettle-static-v1-r5' "$tmp/sw.js" || fail "R5 service-worker cache version missing"
pass "R5 service-worker update path"

echo "R5 LIVE AUDIT PASS — $ORIGIN"
