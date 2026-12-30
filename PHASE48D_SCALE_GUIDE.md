# ChessAnvil Phase 48D — external 10M+ run guide

This phase intentionally does **not** put the 10M corpus into the ChessAnvil/CaffeineAI project. Run heavy work in UserLAnd Ubuntu, Linux, or a server with adequate external disk.

## 1. Prepare diverse Phase 48B inputs

Use several completed Lichess standard-game periods spanning older and newer years rather than one contiguous first-10M slice. Keep each normalized period in its own external directory and verify the Phase 48B manifest/checksums.

Recommended principle:

- multiple historical periods;
- multiple recent periods;
- enough rating diversity to supply all six Phase 48D lanes;
- enough classical/rapid/blitz supply;
- no Broadcast data in the CC0 standard-game release.

As of 2026-10-03, the official Lichess open database exposes billions of standard rated games, so the production constraint is corpus quality/processing capacity rather than raw source availability.

Example normalized roots:

```text
/mnt/corpus-inputs/2016-06/
/mnt/corpus-inputs/2019-06/
/mnt/corpus-inputs/2022-06/
/mnt/corpus-inputs/2024-06/
/mnt/corpus-inputs/2025-06/
/mnt/corpus-inputs/2026-06/
```

These names are examples, not a claim that those exact periods alone will satisfy every target after filtering.

## 2. Build v1 externally

Copy `training/phase48d/production-config.example.json` to a run-specific config and set a fixed `createdAt` and `releaseVersion`.

```bash
node --no-warnings training/phase48d/scale-corpus.mjs build \
  --input /mnt/corpus-inputs/2016-06 \
  --input /mnt/corpus-inputs/2019-06 \
  --input /mnt/corpus-inputs/2022-06 \
  --input /mnt/corpus-inputs/2024-06 \
  --input /mnt/corpus-inputs/2025-06 \
  --input /mnt/corpus-inputs/2026-06 \
  --output /mnt/chessanvil-corpus \
  --config training/phase48d/production-config.example.json \
  --force-new
```

The output is external. Do not place `/mnt/chessanvil-corpus` inside the ChessAnvil repo.

## 3. Validate exact 10M+ totals

```bash
node --no-warnings training/phase48d/scale-corpus.mjs validate \
  --output /mnt/chessanvil-corpus \
  --version v1 \
  --config training/phase48d/production-config.example.json \
  --deep-dedup
```

The validation report records:

- exact accessible game count;
- segment/file checksum validation;
- exact cross-segment duplicate count;
- composition target results;
- source/dataset provenance and licence;
- production minimum status.

Do not publish if status is `FAIL` or `REVIEW`.

## 4. Benchmark real production indexes

```bash
node --no-warnings training/phase48d/query-production.mjs benchmark \
  --root /mnt/chessanvil-corpus \
  --version v1
```

Use the real result for latency reporting. Fixture latency is not production evidence.

## 5. Publish the release catalog

```bash
node --no-warnings training/phase48d/scale-corpus.mjs publish \
  --output /mnt/chessanvil-corpus \
  --version v1
```

Only a production `PASS` validation is publishable without the explicit test-only flag.

## 6. Upload incrementally

Generate the upload plan:

```bash
node --no-warnings training/phase48d/upload-release.mjs plan \
  --root /mnt/chessanvil-corpus \
  --version v1
```

For a mounted external destination:

```bash
node --no-warnings training/phase48d/upload-release.mjs copy \
  --root /mnt/chessanvil-corpus \
  --version v1 \
  --destination /mnt/chessanvil-object-store
```

Retries skip checksum-verified completed files.

## 7. Increment v1 -> v1.1

```bash
node --no-warnings training/phase48d/scale-corpus.mjs build \
  --input /mnt/corpus-inputs/new-period \
  --output /mnt/chessanvil-corpus \
  --config /path/to/v1.1-config.json \
  --parent-version v1
```

Only the delta is built. Existing v1 segments stay immutable.

To replace a segment in a later version:

```bash
... --parent-version v1.1 --retire-segment v1-s0004-abc123...
```

The retired segment remains on disk for older release reproducibility; it is merely excluded from the new release's `activeSegments`.

## 8. ChessAnvil validation wrapper

After the real run:

```bash
PHASE48D_REAL_CORPUS_ROOT=/mnt/chessanvil-corpus \
PHASE48D_REAL_VERSION=v1 \
./PHASE48D_VALIDATE_USERLAND.sh
```

This is the point where the two real-10M REVIEW gates can become measured PASS/FAIL results.
