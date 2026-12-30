# ChessAnvil Phase 48D — 10M+ production corpus architecture

Phase 48D scales the external Chess Intelligence Corpus without adding corpus bytes to the CaffeineAI application artifact.

## Release model

A production corpus root contains immutable segment directories plus small release manifests:

```text
external-corpus/
  catalog.json
  releases/
    v1/release.json
    v1.1/release.json
    v2/release.json
  validation/
    v1.json
  segments/
    v1-s0001-<content-hash>/
      segment.json
      games/*.jsonl.zst
      indexes/games.sqlite
      indexes/openings.sqlite
      indexes/positions-*.sqlite
```

A release is a snapshot of `activeSegments`. Incremental releases reuse prior segment references and add or retire immutable segment IDs. Old bytes are not overwritten.

## Selection quality

The production config has six exclusive primary selection lanes whose targets sum to the total release size:

- strong: 4,000,000
- intermediate: 2,000,000
- lower: 1,000,000
- rapid: 1,000,000
- blitz: 1,000,000
- recentHighQuality: 1,000,000

A game may qualify for several lanes, but its global game hash can only be selected once. The deterministic selector assigns it to one lane based on remaining deficits. Separate overlapping coverage statistics are recorded for analysis.

ECO family and year-band soft caps reduce accidental concentration. A second deterministic fill pass may relax those caps only when necessary to reach a lane/total target.

## Deduplication

Phase 48B already deduplicates within ingestion roots. Phase 48D adds:

1. cross-input candidate deduplication by `gameHash`;
2. parent-release hash exclusion during incremental releases;
3. optional mandatory production deep validation that scans all active segment `games.sqlite` indexes and proves zero cross-segment duplicate hashes.

No duplicate game can be counted merely to reach 10M.

## Query architecture

Production queries never read PGN at request time. Every segment has precomputed:

- game metadata/hash index;
- opening statistics;
- hash-partitioned position statistics;
- position-to-game references.

`query-production.mjs` fans out only across active segment indexes, merges counters, uses cursor pagination for game references, and has a bounded memory cache. Missing indexes return `UNAVAILABLE` rather than affecting Stockfish, board analysis, user state, training state or static SEO pages.

## Incremental releases

`v1.1` can use `v1` as its parent. Existing segments remain byte-identical. New data is written only to new content-addressed segment directories.

A later release can retire a bad/outdated segment and add replacement segments without deleting or mutating the old segment. The old release remains reproducible.

## Uploads

`upload-release.mjs` creates a checksum-addressed upload plan for only the release's added segments plus release/validation metadata. File-level state makes retries resumable: already copied files are skipped only after checksum verification.

The destination can be a mounted object-store/rclone/FUSE path. Provider-specific credentials are intentionally outside the source tree.

## Production proof gate

Source/fixture validation does not count as a 10M corpus run. Production PASS requires:

- exact active game total >= 10,000,000;
- exact total equals the configured release target;
- composition targets met;
- every active segment/file checksum valid;
- all provenance remains approved CC0 input;
- deep cross-segment game-hash duplicate count = 0;
- query benchmark run against the actual production indexes.

The validator writes these exact values to `validation/<version>.json`.
