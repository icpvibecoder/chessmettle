# ChessAnvil Phase 6E Handoff

## Purpose
Phase 6E is the final release-validation and handoff phase built cumulatively on Phase 6D. It intentionally adds no new product surface, routes, backend state, migrations, dependencies, authentication paths, or external executable code.

## Final release gates
- Re-verify every protected Caffeine manifest, backend source/type, migration and the real deployed `.old` stable-memory baseline before and after Caffeine checks/builds.
- Re-run TypeScript, Biome and the complete Vitest regression suite.
- Run the production Vite build twice: before and after `caffeine check --fix`.
- Run a full `caffeine build` as the final local deployment-compatibility build gate.
- Run a dedicated Phase 6E release audit against source and emitted production assets.
- Preserve the validated 197-route / 8-child-sitemap public SEO surface.
- Verify one canonical production origin, one canonical per indexable page, one H1 per indexable page, dedicated noindex/no-canonical 404 artifacts, and no private/transient sitemap URLs.
- Verify no source maps, no external executable scripts, no forbidden preview/development hosts, and the Phase 6D performance budget report remains within thresholds.
- Verify Stockfish 19 lite-single manifest hashes, one JS loader, one WASM binary, and absence of the legacy `stockfish.js` entrypoint.
- Package a cumulative `chessanvil-phase6e-validated.zip` only after every gate succeeds.

## Deployment rule
Use the Phase 6E validated ZIP or its validated working tree for the next Caffeine draft. Do not merge it onto an older clone that lacks the real `.old/src/backend/dist/backend.most` baseline.

## Guardrails preserved
- No protected file is intentionally modified in Phase 6E.
- No backend schema or migration change.
- No dependency change.
- No new indexable route.
- No CDN executable code.
- Internet Identity remains the account authentication path.
- Stockfish remains same-origin and pinned.
