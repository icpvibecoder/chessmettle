# ChessAnvil Phase 48B — Offline Corpus Ingestion Pipeline handoff

Phase 48B extends the Phase 48A corpus contracts with an offline, resumable dataset transformation pipeline. It does not ingest or bundle the multi-million-game corpus.

## Implemented

- `.pgn.zst` streaming decompression through `zstd -dc` without a giant decompressed temporary archive.
- streaming one-game PGN processing.
- legality validation using the existing ChessAnvil dependency-free chess rules engine.
- standard/result/move-count/rating/year/time-control/BOT/termination/custom-start filtering.
- content-based game deduplication across source IDs and shards.
- normalized four-field FEN SHA-256 position hashing.
- rating cohorts: `<1200`, `1200–1599`, `1600–1899`, `1900–2199`, `2200–2399`, `2400+`.
- time-control cohorts: classical/rapid/blitz/bullet/other.
- PGN ECO/opening/variation extraction plus optional external ECO prefix map.
- position next-move/result/rating/time/year statistics.
- opening result/rating/time statistics.
- 50k–100k production shard configuration, default 75k.
- JSONL+Zstandard games/positions/openings shards with SHA-256 and metadata sidecars.
- manifest and upload-manifest generation.
- external-output safety gate: corpus output cannot be inside the ChessAnvil source tree.
- SQLite transactional checkpoint/resume state.
- safe SIGINT/SIGTERM checkpoint behavior.
- deterministic rerun/resume output verified by fixture checksums.
- empty `evaluations/` and `puzzles/` output namespaces reserved for future ingestion formats.

## Preservation

No Phase 45 engine/training, player intelligence, backend, II, local-first, Phase 47 localization or normal frontend build path is invoked or replaced by Phase 48B.

The Phase 48A source registry remains the license authority. The pipeline refuses disabled/isolated source IDs.

## Source/data boundary

`training/phase48b/` contains only tooling, tiny fixtures and documentation. Runtime corpus output is required to be external. Generated `.zst` shards are not part of the source ZIP.

## Validation

The fixture suite proves:

1. two valid games are accepted;
2. BOT game is rejected;
3. same game under a different source ID is deduplicated;
4. an illegal SAN sequence is rejected;
5. rapid/blitz cohorts are generated;
6. direct PGN and streaming Zstandard input both work;
7. output checksum verification passes;
8. two clean runs produce identical shard hashes;
9. checkpoint + resume produces the same shard hashes as an uninterrupted run.

See `PHASE48B_SOURCE_VERIFICATION.md`, `PHASE48B_FINAL_VALIDATION.txt` and `docs/phase48b/PIPELINE.md`.
