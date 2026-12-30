# ChessMettle — Conservative Technical Repair + SEO Growth Phase

**Prepared:** 19 November 2026  
**Scope:** supplied ChessMettle source archive, generated `dist/`, and 19 November 2026 Google Search Console exports.

## Release status

**Candidate prepared; production release is not certified.** The source and existing prerendered output have been updated conservatively. The available archive has no installed project dependencies, package manager executable, or Caffeine CLI, so a complete application build, Vitest run, Caffeine preview, and browser/device acceptance pass could not be performed. Do not deploy this candidate until those gates pass in the project's normal Caffeine environment.

## 1. Search Console baseline

The supplied Pages export shows the following page-level results for the six priority URLs. All six had zero clicks in this export.

| Page | Clicks | Impressions | Average position |
|---|---:|---:|---:|
| Backward Pawn | 0 | 454 | 10.50 |
| Can You Castle Out of Check | 0 | 108 | 18.86 |
| Can King Capture a Piece | 0 | 78 | 12.27 |
| Bishop on Long Diagonal | 0 | 64 | 10.48 |
| Rook Lift | 0 | 32 | 9.56 |
| Threefold Repetition | 0 | 44 | 23.73 |

Useful query-level context from the Queries export:

- `backward pawn`: 460 impressions, average position 9.84.
- Castling questions include `can you castle while in check` (12 impressions, position 21.92) and `can you castle out of check` (5 impressions, position 72.20), plus smaller long-tail variants.
- Rook-lift variants total 22 impressions across the displayed query rows, led by `rook lift` (15 impressions, position 9.60).
- Threefold-repetition variants total 17 impressions across the displayed query rows, led by `threefold repetition` (15 impressions, position 21.20).
- The export's displayed top-query rows do not surface a specific Bishop-on-Long-Diagonal query; page-level impressions still justify a careful content completeness pass.

These are historical Search Console observations, not a promise of future rankings or clicks.

## 2. Page-by-page changes

### 1. Backward Pawn — `/learn/backward-pawn`

**Before:** Existing title and H1 already lead with the target concept. The page already contained a substantial explanation, attacking and defensive plans, examples, five FAQs and three prerendered FEN examples. Its weakness was not lack of word count; it needed sharper distinctions and a more concise search description.

**Changes:**
- Kept title, H1 and URL unchanged.
- Rewrote the meta description to: “Learn to identify a backward pawn, understand the weak square in front of it, and build practical plans to attack or defend this common chess pawn structure.”
- Added a dedicated backward-pawn-versus-isolated-pawn explanation.
- Corrected the implication that an isolated pawn is automatically a “stronger form” of a backward pawn; they are distinct structures and neither is universally worse.
- Preserved the existing three FEN examples and five FAQs in the generated page and aligned the source data with all three examples.
- Preserved existing contextual links to open/semi-open files, isolated pawns, pawn structures, analysis and the position analyzer.

### 2. Can You Castle Out of Check — `/learn/can-you-castle-out-of-check`

**Before:** The page explained the starting square, transit square and attacks on the rook, but did not clearly distinguish being in check now from having been in check earlier.

**Changes:**
- Kept title, description, H1 and URL unchanged.
- Added the rule that an earlier check does not permanently remove castling rights if the king did not move and the chosen rook has not moved.
- Added a matching FAQ answer.
- Preserved the existing castling guide and opening-study links.

### 3. Can King Capture a Piece — `/learn/can-king-capture-a-piece`

**Before:** The page already gave the correct direct answer and explained adjacent kings and discovered lines, but offered limited practical examples.

**Changes:**
- Kept title, description, H1 and URL unchanged.
- Added a “test the destination after removing the captured piece” explanation, including revealed rook, bishop and queen attacks.
- Added the rule nuance that a piece can attack a square even when it is pinned and cannot legally move without exposing its own king.
- Added safe-versus-unsafe capture examples in prose.
- Preserved the existing endgame and position-analyzer links and existing FAQs.

### 4. Bishop on Long Diagonal — `/learn/bishop-on-long-diagonal`

**Before:** Three short sections covered blocked diagonals, defensive value and tactics after a blocker moves. The title and description did not explain the practical planning decisions in much depth.

**Changes:**
- Kept title, H1 and URL unchanged.
- Updated the description to: “Learn how bishops control long diagonals, when a fianchetto bishop becomes powerful, and how pawn breaks, exchanges and tactics change its influence.”
- Added fianchetto placement, pawn-break selection, when to exchange the bishop and a practical diagonal checklist.
- Added a contextual King Safety link while preserving the existing opening and analysis links.

### 5. Rook Lift — `/learn/rook-lift`

**Before:** The page defined the manoeuvre and covered preparation and defensive trade-offs, but lacked a clear route example and coordination guidance.

**Changes:**
- Kept title, description, H1 and URL unchanged.
- Added a typical third-rank rook route (for example, a safe `Rf3` followed by a sideways swing), coordination with other attacking pieces, and a counterplay checklist.
- Added a contextual Open Files link and preserved King Safety and Analysis links.

### 6. Threefold Repetition — `/learn/threefold-repetition`

**Before:** The page covered what must match and why players repeat, but did not explain the claim procedure or distinguish claimable threefold repetition from automatic fivefold repetition.

