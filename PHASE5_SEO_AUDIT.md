# ChessAnvil Phase 5 SEO Audit

Date: 2026-09-30

## Result
**PASS for source/static SEO generation; deployment verification remains pending.**

## Generated search surface
- Indexable routes: **197**
- Prerendered routes: **197**
- Child sitemaps: **8**
- Sitemap URL uniqueness: PASS
- Title uniqueness across generated public routes: PASS
- Meta-description uniqueness across generated public routes: PASS
- Exactly one H1 per generated route: PASS
- Canonical URLs matched `https://chessanvil.com` route paths: PASS
- `/account` and transient query-state URLs excluded: PASS
- Forbidden preview/development hosts in generated output: PASS

## Route categories
- core: 20
- endgames: 9
- games: 20
- learn: 59
- openings: 39
- reference: 16
- tactics: 16
- tools: 18

## Data/link assets
- `chessanvil-opening-reference-v1.json`: 39 records.
- `chessanvil-opening-reference-v1.csv`: 39 records.
- Dataset includes methodology, provenance/limitations metadata and citation-oriented fields.
- Generated social image: 1200×630 PNG.

## Architecture
Public SEO HTML is generated at build time from controlled source data. The generated HTML contains title, description, canonical, robots, H1, visible explanatory content, internal links and JSON-LD before React runs. Private/user-specific routes are not part of the prerender manifest.

## Important deployment check
The final Caffeine/Vite build must be inspected to ensure prerendered pages preserve the actual hashed module/CSS asset references emitted by Vite. The local handoff container does not include the project dependency tree or Caffeine CLI, so the authoritative end-to-end check is the UserLAnd `caffeine build` + preview.
