# ChessAnvil Phase 5 — Advertising + Monetization Infrastructure

## Outcome

Phase 5 replaces the old empty advertising placeholder with a real, fail-closed AdSense-capable runtime while preserving the Free/Premium entitlement boundary, private/local-first chess workflows, multilingual SEO, Phase 4 measurement, Phase 48 corpus architecture, and the real stable backend baseline.

Source implementation status: **PASS**  
Production/provider certification status: **REVIEW** until the real publisher account, approved consent configuration, Caffeine migration compile, dependency-backed build, deployed ads.txt, and real provider requests are verified.

## What changed

### 1. Real provider runtime

`src/frontend/src/lib/monetization/ads-provider.ts` now provides:

- AdSense provider configuration
- publisher/ad-unit validation
- one lazy provider-script loader
- one request path for manual responsive ad units
- native advertising labels for en/fr/ru/zh-Hans
- a hard denylist for Account, Analyze, Train, Play, Puzzles, Repertoire, Intelligence and Mistakes product surfaces
- fail-closed consent/provider readiness

`ContentAdSlot.tsx` now renders a real AdSense `<ins class="adsbygoogle">` only when:

1. `VITE_ADS_ENABLED=true`
2. current entitlement is ad-eligible Free
3. entitlement resolution has completed
4. the current route is safe for an ad
5. publisher and slot IDs are valid
6. `VITE_ADS_CMP_READY=true`
7. `VITE_ADS_CONSENT_MODE=certified-cmp`

Premium never loads the provider and does not merely hide an already-requested ad.

### 2. Conservative placement policy

Ads are limited to public/editorial surfaces:

- Learn articles
- public game studies, after the board/study content rather than beside controls
- research notes
- localized feature/opening/glossary editorial pages

No slots were added to Play, Analyze or Training. Product/private path defense also blocks accidental future placement on those routes.

### 3. ads.txt

The repository contains no invented publisher ID. `public/ads.txt` is only a source marker.

At build time `phase5-ads-output.mjs` converts the real configured `ca-pub-*` account identifier to the required `pub-*` seller record and writes the production `dist/ads.txt` line.

### 4. Consent and disclosure

The Privacy page now explains the advertising boundary and the fact that provider requests remain disabled until an approved consent path is configured.

The code does not claim that ChessAnvil's own UI is a certified CMP. The release flag must only be enabled after the publisher configures the required approved CMP/provider consent flow.

### 5. Aggregate monetization measurement

The existing identity-free Phase 4 collector now accepts:

- `ad_slot_eligible`
- `ad_request_started`
- `ad_request_failed`

The Account admin dashboard adds ad-eligible slots, provider requests, and request-failure ratios alongside activation/retention metrics. No chess content or user identity is added to the payload.

A new append-only Motoko migration preserves Phase 4 aggregate rows while expanding the stable event variant. See `CHESSANVIL_PHASE5_BACKEND_MIGRATION_REVIEW.md`.

## Build-time configuration

Use `src/frontend/.env.ads.example` as the variable contract. Do not enable ads until real values are available:

```text
VITE_ADS_ENABLED=true
VITE_AD_PROVIDER=adsense
VITE_ADS_PUBLISHER_ID=ca-pub-<REAL_ACCOUNT_ID>
VITE_ADS_SLOT_CONTENT=<REAL_SLOT_ID>
VITE_ADS_SLOT_SUMMARY=<REAL_SLOT_ID>
VITE_ADS_SLOT_BETWEEN_MODULES=<REAL_SLOT_ID>
VITE_ADS_CMP_READY=true
VITE_ADS_CONSENT_MODE=certified-cmp
```

With advertising disabled, the production build emits a disabled `ads.txt` marker and makes no ad-provider request. With ads enabled but incomplete configuration, the build fails.

## Source validation completed here

- Phase 5 monetization audit: 24/24 PASS
- Phase 36 source compatibility after explicit Phase 5 supersession: PASS
- Phase 1 release integrity: PASS
- Phase 2 localized-output source repair: PASS
- Phase 3 native activation: 241/241 PASS
- Phase 4 product metrics: 28/28 PASS
- multilingual registry/SEO source audit: PASS
- SEO/activation/retention repair audit: PASS
- Phase 5 security source audit: PASS
- real deployment baseline: PASS
- Stockfish Lite asset integrity: PASS
- Phase 48H source architecture: PASS
- TypeScript 5.8.3 syntax/transpile: 367 TS/TSX implementation files, 0 errors
- enabled-but-incomplete ad configuration: correctly BLOCKS
- disabled ads.txt output smoke: PASS

## Still REVIEW

- real AdSense account/site approval
- real publisher/ad-unit IDs
- certified CMP/provider consent configuration in the publisher account
- real ad requests/fill and provider-console earnings
- Motoko migration compile against the restored `.old` baseline
- generated Candid parity after `caffeine check --fix`
- dependency-backed TypeScript/Biome/Vitest/Vite build
- Caffeine preview/build and payload gate
- live `/ads.txt` retrieval and provider authorization status

No revenue, RPM, fill-rate or approval claim is made from source implementation alone.
