# ChessAnvil — SEO, Activation and Retention Repair — Resumed Handoff

## Basis
This package resumes from the Phase 45 Major Engine application and reapplies Phase 47 plus Phase 48A–H additively. It does not replace the newer app with the older multilingual reference tree.

## Repairs completed
- Registry-driven multilingual SEO remains authoritative; locale/page counts are discovered from the registry.
- Localized Play, Analyze and Train discovery links hand off to the real `/play/computer`, `/analysis` and `/training` product workflows.
- Product task target is stored per semantic page in the multilingual registry rather than inferred from translated slugs.
- Core play/analyze/train activation copy is registry-backed per published locale, with the selected locale carried into real product workflows without placing private PGN/FEN/account data in URLs.
- Locale home/hub pages expose crawlable same-locale directories; the source audit requires every published localized semantic page to be reachable from its locale home within three clicks.
- The twelve feature teaching blocks no longer share one generic repeated body. Each published locale receives page-specific teaching copy and a concrete study FEN; public example FENs can be opened in analysis.
- Static localized prerender now emits route-specific `og:title`, `og:description`, `og:url`, `og:locale`, `twitter:title`, and `twitter:description`.
- Training first value is moved above advanced diagnostics: due drill, fallback task path and game import appear before the diagnostic/lab stack. Advanced panels are visually collapsed behind progressive disclosure.
- `first_training_session` no longer fires on page mount. Local privacy-safe activation events distinguish analysis completion, mistake save, training start and training completion.
- Local analytics stores only event name/source/path/timestamp with a capped event history; no Principal, PGN, FEN, moves, search text or training evidence is stored in the analytics contract.
- The newer `/intelligence` route and Phase 45/48 source files remain present.
- Bulk corpus data remains external and is not bundled in the application source ZIP.

## Validation completed in this environment
PASS:
- registry-driven multilingual prerender/source audit
- legacy URL policy audit
- SEO/activation/retention repair audit
- Phase 48A, 48B, 48C, 48D, 48E, 48F, 48G and 48H source audits
- Phase 48G runtime tests
- Phase 48H storage/runtime tests
- TypeScript parser/transpile syntax check across all implementation `.ts`/`.tsx` files

## Environment-dependent release gates
REVIEW (not falsely certified here):
- dependency-backed full TypeScript project typecheck
- Biome lint/format gate
- Vitest full suite
- Vite production build and generated `dist` localized crawl
- Caffeine CLI `check --fix` / production build / payload-size gate
- deployed HTTP status/404/header/browser workflow validation
- real external production corpus roots and production-scale corpus validation

The current environment has Node and a global TypeScript compiler but no installed frontend `node_modules`, no `pnpm` executable and no Caffeine CLI, so those gates must be run in the normal networked UserLAnd/Caffeine environment before deployment.

## Production corpus honesty
Phase 48H architecture and tests pass, but real corpus availability/production-scale ingestion remains an external deployment gate. Do not mark fixture/test data as the 100M production corpus and do not copy bulk shards into this application package.
