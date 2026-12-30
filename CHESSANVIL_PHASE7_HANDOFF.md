# ChessAnvil Phase 7 — Search Growth, Editorial, Mobile & Return UX

## Result

Phase 7 extends the cumulative Phase 6 source without adding indexable routes. Source implementation is **PASS**; production/device certification remains **REVIEW** until the dependency-backed Caffeine/Vite suite and deployed Android/browser checks run.

## Search and editorial depth

- Kept the public inventory fixed at **240 legacy + 96 localized = 336 URLs**.
- Added worked, pre-JavaScript lesson depth to existing high-value rule pages: castling, en passant, stalemate, checkmate, candidate moves and repetition.
- Added move-by-move checkpoints to the existing Sicilian Defense, London System and Caro-Kann pages.
- Added organization-level editorial review, methodology, editorial-policy and correction links to learning, opening and research surfaces.
- Added native editorial-review copy for every currently published locale; the Phase 7 audit derives the locale inventory from the authoritative registry and fails if a published locale lacks this copy.
- Added a real `/contact` issue form on the existing route. It uses `VITE_SUPPORT_EMAIL` only when a valid support mailbox is deliberately configured; otherwise it creates a copyable report. No email address is fabricated in source.
- Removed visitor-facing Phase 3x/4x implementation labels and stale Phase 35/36 pricing language from audited public/product surfaces.
- No query-demand claims were invented. Search Console prioritization remains a production follow-up when a ChessAnvil property is available.

## Mobile bundle and return work

The global header/footer/language controls previously imported the complete multilingual SEO page registry. Phase 7 generates `runtime-locales.json` from the authoritative registry at build time and uses that compact manifest for shared chrome. The full registry remains available to the lazy localized SEO route only.

Current raw source sizes:

- Full multilingual registry: see `CHESSANVIL_PHASE7_STATUS.json`.
- Compact runtime locale/navigation manifest: see the same status file.

The generated manifest preserves all published locale equivalents and task targets; it is not a second hand-maintained source of truth.

A local-only return cue stores only a known task `pathname` (never query strings or chess content) and offers the user a direct way back to the most recent Play/Analyze/Train-style task.

## PWA / offline

Phase 7 adds a real versioned service worker and offline fallback:

- navigation stays network-first;
- private/product paths such as Account, Analysis, Training, Play and Repertoire are never runtime-cached by the service worker;
- `ads.txt` and the service worker itself are excluded from runtime asset caching;
- only same-origin static scripts/styles/fonts/images are eligible for the static cache;
- old `chessanvil-static-*` cache versions are deleted on activation;
- the offline page is `noindex,nofollow` and is not in any sitemap;
- private sync data and ad responses are not cached.

The manifest now has a stable app `id`, explicit `scope`, install start URL, and 192px/512px icons.

## Validation completed here

- Phase 7 source audit: **143/143 PASS**.
- Phase 7 built/static smoke audit: **10/10 PASS** on a source-shell prerender smoke (not a substitute for the real Vite build).
- TypeScript parser/transpile: **375 implementation TS/TSX files, 0 syntax errors**.
- Phase 1 release integrity: PASS.
- Phase 2 source repair: PASS; synthetic final-output smoke: 96/96 localized body/schema identity plus clean 404.
- Phase 3 native activation: PASS.
- Phase 4 aggregate metrics: PASS.
- Phase 5 monetization source: PASS.
- Phase 6 production-qualification source: PASS with corpus tier `NONE` and Deep/Maximum still REVIEW.
- Multilingual source audit: PASS.
- SEO/activation/retention repair audit: PASS.
- Real `.old` deployment baseline: PASS.
- Stockfish Lite asset integrity: PASS.
- Phase 48H architecture/failure-isolation source gates: PASS.
- Historical Phase 36 source compatibility audit: PASS.

## Mandatory production follow-up

Run `./CHESSANVIL_PHASE7_VALIDATE_USERLAND.sh` in the real UserLAnd project environment. It requires the normal Caffeine stable-upgrade check, dependency-backed TypeScript/Biome/Vitest/Vite build, final Phase 2/47/7 built-output audits, security/performance gates and Caffeine preview build. Real Android CWV, board-first-usable, worker startup/cancellation/memory and live service-worker offline/update behavior remain device/browser evidence, not source claims.
