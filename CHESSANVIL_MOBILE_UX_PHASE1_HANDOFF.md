# ChessAnvil — Phase 1 Site-wide Mobile UX + Page Compression

## Scope

This package extends the latest Phase 8 cumulative source. Phase 1 is intentionally site-wide: shared layout primitives apply mobile compression to all PageLayout routes, while AppShell applies the compact header/footer/mobile task navigation to the whole application. No chess capability, public route, saved-state model, entitlement, Phase 45 engine integration, Phase 48 corpus architecture, multilingual registry, canonical/hreflang logic, PWA asset, or Caffeine/ICP project file is intentionally removed.

## Carry-forward deployment repairs

The October 5 deployment repairs are retained as prerequisites rather than reverted to the older Phase 8 snapshot:

- product-locale URL parsing is domain-neutral; the temporary `chessanvil.local` origin is not used;
- the superseded `20261004_105500.mo` migration stays removed;
- the metrics/advertising upgrade is folded into `20261004_125500.mo` so Caffeine's one-migration upgrade limit is respected;
- the real `.old/src/backend/dist/backend.most` baseline is preserved at 1,899 bytes with SHA-256 `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`.

## Phase 1 implementation

### Global mobile shell

- Added a thumb-reachable five-task bottom bar: Home, Play, Analyze, Train, Intelligence.
- Added a compact locale control on shared/localized product workflows so language switching does not depend on first visiting `/ru`, `/fr`, or `/zh-hans`.
- Reduced header, breadcrumb, page-title, action-row, return-task and footer vertical cost on narrow screens.
- Footer groups collapse on mobile while remaining expanded on desktop.
- AppShell's extra Intelligence strip is suppressed on phones because Intelligence is now directly reachable from the bottom bar.
- Added safe bottom spacing for device safe areas and the fixed task bar.

### Shared mobile density

Every route rendered through `PageLayout` receives the `mobile-compressed` density layer. It tightens oversized margins, gaps, card padding and headings below the tablet breakpoint while preserving desktop spacing. Wide code/table content is constrained to avoid horizontal page overflow.

High-cardinality hub grids use horizontal snap rails on phones instead of creating long vertical stacks. This is applied to Home, Learn, Tools, Games, Openings, Tactics, Endgames, Resources, Research, Pawn Structures, Chess Terms, and localized directory/related/FAQ grids.

### Analysis

The primary flow remains visible: input → board/primary result → next action. On mobile:

- PGN/FEN input is compact and collapses after results exist;
- Deep/advanced engine analysis is lazy-mounted behind progressive disclosure;
- Conversion & Defense is lazy-mounted behind progressive disclosure;
- move-by-move graph/list evidence is collapsed into a dedicated evidence section;
- desktop retains the full expanded analysis workspace.

### Training

The starter drill / due drill remains first value. Calculation profile, game import, advanced intelligence, and the longer due-position list use mobile progressive disclosure. Existing advanced workspace loading stays lazy and desktop behavior remains expanded.

### Intelligence

The unified intelligence briefing stays immediately visible. Player Map, Future Map, Autonomous Training Lab, Tournament Intelligence, and Intelligence OS remain fully available but collapse into deliberate mobile sections; expensive sections are lazy-mounted on phones.

### Multilingual/content pages

Localized SEO pages keep their full rendered text and structured-data inputs. Key ideas remain immediately available; longer idea/position/mistake/exercise/insight sections use non-destructive mobile disclosure, and high-cardinality FAQ/directory/related lists use swipe rails. Static prerender/canonical/hreflang behavior remains owned by the existing multilingual build pipeline.

## Guardrails

- No feature was intentionally deleted to make pages shorter.
- No new indexable route or hard-coded locale/page/corpus total was introduced.
- Bulk Phase 48 corpus data remains external.
- Quick/Deep/Maximum/Lc0/Maia/Syzygy readiness claims are unchanged by this UI phase.
- Premium/free entitlement semantics are unchanged.
- Desktop remains expanded by default; progressive disclosure is mobile-first.

## Validation

Run:

```bash
bash CHESSANVIL_MOBILE_UX_PHASE1_VALIDATE_USERLAND.sh
```

The script runs the Phase 1 source audit first, then the retained release/multilingual/production audits and, when dependencies and Caffeine CLI are available, typecheck, Biome, tests, production build and `caffeine check`.
