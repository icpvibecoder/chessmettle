# ChessAnvil Roadmap Phase 4 — Full Engine Activation

## Baseline
Built directly on `chessanvil-phase3-activation-native-product-polish-source-ready.zip`.
All Phase 1 mobile compression, Phase 2 intelligence discovery, Phase 3 activation/native polish, multilingual SEO, PWA, analytics, monetization, Caffeine/ICP deployment repairs, `.old` stable baseline, Phase 45 architecture and Phase 48 corpus architecture are preserved.

## What changed

### 1. Honest tier fallback chain
`Phase45EngineSession.search()` now provides a complete explicit fallback ladder:

- Quick → bundled Stockfish 19 Lite
- Deep → full single-thread Stockfish 19 when genuinely present; otherwise explicit Quick/Lite fallback
- Maximum → full multithread when genuinely usable; otherwise Deep; if Deep is also unavailable, explicit Quick/Lite fallback

Requested and actual modes remain separate in provenance. Lite is never labelled Deep or Maximum.

### 2. Runtime engine-readiness preflight
Added `src/frontend/src/lib/phase45/engine-readiness.ts`.

It checks:
- full Stockfish asset manifest presence/shape
- pinned v19/GPL metadata
- full single/multithread asset records and SHA-256 fields
- browser `crossOriginIsolated`
- `SharedArrayBuffer`
- logical-core availability
- optional same-origin Lc0/Maia configuration

It deliberately does not download large WASM binaries merely to render readiness UI.

### 3. User-visible readiness panel
Added `EngineReadinessPanel` inside the real Deep Analysis surface.
Users can see whether Quick, Deep, Maximum, Lc0, Maia and Syzygy are actually ready/configured/fallback-only on the current deployment/device.

### 4. Full Stockfish acquisition/verification path
Preserved and promoted the pinned Phase 45 vendoring flow:

- `pnpm phase4-engine:vendor-stockfish`
- `pnpm phase4-engine:verify-assets`
- `pnpm phase4-engine:audit`

Vendoring targets Stockfish.js 19.0.0, records local hashes, and requires the GPL notice. A local verified asset directory can also be supplied through `PHASE45_STOCKFISH_ASSET_DIR`.

### 5. Optional providers remain bounded
Lc0 and Maia remain disabled unless a same-origin provider is explicitly configured with exact artifact identity, SHA-256, runtime and licence information. Their output cannot vote with, average into, or override Stockfish objective scores.

Syzygy remains an optional exact root probe for eligible <=7-piece positions and is not required for core local engine analysis.

## Current operational truth
This build environment has the verified bundled Stockfish 19 Lite assets, but it does **not** contain the full single/multithread Stockfish binaries or qualified Lc0/Maia checkpoints.

Therefore:
- Quick: PASS / operational now
- Deep: source-ready, runtime REVIEW until real full assets are vendored and verified
- Maximum: source-ready, runtime REVIEW until full assets + browser isolation/threading are verified
- Lc0: REVIEW until a real qualified provider/checkpoint exists
- Maia: REVIEW until a real qualified provider/checkpoint exists
- Syzygy: optional root-probe capability; not a core engine dependency

This is intentional. Phase 4 does not fabricate binaries or promote unverified models.

## Preservation evidence
- Phase 4 dedicated source audit: 15/15 PASS
- TypeScript/TSX syntax parse: 387 files, 0 parse errors
- Phase 1 mobile audit: 38/38 PASS
- Phase 2 intelligence audit: 39/39 PASS
- Phase 3 activation audit: 96/96 PASS
- Native activation: 241/241 PASS
- Product metrics: 28/28 PASS
- Monetization: 24/24 PASS
- Search/mobile: 143/143 PASS
- Multilingual source SEO: PASS
- Release-integrity inventory: 336 URLs preserved
- Phase 48H source-only audit: 18/18 PASS
- backend Phase 3 → Phase 4 diff: empty
- `.old/src/backend/dist/backend.most` SHA-256 unchanged: `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`

## Deployment completion
Run `CHESSANVIL_ENGINE_PHASE4_VALIDATE_USERLAND.sh` in UserLAnd.
For actual Deep/Maximum activation, set `PHASE4_VENDOR_FULL_ENGINE=1` or provide `PHASE45_STOCKFISH_ASSET_DIR`, then run the validator. After deployment, set `CHESSANVIL_ORIGIN` so the validator can smoke-test the live single-thread and multithread workers.
