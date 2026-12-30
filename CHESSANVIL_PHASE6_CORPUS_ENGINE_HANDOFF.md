# ChessAnvil Phase 6 — 100M Corpus + Engine Production Qualification

Phase 6 extends the cumulative Phase 5 source. It does not ingest or bundle a corpus and does not fabricate a 100M release.

## Implemented

- Public production-qualification contract with exact-count tiers: NONE, 10M, 25M, 50M, 100M_PLUS.
- Default source state is NOT_CERTIFIED with zero production claims.
- Real qualification runner delegates to the existing Phase 48H deep validator, requiring active immutable shards, exact counts, deep checksums, CC0 provenance, matching Phase 48F evidence, non-empty Phase 48E puzzle/evaluation corpora and indexed query evidence.
- Representative position, opening, puzzle and evaluation query timing is collected only from mounted external roots.
- Optional operating-cost inputs are recorded separately; absent cost measurements remain null/unmeasured.
- Engine qualification separates Quick/Lite, Deep full-single and Maximum full-multithread. Deep/Maximum require verified assets plus live target-browser UCI evidence before becoming PASS.
- Lc0, Maia and Syzygy remain REVIEW until their own weights/runtime/coverage evidence exists.
- `/sources` now shows verified release status and explicitly distinguishes planned scale from a certified live corpus.
- Normal application builds remain lightweight and never run corpus ingestion or deep qualification.

## Current source-package truth

- Production corpus: NOT_CERTIFIED.
- Qualified corpus tier: NONE.
- 100M claim allowed: no.
- Quick/Lite assets: PASS integrity.
- Deep: REVIEW.
- Maximum: REVIEW.
- Phase 48H source architecture and failure-isolation tests: PASS.

## Real production qualification

Set external roots before running the validator:

```bash
export CHESSANVIL_CORPUS_ROOT=/data/chessanvil/corpus
export CHESSANVIL_EVIDENCE_ROOT=/data/chessanvil/position-evidence
export CHESSANVIL_PUZZLE_ROOT=/data/chessanvil/puzzles
export CHESSANVIL_EVALUATION_ROOT=/data/chessanvil/evaluations
# Optional deployed browser origin for full-engine UCI qualification:
export PHASE45_ORIGIN=https://chessanvil.com
./CHESSANVIL_PHASE6_VALIDATE_USERLAND.sh
```

A 100M claim becomes eligible only when the deep validator proves at least 100,000,000 exact accessible games and all representative query gates pass. A large count by itself is insufficient.
