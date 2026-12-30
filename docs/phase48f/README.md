# ChessAnvil Phase 48F — Position + Opening Evidence Engine

Phase 48F turns Phase 48D reference games into an indexed **shared position graph**. It is not a PGN viewer and does not scan raw PGNs during user requests.

## Evidence model

Each graph node is a normalized position hash. Directed edges are corpus-observed moves and their next position hashes. Per-segment aggregate cubes preserve exact counts across rating cohort, time control, year and result, so filtered totals are computed from indexed records rather than estimated.

Human evidence and engine evidence are intentionally separate:

- **HUMAN_CORPUS** — what people played and the observed results/frequencies.
- **ENGINE_EVALUATION** — what the Phase 48E Stockfish evaluation evidence says for an exact FEN/hash match.

A popular move is never labeled best merely because it is popular. A Stockfish principal move is never presented as a human-frequency statistic.

## External build

```bash
node training/phase48f/build-evidence-index.mjs \
  --corpus-root /data/chessanvil-corpus \
  --output /data/chessanvil-position-evidence \
  --config training/phase48f/config.example.json
```

The output directory must be outside the ChessAnvil source tree. Immutable Phase 48D segments become immutable Phase 48F evidence segments and can be reused by later corpus releases.

## Queries

```bash
node training/phase48f/query-evidence.mjs position \
  --root /data/chessanvil-position-evidence \
  --corpus-root /data/chessanvil-corpus \
  --fen "<FEN>" --rating-bucket 2200-2399,2400+ --time-control classical,rapid

node training/phase48f/query-evidence.mjs opening \
  --root /data/chessanvil-position-evidence \
  --corpus-root /data/chessanvil-corpus \
  --hash <POSITION_HASH> --depth 4

node training/phase48f/query-evidence.mjs opening-search \
  --root /data/chessanvil-position-evidence \
  --corpus-root /data/chessanvil-corpus --eco B20

node training/phase48f/query-evidence.mjs compare \
  --root /data/chessanvil-position-evidence \
  --corpus-root /data/chessanvil-corpus \
  --hash <POSITION_HASH> --user-moves '{"e2e4":12,"d2d4":8}'
```

Use `--evaluation-root /data/chessanvil-evaluations` with `--fen` to show collision-safe Phase 48E Stockfish evidence beside human evidence.

## Fallback behavior

Missing position evidence returns `NOT_FOUND`; missing/corrupt external evidence returns `UNAVAILABLE`; a hash/FEN mismatch in the evaluation layer returns `HASH_COLLISION`. None of these states modifies or disables Stockfish, board analysis, user state, saved training, or SEO pages.
