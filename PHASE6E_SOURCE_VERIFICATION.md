# ChessAnvil Phase 6E Source Verification

## Base
Built directly and cumulatively from `chessanvil-phase6d-source-ready.zip`.

## Scope discipline
Phase 6E is final validation/handoff only. Comparison against the Phase 6D base shows no existing project file was modified. The only additions are:

- `PHASE6E_HANDOFF.md`
- `PHASE6E_RELEASE_CHECKLIST.md`
- `PHASE6E_SOURCE_AUDIT.json`
- `PHASE6E_VALIDATE_USERLAND.sh`
- `src/frontend/scripts/final-release-audit.mjs`

## Source-level gates completed in this environment
- Protected Caffeine manifests/backend/types/migrations/real `.old` baseline: **PASS** (all SHA-256 values unchanged).
- ChessAnvil project identity: **PASS** (`01a0eede-0034-73f9-b74b-97f65dbe4fde`).
- Real deployed stable baseline: **PASS** (`.old/src/backend/dist/backend.most`, 1899 bytes).
- Migration chain: **PASS** (two original migrations preserved).
- Stockfish 19 lite-single manifest/hash/WASM integrity: **PASS**.
- Stockfish loader uniqueness: **PASS** (one JS loader, one WASM; no legacy `stockfish.js`).
- Public sitemap topology: **PASS** (8 child sitemaps, 197 unique URLs).
- robots.txt canonical sitemap and `/404` exclusion: **PASS**.
- Source security audit: **PASS**.
- Deployment-baseline audit: **PASS**.
- Phase 6E validator shell syntax: **PASS**.
- Phase 6E final-release audit JavaScript syntax: **PASS**.

## Deferred to UserLAnd
This sandbox does not contain the project npm dependency tree or the Caffeine CLI, so the following are deliberately not claimed as completed here:

- TypeScript typecheck
- Biome project check
- Vitest regression suite
- production Vite build
- emitted-asset Phase 6E release audit
- `caffeine check --fix`
- full `caffeine build`
- final validated ZIP generation

Run `./PHASE6E_VALIDATE_USERLAND.sh` in UserLAnd. It blocks packaging unless every final gate succeeds.
