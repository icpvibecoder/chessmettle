# ChessAnvil Phase 48B — Source Verification

Revision: `phase48b-offline-corpus-ingestion-2026-10-03`

## PASS — implemented and executed

- Phase 48B offline source audit.
- Production shard target defaults to 75,000 games and is constrained to 50,000–100,000 outside fixtures.
- Heavy ingestion is absent from normal frontend/Caffeine build scripts.
- Corpus output is refused when it resolves inside the ChessAnvil source tree.
- Phase 48A remains architecture-only in the application manifest: zero bulk shards and zero ingestion runs.
- Streaming plain-PGN input.
- Streaming `.zst` decompression through `zstd -dc`; no complete decompressed source archive is written.
- Streaming PGN game framing.
- Legal move replay using the existing ChessAnvil dependency-free chess rules engine compiled into a temporary offline runtime.
- Standard/result/minimum-ply/rating/year/time-control/BOT/termination/custom-start filtering.
- Content-based cross-ID game deduplication.
- Stable normalized-FEN SHA-256 position hashes.
- ECO/opening/variation extraction from PGN headers plus optional external prefix mapping.
- Position next-move/result/rating/time/year cohort aggregation.
- Opening result/rating/time cohort aggregation.
- SQLite transactional checkpoint state and `--resume`.
- Safe `CHECKPOINTED_PARTIAL` behavior; partial runs do not finalize undersized shards or claim a complete source checksum.
- SIGINT/SIGTERM requests a safe checkpoint.
- JSONL+Zstandard game/position/opening shard generation.
- Per-shard metadata sidecars, SHA-256, byte counts, record counts, source/license/version/schema/timestamp metadata.
- Corpus `manifest.json`, `upload-manifest.json`, `READY` marker on complete runs.
- Upload manifest excludes local checkpoint state.
- Fixture test: 5 source games -> 2 accepted, 3 rejected (1 BOT, 1 content duplicate, 1 illegal move sequence).
- Fixture test verifies rapid and blitz cohort generation.
- Fixture test verifies direct PGN and `.zst` source paths.
- Fixture test verifies two clean runs produce identical game/position/opening shard SHA-256 values.
- Fixture test verifies checkpoint + resume produces those exact same shard SHA-256 values.
- Output verifier checks manifest/layout/sidecars/checksums and accepted-game count agreement.
- Phase 48A source audit remains PASS.
- Phase 47 multilingual source audit remains PASS.
- All Phase 47 protected hashes remain unchanged.
- Stockfish vendor asset integrity remains PASS.
- Caffeine deployment baseline source audit remains PASS.
- Existing final-release source audit remains PASS, including the 336-URL sitemap state inherited from Phase 47.

## REVIEW — environment-dependent full-project gates

The validation environment does not currently expose the project `pnpm` installation or Caffeine CLI, so these remain REVIEW rather than being claimed as PASS:

- full frontend TypeScript workspace typecheck;
- Biome;
- Vitest full application suite;
- Vite production build;
- `caffeine check --fix` / Caffeine build gates.

These are not Phase 48B ingestion failures. The Phase 48B rules runtime is independently compiled with the available TypeScript compiler and the full Phase 48B fixture/integration suite passes.

## Full-corpus non-claim

No 10M+ game dataset was downloaded, ingested, generated or bundled during Phase 48B. The completed artifact is the reproducible offline ingestion system plus tiny fixtures only.

## Final validation result

`PASS=15 REVIEW=5 BLOCK=0`

See `PHASE48B_FINAL_VALIDATION.txt` and `PHASE48B_STATUS.json`.
