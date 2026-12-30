# ChessAnvil Phase 2 — Multilingual HTML + SEO Output Repair

Date: 2026-10-04

## Scope

Phase 2 extends `chessanvil-phase1-release-integrity-build-gates-source-ready.zip`. It repairs the confirmed P0 generator interaction where the legacy public prerenderer first populated `dist/index.html`, then the multilingual prerenderer attempted to replace only an empty `<div id="root"></div>`. That second step could not replace nested homepage HTML, so localized metadata changed while the visible body and homepage schema leaked into all localized output.

## Implementation

- Added `src/frontend/scripts/static-html-shell.mjs` as the pristine static-document renderer.
- `phase47-prerender-locales.mjs` now extracts only Vite runtime CSS/module asset tags from the existing emitted page and constructs every localized document from scratch.
- The generated 404 is also constructed from the pristine shell and contains no canonical, hreflang or page JSON-LD.
- `vite.config.js` now runs localized prerender immediately after the legacy public prerender and before forbidden-host, security, deployment-baseline and performance gates.
- The official frontend `build` command explicitly reruns the final multilingual SEO, forbidden-host, security, deployment-baseline and performance checks after syncing public sitemap artifacts.
- `phase47-seo-audit.mjs` now verifies exact registry H1 output, semantic/locale identity markers, one page-identity JSON-LD graph, no inherited homepage schema, same-locale static links, and genuine 404 output.
- `phase2-localized-output-audit.mjs` adds a dedicated regression gate so the empty-root regex and incorrect build ordering cannot silently return.
- The earlier SEO/activation/retention source audit was updated to recognize social metadata emitted through the shared static shell rather than requiring the tags to be literal strings inside the Phase 47 generator.

## Validation completed here

Static output smoke uses a minimal Vite-compatible shell plus the real public and multilingual generators. It is deliberately not described as a dependency-backed Vite build.

- 96/96 localized outputs: exact registry H1.
- 96/96 localized outputs: semantic page ID and locale identity.
- 96/96 localized outputs: exactly one page-specific JSON-LD graph.
- 0 inherited English-homepage WebPage schemas.
- 96/96 localized outputs: at least one same-locale static link.
- French home H1: `Forgez un jeu plus solide`.
- Generated 404: genuine `Page not found` body; no canonical, hreflang or JSON-LD.
- Phase 2 source audit: PASS.
- Multilingual source and built-output smoke audit: PASS.
- Phase 1 release-integrity audit: PASS (10/10).
- Real `.old` stable baseline audit: PASS.
- SEO/activation/retention repair source audit: PASS.
- Security source/static-smoke audit: PASS.
- Forbidden-host final-output smoke: PASS.
- Phase 48H source architecture audit: PASS.
- TypeScript 5.8.3 parser/transpile scan: 359 implementation TS/TSX files, 0 syntax errors.

## Remaining production certification

The current execution environment does not provide project `pnpm` dependencies, Biome, Vitest, Vite CLI or the Caffeine CLI. Therefore the following remain REVIEW rather than being claimed as PASS:

1. dependency-backed full TypeScript project check;
2. Biome project check;
3. full Vitest suite;
4. real Vite production build using the official `build` command;
5. final security/performance/payload checks against that real Vite output;
6. Caffeine `check --fix` and preview/build;
7. deployed HTTP verification, including a true server-side 404 status and live canonical/hreflang/schema crawl.

Run `./CHESSANVIL_PHASE2_VALIDATE_USERLAND.sh` in the normal UserLAnd/Caffeine environment to execute those gates.

## Preservation

No engine, Stockfish, Phase 48 corpus implementation, backend state schema, generated binding, entitlement, billing or public URL was intentionally changed in Phase 2. Bulk corpus data remains external.
