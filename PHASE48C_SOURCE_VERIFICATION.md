# Phase 48C source verification

PASS source/fixture evidence:

- Phase 48C source audit.
- Deterministic stratified selection fixture.
- CC0-only Phase 48B input gate and checksum verification.
- Selected game-shard checksums.
- Hash-partitioned position indexes and paginated position→game lookup.
- Move/result/rating/time/year/opening query statistics.
- Honest missing-corpus fallback.
- Query benchmark harness.
- Phase 48A/48B/47 and Stockfish source gates remain available and unchanged.

REVIEW until external run:

- approximately 1,000,000 real CC0 Lichess games imported;
- real unique-position count;
- real-pilot duplicate/illegal rejection totals;
- 1M index size and target-device query latency;
- real pilot shard/index checksum validation;
- full project pnpm/Biome/Vitest/Vite/Caffeine gates when dependencies/CLI are available.
