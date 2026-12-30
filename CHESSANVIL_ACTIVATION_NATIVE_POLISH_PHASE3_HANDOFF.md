# ChessAnvil Roadmap Phase 3 — Activation + Native Product Polish

## Baseline

Built directly on `chessanvil-phase2-intelligence-discovery-navigation-source-ready.zip`.

This is the **new roadmap Phase 3**, not a replacement for the older historical Phase 3 native-activation work already present in the repository. It extends that earlier work and preserves Phase 1 mobile compression, Phase 2 intelligence discovery, Phase 45 engine/runtime source, Phase 48A–H corpus/evidence architecture, multilingual SEO, monetization guardrails, Caffeine/ICP project files and the real `.old` stable backend baseline.

## What this phase changes

### 1. First-use analysis is explicit

`/analysis` no longer opens with a sample PGN silently prefilled as though it were user data.

Fresh state is empty and now offers an explicit **Run demo analysis** path using a short built-in game with a concrete blunder. The demo is labelled as demo data, is instrumented separately as `analysis.demo`, and does not fabricate personal history.

The analysis surface also adds:

- local Stockfish startup state
- explicit empty-PGN and empty-FEN guidance
- structured error state
- demo recovery action
- clear-input recovery action
- localized copy for all of the above in English, French, Russian and Simplified Chinese

### 2. Starter training persists

The starter mate-in-one remains the first-value training path for a fresh user, but completion now persists in local storage under:

`chessanvil.activation.starter.v1`

A refresh therefore does not falsely treat the same user as brand-new again. Starter activation also records `onboarding_start` in the existing privacy-conscious local event stream while preserving the existing aggregate `task_started`, `training_started` and `training_completed` semantics.

### 3. Better Play startup/fallback states

`/play/computer` now explains when:

- local Stockfish is still initializing; or
- the labelled local fallback is being used.

The copy explicitly avoids presenting fallback search as full Stockfish strength. These messages are native across all four published product locales.

### 4. Language control is persistent

The compact language menu and full language switcher are now available from ordinary routes too; the user no longer has to enter `/ru`, `/fr`, `/zh-hans`, `/analysis`, `/training`, etc. before discovering language controls.

Behavior is intentionally conservative:

- on a semantic localized SEO route, switching follows the real registry-backed localized URL;
- on a shared product route, switching updates the product `?lang=` state;
- on a legacy/non-localized route, switching persists the product-language preference without inventing a new public URL.

No new indexable locale routes are created.

### 5. PWA/offline polish

The existing PWA implementation is completed at the product-UX layer rather than replaced.

Added:

- global offline status
- install affordance when the browser exposes `beforeinstallprompt`
- service-worker update-ready notification
- explicit waiting-worker activation via `SKIP_WAITING`
- safe reload on `controllerchange`
- versioned static cache bump
- install-time cache of manifest/favicon/192px/512px app icons/offline page
- manifest shortcuts for Play, Analyze, Train and Intelligence

Private/core workflows (`/account`, `/analysis`, `/training`, `/intelligence`, `/play`, etc.) remain excluded from navigation caching. The offline page remains `noindex,nofollow` and does not claim private account/chess data is available from cache.

### 6. Premium / launch-access semantics cleaned up

`PREMIUM_COMING_SOON` is no longer treated as a magic switch that unlocks **future, unshipped** Premium feature IDs.

Rules after Phase 3:

- all **currently released** ChessAnvil features remain available during launch;
- Free may show advertising only when the existing provider/consent/path gates allow it;
- historical ad-free launch markers stay ad-free;
- Premium billing remains disabled;
- future Premium capabilities remain unavailable until they actually ship;
- no placeholder entitlement silently unlocks unbuilt functionality.

The Account plan card now explains this directly.

### 7. Aggregate funnel is more useful without a backend migration

No new stable metric variants were introduced. The existing privacy-safe aggregate rows are now grouped by semantic entry prefix to show separate:

- Play starts
- Analysis starts → usable analysis result rate
- Training starts → completed-drill rate

This improves funnel interpretation while preserving the current folded product-metrics migration and backend stable state.

## Native product-copy coverage

The four published product locales now keep key parity for the new Phase 3 core copy. Analysis, Play and Training continue to use the same registry-backed `useProductUi()` / `useProductLocale()` path.

## Deployment repair preservation

Verified unchanged from Phase 2:

- `src/backend` — no Phase 3 changes
- `.old/src/backend/dist/backend.most` SHA-256: `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`
- superseded `20261004_105500.mo` remains absent
- folded `20261004_125500.mo` remains present
- no `chessanvil.local` product origin
- 336 public URL inventory remains unchanged

## Source validation completed here

- Phase 3 activation/native polish audit: **96/96 PASS**
- historical native activation audit: **241/241 PASS**
- Phase 1 mobile UX audit: **38/38 PASS**
- Phase 2 intelligence discovery audit: **39/39 PASS**
- Phase 7 search/mobile audit: **143/143 PASS**
- release-integrity audit: **PASS**
- deployment baseline audit: **PASS**
- final release source audit: **PASS**
- security source audit: **PASS**
- multilingual source audit: **PASS**
- SEO/activation/retention source audit: **PASS**
- product metrics audit: **PASS**
- monetization audit: **24/24 PASS**
- Phase 48H architecture/source audit: **18/18 PASS**
- TypeScript/TSX parser: **385 files, 0 syntax-error files**
- backend source diff against Phase 2: **empty**

## Remaining deployment-environment gates

This container does not contain the project-installed `node_modules`, pnpm runtime or Caffeine CLI. The global TypeScript compiler therefore cannot perform the real project typecheck because `node` and `vite/client` type packages are absent.

Run the included validator in UserLAnd/Caffeine to complete:

1. frozen pnpm install
2. full TypeScript typecheck
3. Biome
4. Vitest
5. production Vite/build pipeline
6. built security/deployment/PWA audits
7. `caffeine check --fix`
8. Caffeine preview/build/deploy
9. optional live PWA audit against the deployed origin

## Guardrails

Phase 3 does **not**:

- add or claim a production 10M/100M corpus
- activate absent Lc0/Maia/full Stockfish assets
- fabricate Syzygy/runtime readiness
- add indexable SEO routes
- change backend stable state
- remove Phase 1 progressive disclosure
- replace Phase 2 intelligence navigation
- weaken Internet Identity, cloud snapshot, ad-consent, canonical, hreflang or true-404 protections
