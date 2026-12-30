# ChessAnvil Phase 48G — Personal Intelligence Integration

## Result

Phase 48G is source-ready and fixture-validated. It extends Phase 48F human position evidence and Phase 48E puzzle/evaluation evidence into the existing ChessAnvil intelligence stack without replacing Stockfish, Personal Chess Graph, Chess MRI, Position DNA, Digital Twin, Meta-Coach, Capability Model, curriculum, repertoire, calculation profiling, sparring, retention, conversion/defense, endgames, or the Universal Evidence Graph.

## Critical data-quality fix

Phase 48G does **not** derive personal move frequency from the mistake library. That would be selection-biased because the mistake library only records errors. The existing local review ledger now stores an optional compact decision trace for every reviewed move made by the player: four-field FEN, played UCI move, Stockfish best move when available, centipawn loss, quality and phase. Older ledger records remain compatible and simply contribute less Phase 48G evidence.

## Comparisons

For an indexed position the Phase 48G provider can compare the private local decision with:

- all indexed human reference games;
- the player's rating bucket when a rating is supplied;
- 2400+ reference games;
- local Stockfish-backed review evidence;
- Phase 48E evaluation evidence when local engine evidence is unavailable;
- representative Phase 48F games;
- matching Phase 48E puzzles.

Human popularity and engine quality remain separate evidence types.

## Classification

The bridge never collapses evidence into a generic good/bad label. It distinguishes uncommon, statistically underperforming, engine-inferior, personally unsuccessful, misunderstood, deliberate viable alternative, and insufficient evidence. Small samples do not produce conclusions.

`STATISTICALLY_UNDERPERFORMING_MOVE` requires both the observed move and the other-continuation pool to meet minimum samples, a minimum practical result-score gap, and a z threshold. `UNCOMMON_MOVE` explicitly states that rarity is descriptive only. `DELIBERATE_VIABLE_ALTERNATIVE` requires an explicit player marker and cannot be emitted when the local engine-loss guard is crossed.

## Closed training loop

Actionable findings produce:

weakness → corpus evidence → exact/continuation reference positions → matching puzzles → representative games → curriculum assignment → spaced retest → improvement measurement.

Measurement stays local and uses delayed retest success, future centipawn loss, reviewed-game result score and transfer to matching Position DNA structures.

## Existing-system integration

Phase 48G emits provenance/sample-gated supplemental signals for all fourteen requested systems:

1. Personal Chess Graph
2. Chess MRI
3. Position DNA
4. Digital Twin
5. Capability Model
6. Repertoire Intelligence
7. Meta-Coach
8. Personal Curriculum
9. Human Calculation Profiler
10. Adversarial Sparring
11. retention/forgetting
12. Conversion/Defense
13. Endgame Mastery
14. Universal Evidence Graph

These are supplemental inputs. They do not overwrite existing local scores or let corpus popularity override Stockfish.

## Privacy

- private user evidence is local-only;
- corpus evidence is aggregate/global;
- the provider contract does not contain user identity/profile objects;
- `uploadedPlayerData` is hard-coded false in Phase 48G evidence links/snapshots;
- cross-user profile sharing is false;
- missing corpus evidence degrades to unavailable/insufficient evidence and cannot break board analysis, Stockfish, user state, training, or SEO.

## Validation

Source/fixture status: **20 PASS / 7 REVIEW / 0 BLOCK**.

PASS includes focused TypeScript compilation, Phase 48G audit, executable fixture, sample suppression, all 14 target integrations, privacy invariants, Phase 48A–48F audits, Phase 47 multilingual SEO, Stockfish asset integrity, deployment baseline and Phase 48F preservation.

REVIEW is limited to the real production corpus-provider run plus full dependency-backed typecheck/Biome/Vitest/Vite/built-dist/Caffeine gates unavailable in this environment.
