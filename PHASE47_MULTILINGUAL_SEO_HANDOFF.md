# ChessAnvil Phase 47 — Multilingual SEO Architecture

Revision: `phase47-multilingual-seo-2026-10-03`

## Scope

Phase 47 adds one shared multilingual SEO/content layer for English, French, Russian and Simplified Chinese without creating separate engines, apps, user stores or country domains. It is additive to the existing ChessAnvil frontend and keeps chess analysis/training CTAs pointed at the shared application systems.

Locales:

- `/en/` — `en`
- `/fr/` — `fr`
- `/ru/` — `ru`
- `/zh-hans/` — `zh-Hans`

The registry is already shaped for future `es`, `de`, `pt`, `ja`, `pl` and `zh-hant` additions.

## Implemented

- Stable semantic page IDs independent of public slugs.
- **24 semantic page clusters / 96 published localized URLs** (24 × 4 locales).
- Fully localized page body, metadata, headings, breadcrumbs, FAQs, CTAs, alt text, internal anchors and JSON-LD fields for the seeded clusters.
- Stable locale-aware routing and equivalent-page language switching with ordinary crawlable `<a href>` links.
- No browser-language forced redirects; a dismissible suggestion remembers manual preference.
- Self canonical per localized URL.
- Reciprocal `en`, `fr`, `ru`, `zh-Hans` plus `x-default` hreflang clusters.
- Runtime `<html lang>` plus crawler-visible prerendered HTML generation during production build.
- Locale sitemaps under `/sitemaps/` plus migration-safe preservation of the established sitemap surface.
- Shared chess terminology registry with aliases/search aliases.
- Publishing lifecycle types: DRAFT → TRANSLATED → TERMINOLOGY_CHECKED → SEO_CHECKED → CHESS_ACCURACY_CHECKED → PUBLISHED.
- PUBLISHED-only sitemap/hreflang/prerender behavior.
- Localized navigation on locale routes; internal content links remain in the active locale.
- Unknown localized URLs use the existing noindex 404 experience and are never emitted into locale sitemaps.
- Automated Phase 47 SEO consistency gate and static-prerender gate.

## Seeded semantic clusters

The first release covers the locale home/hubs, Play entry, Sicilian Defense, IQP glossary entry and core ChessAnvil product features including Chess MRI, Position DNA, Personal Curriculum, Why Not, Conversion & Defense, Endgame Mastery, Human Calculation Profiler, Repertoire Intelligence, Chess Digital Twin, Meta-Coach, Practical Chess Lab and Advanced Thinking Lab.

## Existing SEO preserved

The existing Phase 28–32 source audit reports 240 established public SEO URLs. Phase 47 adds 96 locale-prefixed URLs, so the sitemap index currently discovers **336 unique URLs** while migration is additive. This avoids silently deleting older English URLs. A later controlled migration may redirect mapped legacy English equivalents to `/en/` after production/indexation evidence; Phase 47 does not make that destructive migration automatically.

## Validation in this execution environment

PASS:

- Phase 47 source multilingual audit: all source categories pass.
- Phase 47 static HTML prerender smoke: 96 locale `index.html` artifacts generated and audited for self-canonical, reciprocal hreflang, correct `<html lang>`, localized H1/body and `inLanguage` JSON-LD.
- Existing Phase 28–32 SEO source audit.
- Existing final-release source audit.
- Stockfish vendor asset integrity.
- Caffeine deployment baseline source audit.
- TypeScript/TSX parser validation for all Phase 47 new/modified source files.
- Node syntax validation for Phase 47 and touched SEO audit scripts.

REVIEW in this container:

- Full dependency-backed TypeScript typecheck, Biome, Vitest and real Vite production build because `pnpm`/project `node_modules` are not installed here.
- Caffeine CLI `check --fix` / `build`. These are included in `PHASE47_VALIDATE_USERLAND.sh`.
- Live deployed HTTP-status/crawler smoke against `https://chessanvil.com`; static generation does not itself prove edge-server status behavior.

## Baseline provenance

The full Phase 45 Major Engine archive is not exposed as bytes in the current Library/runtime. Only its reports/checksum are available. The newest accessible complete ChessAnvil source archive was the Phase 33 EXTREME validation-ready ZIP (SHA-256 `a17abecf107b89b8c12dd74bed5439843b1d177cea111e7a1b7306dd1f96f6e8`).

Therefore two artifacts are returned:

1. A complete **Phase 47 reference source build** based on that accessible full source.
2. A **Phase 47 integration overlay/patch** intended for the user's actual latest Phase 45 tree. It uses dry-run patching and must fail rather than overwrite later conflicting files.

This package does **not** claim to contain the unavailable Phase 45 full-engine assets/code. Phase 45 engine status remains separate.
