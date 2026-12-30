# ChessAnvil Phase 48C — 1M pilot corpus

Phase 48C turns multiple **verified Phase 48B CC0 normalized corpora** into one bounded representative pilot. It does not take the first million games.

## Sampling

The default target is 1,000,000 games with a hard Phase 48C cap of 1,050,000. Sampling is deterministic and uses composite strata:

`year band × average-player rating bucket × classical/rapid/blitz × result × ECO family`

Quota weight is the square root of candidate stratum size. This preserves broad representation while preventing the largest cohort from dominating. Deterministic SHA-256 game priority chooses records inside each stratum. The candidate scan and sample state live outside the app source.

## Build

Create several Phase 48B normalized inputs from properly licensed Lichess standard-game files. Use different time periods rather than one contiguous first-million slice.

```bash
cp training/phase48c/pilot-config.example.json ~/phase48c-pilot.json
mkdir -p ~/chessanvil-corpus

training/phase48c/run.sh build \
  --input ~/corpus-normalized/period-a \
  --input ~/corpus-normalized/period-b \
  --input ~/corpus-normalized/period-c \
  --output ~/chessanvil-corpus/phase48c-pilot \
  --config ~/phase48c-pilot.json \
  --force-new

training/phase48c/run.sh verify --output ~/chessanvil-corpus/phase48c-pilot
```

The output must remain outside the ChessAnvil/CaffeineAI source tree.

## Query indexes

Request-time code never scans PGN or JSONL shards. Phase 48C creates:

- `indexes/games.sqlite`
- `indexes/openings.sqlite`
- hash-partitioned `indexes/positions-*.sqlite`

Position partitions contain precomputed total/result/move/rating/time/year statistics and an indexed `position_games` posting table for paginated game lookup.

```bash
training/phase48c/run.sh position --root ~/chessanvil-corpus/phase48c-pilot --fen '<FEN>' --page 1 --page-size 20
training/phase48c/run.sh opening --root ~/chessanvil-corpus/phase48c-pilot --eco B20
training/phase48c/run.sh benchmark --root ~/chessanvil-corpus/phase48c-pilot
```

If the corpus is missing or unavailable, the query CLI returns `UNAVAILABLE`; it does not affect Stockfish, board analysis, saved training, user data or static SEO pages.

## Validation / scale gate

A real pilot may set `scaleGate: PASS` only when the imported count is within the configured ~1M acceptance band and all generated-file checksums validate. Fixture runs use `TEST_ONLY`. No Phase 48C command accepts a target above 1,050,000 games. Scaling requires a later phase after real-pilot validation.

Record the real pilot's imported count, unique positions, upstream duplicate/illegal rejection counts, query benchmark, file integrity and exact input provenance in the external pilot manifest. Do not copy the pilot corpus into a CaffeineAI ZIP.
