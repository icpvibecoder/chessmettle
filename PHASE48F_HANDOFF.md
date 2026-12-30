# ChessAnvil Phase 48F Handoff

## Scope
Phase 48F adds a position-level evidence engine over the existing Phase 48 corpus. It does not add raw corpus data to the application source and does not rebuild Stockfish, Phase 45, multilingual SEO, user state, or prior corpus ingestion.

## Architecture
Phase 48F reuses Phase 48D immutable segments. For each active segment it builds external, immutable position-evidence partitions containing:
- position totals and W/D/L;
- move → next-position graph edges;
- exact aggregate cubes over rating cohort × time control × year × result;
- indexed position-to-game references;
- corpus-derived ECO/opening/variation associations.

The same graph powers normal position evidence and the opening explorer. Multiple move orders that reach the same hash converge on one node, so transpositions are not duplicated into an independent opening tree.

## Query capabilities
- total reference games;
- candidate moves and frequency;
- White/draw/Black result counts per continuation;
- rating-cohort, time-control, year and result filters;
- historical year series and recent-window share;
- ECO/opening associations;
- representative-game pagination;
- transposition-aware variation tree;
- ECO search for candidate indexed positions;
- user-vs-corpus frequency comparison;
- optional Phase 48E Stockfish evaluation beside human evidence.

## Evidence distinction
`HUMAN_CORPUS` means **what indexed humans played and what happened**. `ENGINE_EVALUATION` means **what the recorded Stockfish evaluation says**. Phase 48F never converts popularity into engine quality and never converts Stockfish score into human frequency.

## Failure isolation
Missing/corrupt corpus evidence returns explicit unavailable states. It does not disable Stockfish, board analysis, Internet Identity, saved training, user data, or SEO/static pages.

## Validation
**18 PASS / 7 REVIEW / 0 BLOCK.** The controlled fixture proves exact arithmetic and transposition behavior. A real ≥10M external evidence build remains REVIEW until the Phase 48D production corpus is actually available and indexed.
