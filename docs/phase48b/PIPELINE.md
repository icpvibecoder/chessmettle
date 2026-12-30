# ChessAnvil Phase 48B — Offline Corpus Ingestion Pipeline

Phase 48B turns large approved PGN datasets into deterministic, upload-ready ChessAnvil corpus shards **outside normal CaffeineAI builds**.

## Hard boundary

```text
external .pgn / .pgn.zst
        ↓ streaming only
training/phase48b offline pipeline
        ↓
external corpus output directory
        ├── manifest.json
        ├── upload-manifest.json
        ├── games/*.jsonl.zst
        ├── positions/*.jsonl.zst
        ├── openings/*.jsonl.zst
        ├── evaluations/
        └── puzzles/
```

The pipeline refuses an output directory inside the ChessAnvil source tree. No normal frontend/Caffeine build script invokes Phase 48B.

## Runtime requirements

- Node.js 22+ (uses the built-in `node:sqlite` checkpoint/state store)
- TypeScript compiler `tsc` (only to compile ChessAnvil's existing dependency-free chess rules for the offline runtime)
- `zstd` CLI

UserLAnd/Ubuntu example:

```bash
sudo apt update
sudo apt install -y zstd
node --version
tsc --version
zstd --version
```

The pipeline deliberately reuses `src/frontend/src/lib/chess/game-controller.ts`, `fen.ts`, `types.ts` and `pgn.ts`. It does not bundle another chess rules implementation.

## Production configuration

Copy `training/phase48b/config.example.json` outside the source tree and set real dataset metadata:

- `sourceId`: must be an ingestion-enabled Phase 48A source.
- `datasetVersion`: exact source dataset release/version.
- `retrievedAt`: fixed ISO timestamp for the retrieved source.
- `createdAt`: fixed ISO timestamp used in deterministic shard metadata.
- `corpusVersion`: ChessAnvil corpus version receiving the shards.
- `transformVersion`: transformation code/config version.
- `shardGames`: 50,000–100,000; production default is 75,000.
- filtering policy.

The source license, source URL and license URL are loaded from the Phase 48A registry. A disabled/isolated source cannot be ingested through the main corpus path.

## Run from UserLAnd/Linux/server

```bash
cd /path/to/chessanvil
cp training/phase48b/config.example.json ~/phase48b-config.json
# edit ~/phase48b-config.json

training/phase48b/run.sh ingest \
  --input /storage/lichess/lichess_db_standard_rated_YYYY-MM.pgn.zst \
  --output /storage/chessanvil-corpus/corpus \
  --config ~/phase48b-config.json \
  --force-new
```

The `.zst` source is passed through `zstd -dc` and parsed as a stream. The full PGN archive is never decompressed to another giant file.

## Resume after interruption

Checkpoints are committed to:

```text
corpus/.phase48b-state/state.sqlite3
```

Resume with:

```bash
training/phase48b/run.sh ingest \
  --input /storage/lichess/source.pgn.zst \
  --output /storage/chessanvil-corpus/corpus \
  --config ~/phase48b-config.json \
  --resume
```

For ordinary `.zst` files, reliable random seeking is not assumed. Resume restarts decompression from byte zero but fast-skips the already checkpointed PGN records before legal parsing. Staged records/statistics remain in SQLite, so shard boundaries are unchanged. The fixture validation proves a resumed run produces the same shard SHA-256 values as an uninterrupted run.

SIGINT/SIGTERM requests a safe checkpoint and leaves the run in `CHECKPOINTED_PARTIAL` state.

## Processing stages

```text
.zst archive
→ streaming decompression
→ streaming one-game PGN framing
→ metadata parse
→ filter classification
→ legal SAN resolution/replay
→ normalization
→ content deduplication
→ metadata extraction
→ normalized-FEN SHA-256 position hashing
→ ECO/opening tags
→ position/move cohort aggregation
→ opening aggregation
→ deterministic shard export
→ zstd compression
→ SHA-256 + sidecars
→ corpus manifest + upload manifest
```

### Game deduplication

A stable game hash is calculated from:

```text
normalized start position + chronological UCI move list + result
```

It is source-ID independent, so a duplicated game under a different source game ID is still rejected. Seen hashes are retained in the checkpoint database across shards and resumes.

## Filtering/classification

Supported filters/classes:

- standard chess only;
- legal move sequence;
- result must be `1-0`, `0-1` or `1/2-1/2`;
- minimum useful ply count;
- optional required ratings;
- minimum/maximum player rating;
- minimum/maximum year;
- time-control cohort allowlist;
- BOT exclusion from `WhiteTitle`/`BlackTitle` where available;
- optional termination allowlist;
- optional custom-start acceptance;
- corrupt game rejection;
- duplicate rejection.

Rating cohorts are:

```text
<1200
1200–1599
1600–1899
1900–2199
2200–2399
2400+
```

For position move-frequency statistics, the bucket is the rating of the player to move. For opening-level comparison, the bucket uses the available players' mean rating.

### Time-control cohorts

For conventional `base+increment` PGN values, the deterministic estimate is:

```text
base seconds + 40 × increment seconds
```

It maps to:

- `<180`: bullet
- `<480`: blitz
- `<1500`: rapid
- otherwise: classical
- missing/non-standard values: other

The thresholds are a ChessAnvil corpus normalization rule, not a claim that every chess platform labels time controls identically.

## Position records

The position identity is:

```text
piece placement + side to move + castling rights + en-passant target
```

The normalized four-field FEN is SHA-256 hashed. Within a single game, a repeated position contributes once to the position/game statistics, preventing one repetition cycle from inflating the same game's representation.

Position outputs include:

- white/draw/black result counts;
- next move frequencies;
- rating cohorts + next moves;
- time-control cohorts + next moves;
- year cohorts + next moves;
- ECO/opening context when available.

## ECO/opening tagging

The pipeline first uses `ECO`, `Opening` and `Variation` PGN headers. If those are absent, `ecoBook` may point to a separately supplied JSON prefix map. `training/phase48b/eco-book.example.json` documents the format.

A production ECO mapping must itself have acceptable provenance/licensing; Phase 48B does not silently download or bundle one.

## Shards

Each accepted-game shard targets 50,000–100,000 games. A final shard may be smaller.

For each game shard number, Phase 48B writes corresponding aggregate shards:

```text
games/games-000001.jsonl.zst
positions/positions-000001.jsonl.zst
openings/openings-000001.jsonl.zst
```

Each has a `.meta.json` sidecar containing:

- shard ID/type;
- schema version;
- source/source ID/source URL;
- source license/license URL;
- dataset version;
- corpus version;
- transform version;
- fixed creation timestamp;
- record count;
- byte size;
- SHA-256;
- completed input-source SHA-256.

`manifest.json` is the corpus run manifest. `upload-manifest.json` lists only files intended for external upload and explicitly excludes `.phase48b-state/`.

## Determinism

Reproducibility comes from:

- fixed config metadata/timestamps;
- stable JSON key ordering;
- stable game/position hashes;
- sorted position/opening export order;
- fixed zstd level and one compression thread;
- content-addressed checksums;
- config SHA-256 in the manifest;
- fixed shard game counts;
- transactional checkpoints.

A changed config cannot resume into old state.

## Verification

```bash
training/phase48b/run.sh verify --output /storage/chessanvil-corpus/corpus
```

This verifies the manifest, required output layout, sidecars, per-shard SHA-256 and accepted-game/shard count agreement.

Fixture/integration test:

```bash
node --no-warnings training/phase48b/tests/run-fixture-tests.mjs
```

The fixture test checks legal ingestion, BOT filtering, content deduplication, corrupt move rejection, cohort generation, `.zst` streaming, resume behavior and byte-level deterministic shard checksums.

## Non-goals

Phase 48B does **not**:

- ingest the full 10M+ corpus in the source package;
- bundle generated game/position shards in CaffeineAI;
- run ingestion during `vite build`, tests or deployment;
- upload shards to an external provider;
- alter Phase 45 engines/training;
- alter Phase 47 locale routes/SEO;
- ingest Broadcast data through the main CC0 corpus path;
- ingest puzzle/evaluation source formats yet. Their output directories are reserved for later phases.
