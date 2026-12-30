# ChessAnvil Repair R2 — Board, Mobile, Accessibility & Locale Continuity

## Baseline

This repair extends the cumulative **Repair R1** source. It does not revert the five feature phases, the R1 chess-truth fixes, the `.old` backend baseline, Phase 45 engine architecture, or Phase 48 corpus architecture.

## Scope

R2 addresses the independent audit's access/UX findings: unequal board tracks, first-value placement on small phones, keyboard-inaccessible horizontal rails, focus hidden behind the fixed mobile task bar, and product-locale continuity across Home, shared workflows, Intelligence and navigation.

## Implemented

### 1. Stable 8×8 board geometry
- `ChessBoard` now declares both eight columns and eight equal rows.
- Every square button fills its grid cell with zero minimum-size expansion.
- Sparse boards, endgames and empty ranks can no longer collapse row height based on piece occupancy.

### 2. First useful action before status dashboards
- Training now renders the due drill or starter drill before the Daily Plan/status cards.
- The four status cards remain available after the task and become a compact horizontal status rail on phones.
- Home's primary **Start Training Free** action moved into the PageLayout header, before the large hero.
- Analysis keeps PGN/FEN input first but reduces the mobile PGN minimum height and puts optional pre-engine recall behind a compact disclosure on phones.
- Recall remains expanded on desktop and remains available before engine reveal.

### 3. Keyboard and fixed-bar accessibility
- All `.mobile-card-rail` surfaces are made keyboard-focusable at runtime without removing list semantics.
- Left/Right and Home/End keys scroll focused rails.
- Focused rails get a visible ring.
- The full application shell now reserves bottom clearance after the footer for the fixed mobile task bar.
- `scroll-padding-bottom` includes the task bar and safe area so focused controls are not scrolled underneath it.
- The caffeine.ai attribution link is persistently underlined rather than color-only.

### 4. Locale continuity
- Mobile task-bar labels and accessible navigation names are registry-backed in English, French, Russian and Simplified Chinese.
- Localized Home routes are correctly marked active.
- Localized Play/Analyze/Training hubs use semantic-route active state instead of English-path-only matching.
- The root Home language selector now maps to the real localized Home routes.
- Header, mobile navigation and footer keep the selected product locale across shared/non-prefixed workflows.
- Intelligence and Reference navigation labels/descriptions are localized.
- Analysis's compact recall disclosure has native copy for all published locales.
- Intelligence page shell, progress summary, directory search/filter/actions and the global feature-search controls are locale-aware.
- Feature product names such as Chess MRI, Meta-Coach and PlayerOS remain product names.

## Explicit boundary

This repair does **not** claim a qualified native editorial review of every deep diagnostic paragraph in every intelligence panel. R2 removes the navigation/task-control discontinuities and localizes the main Intelligence control surface, but human review of advanced chess terminology remains part of launch certification.

## Validation completed in this package

- R2 source/access audit: **48/48 PASS**.
- R1 behavioral chess-truth suite: **19/19 PASS**.
- TypeScript/TSX parser: **394 files, 0 parse errors**.
- Search/mobile regression: **143/143 PASS**.
- Multilingual source SEO: PASS — 4 locales / 96 localized URLs / 24 semantic clusters.
- Phase 8 source release inventory: **336 public URLs preserved**.
- Phase 48D–H corpus architecture regressions: PASS.
- Backend: byte-for-byte unchanged from R1.
- `.old/src/backend/dist/backend.most`: unchanged SHA-256 `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`.

## Not certified by R2

R2 intentionally does not close the audit's R3 items: project typecheck/Biome/full Vitest failures, dependency advisories, engine-result provenance cleanup, public analytics hardening and full coaching-data portability. Those are the next repair phase. Physical-device focus/geometry checks and Caffeine live deployment qualification also remain later gates.

**Status: `R2_SOURCE_REPAIRED / R3_RELEASE_INTEGRITY_PENDING / PRODUCTION_BLOCKED`.**