**Changes:**
- Kept title, H1 and URL unchanged.
- Updated the description to: “Learn the chess threefold repetition rule, what makes a position identical, how to claim a draw, and when repetition becomes automatic.”
- Added FIDE-oriented explanation of the threefold claim and automatic fivefold repetition.
- Added a legal illustrative knight cycle: `1.Nf3 Nf6 2.Ng1 Ng8 3.Nf3 Nf6 4.Ng1 Ng8`, returning to the initial position for the third occurrence.
- Clarified that occurrences need not be consecutive.
- Added three FAQs, matching FAQPage structured data, and a contextual Fifty-move-rule link.

## 3. Technical repair completed in the candidate

1. **Social image generation:** `src/config/site.json` now defines `socialImagePath` as `/assets/generated/chessmettle-og.dim_1200x630.jpg`, which the prerenderer already expects.
2. **Missing public asset:** restored the verified 1200×630 JPEG from the existing built asset into `public/assets/generated/`, so a clean public-directory copy has the referenced file.
3. **Existing prerendered metadata:** corrected 477 malformed `https://chessmettle.comundefined` references across the supplied `dist/**/*.html`, including Open Graph, Twitter and JSON-LD image references. No canonical, robots, title or H1 was changed.
4. **Centralized site identity:** `site-config.ts` now derives origin, name and tagline from `config/site.json`; social image URL derives from the configured path. The established fallback description was retained to avoid changing pages that omit their own description. Canonical URL resolution removes query strings and fragments as expected by the existing SEO tests.
5. **Client-side SEO hook:** replaced the no-op `useSeo` stub with an implementation using the existing centralized `resolveSeo` and `applySeo` helpers. It updates metadata on client-side route changes and replaces the JSON-LD graph rather than accumulating duplicate scripts.
6. **Responsive lesson links:** FEN example action links now use `flex-wrap`, preventing the two actions from forcing a single unbroken row on narrow screens.

## 4. SEO regression and validation

### Passed

- `node scripts/seo-growth-regression.mjs` — **PASS**.
- Compared all **294** prerendered HTML files against the supplied archive's pre-change baseline.
- Canonical URLs, robots directives, titles and H1s are unchanged across all 294 files.
- Descriptions are unchanged except for the three explicitly approved page-level improvements (Backward Pawn, Bishop on Long Diagonal, Threefold Repetition).
- The prerendered page set remains exactly 294 HTML files.
- All six priority pages retain their canonical and indexability state.
- All six priority pages retain WebPage, Article and BreadcrumbList structured data.
- Threefold Repetition now has FAQPage structured data matching its visible FAQs.
- JSON-LD JSON parsing check: **0 invalid JSON-LD blocks across 294 HTML pages**.
- Social image metadata is valid on the six priority pages and no malformed `chessmettle.comundefined` social-image reference remains anywhere in `dist/`.
- New contextual internal-link targets are present in the existing learn sitemap.
- TypeScript syntax transpilation passed for the changed article data file; JSON parsing passed for `site.json`.

### Not run / blocked

- Full TypeScript typecheck: blocked because the archive has no `node_modules`; global `tsc` reports missing `@types/node` and `vite/client` definitions.
- Vite production build: not run; project dependencies are not installed.
- Vitest suite: not run; dependencies are not installed.
- `caffeine check --fix` and `caffeine preview --build`: not run; Caffeine CLI is unavailable in this environment.
- Live HTTP checks, browser automation, and physical mobile/tablet/desktop checks: not run.
- No deployment was performed.

The existing `src/frontend/package.json` scripts were not altered because the supplied project guidance marks that file as protected. Its current `typecheck` and `check` scripts are placeholders that report “skipped”; restore proper gates only through the approved project workflow or a reviewed build configuration change.

## 5. Protected SEO signals

- All six established URLs retained.
- Canonical destinations unchanged across all 294 prerendered pages.
- Robots/indexability directives unchanged across all 294 prerendered pages.
- Titles and H1s unchanged across all 294 prerendered pages.
- No redirect map, sitemap URL, route slug or indexing directive was intentionally changed.
- Only three page descriptions were changed, each listed above and recorded in `seo-preservation-baseline.json`.

## 6. Changed files

- `src/frontend/src/config/site.json`
- `src/frontend/public/assets/generated/chessmettle-og.dim_1200x630.jpg`
- `src/frontend/src/lib/site-config.ts`
- `src/frontend/src/hooks/use-seo.ts`
- `src/frontend/src/data/learn-articles.ts`
- `src/frontend/src/pages/LearnArticlePage.tsx`
- `src/frontend/scripts/seo-growth-regression.mjs`
- `src/frontend/seo-growth-baseline.json`
- `src/frontend/seo-preservation-baseline.json`
- Targeted prerendered pages under `src/frontend/dist/learn/`
- Existing prerendered HTML files under `src/frontend/dist/` with malformed social image URLs (477 references repaired)

## 7. Release decision

**Hold deployment pending full project-environment validation.** Run the official TypeScript, lint, test and production build gates in the authenticated Caffeine/UserLAnd environment; then verify the preview candidate's six page URLs, metadata, JSON-LD, redirects, sitemap, mobile layout and chess interactions. Promote only if those checks pass and the SEO regression script remains green.
