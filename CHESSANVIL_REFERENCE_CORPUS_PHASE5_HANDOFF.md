# ChessAnvil Phase 5 — Reference Corpus + User-Facing Cleanup

## Baseline

Built cumulatively on `chessanvil-phase4-full-engine-activation-source-ready.zip`.

Preserved:
- Phase 1 site-wide mobile compression and progressive disclosure.
- Phase 2 Intelligence Center, feature discovery, deep links, progress overview.
- Phase 3 first-use/demo, multilingual controls, PWA, entitlement and analytics polish.
- Phase 4 Quick/Deep/Maximum engine activation/fallback architecture.
- October 5 deployment repairs, real `.old` backend baseline and current migration chain.
- Phase 45 objective-engine authority and Phase 48 corpus/evidence architecture.
- 336 existing indexable public URLs; `/reference` is a product route and is `noindex`.

## Product work completed

### 1. Reference Game Explorer

Added `/reference` as a non-indexable product route.

Users can:
- paste a FEN;
- search an exact normalized position;
- see exact matching-game count;
- compare White win / draw / Black win rates;
- see common continuations and frequencies;
- see representative games when returned by the active corpus.

Human move popularity remains separate from engine evaluation. Missing corpus evidence remains unavailable rather than being estimated.

### 2. Analysis integration

Deep Analysis now has a **Reference** tab. The reference query runs only after the user presses **Find matches**. Local play/analysis/training remain usable when the corpus is unavailable.

For ordinary human-reference queries, ChessAnvil hashes the normalized FEN locally and sends the position hash rather than the raw FEN. Query requests omit credentials and referrer information.

### 3. Runtime corpus connection

Added a product-facing runtime repository over the existing Phase 48 storage/index boundaries.

Runtime configuration:
- `VITE_CORPUS_STORAGE_BASE_URL`
- `VITE_CORPUS_QUERY_BASE_URL`

The query gateway contract is documented at `training/phase5-corpus/QUERY_GATEWAY_CONTRACT.md`.

### 4. 10M → 100M release kit

Added operator configs for:
- 10M
- 25M
- 50M
- 100M

The configs use the existing Phase 48B/D/E/F/H ingestion, indexing, evidence and deep-validation pipeline. `training/phase5-corpus/release-tier.sh` builds and validates a chosen tier from a real licensed Phase 48B input root.

The target configs are not product claims. The UI reads exact totals only from an active validated release.

### 5. User-facing implementation-note cleanup

Removed player-visible phase numbers and internal engineering language from normal product surfaces, including:
- Phase labels such as “Phase 7E–7I”, “Phase 15”, “Phase 24”, etc.;
- WASM / worker / UCI / SharedArrayBuffer / manifest discussion;
- “existing implementation” / duplicate-demo wording;
- detailed engine deployment/readiness explanation.

Player-facing engine copy is now limited to practical concepts such as **Quick**, **Deep**, **Maximum**, availability, fallback and what action the player can take.

Technical implementation details remain in source comments, audits and operator/handoff documentation rather than normal UI.

### 6. Navigation

Reference Explorer is discoverable through:
- Intelligence directory / global feature search;
- desktop navigation;
- mobile navigation;
- Deep Analysis Reference tab.

It is not added to the five-item mobile thumb bar, preserving Phase 1 navigation density.

## Validation performed

- Phase 5 reference/corpus audit: **20/20 PASS**.
- Phase 4 engine audit: **15/15 PASS**.
- Phase 3 activation/native polish: **96/96 PASS**.
- Phase 2 intelligence discovery: **39/39 PASS**.
- Phase 1 mobile UX: **38/38 PASS**.
- Native activation: **241/241 PASS**.
- Product metrics: **28/28 PASS**.
- Monetization: **24/24 PASS**.
- Search/mobile: **143/143 PASS**.
- Multilingual source SEO: **PASS**.
- Phase 48H architecture: **18/18 PASS**.
- Phase 8 release integrity source audit: **8/8 PASS**.
- Public indexable URL inventory remains **336**.
- TypeScript/TSX syntax parse: **389 files / 0 syntax errors**.
- Phase 48D scale fixture: **PASS**.
- Phase 48E evidence fixture: **PASS**.
- Phase 48F position evidence fixture: **PASS**.
- Phase 48G personal intelligence fixture: **PASS**.
- Phase 48H storage/runtime fixture: **PASS**.
- `src/backend` is byte-for-byte unchanged from Phase 4.
- `.old/src/backend/dist/backend.most` SHA-256 remains `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`.

## Honest production status

This package does **not** contain a real 10M/25M/50M/100M game database. Bulk corpus bytes deliberately remain outside the CaffeineAI application ZIP.

Current certified production reference corpus remains:
- exact accessible games: **not certified**;
- qualified tier: **NONE**;
- 100M claim: **false**.

The product will automatically expose exact verified counts and reference evidence after a real release is mounted through the configured storage/query endpoints and passes Phase 48H deep production validation.

## UserLand deployment gates

Run `./CHESSANVIL_REFERENCE_CORPUS_PHASE5_VALIDATE_USERLAND.sh` from the project root. Dependency-backed typecheck, Biome, Vitest, Vite build, Caffeine check, full Stockfish vendoring and any real-corpus deep validation must still be run in the deployment environment.
