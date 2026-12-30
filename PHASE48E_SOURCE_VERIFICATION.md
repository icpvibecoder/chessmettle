# PHASE 48E SOURCE VERIFICATION

Status is source/fixture verified, not a claim of full external corpus ingestion.

PASS targets:
- puzzle legality + solution replay
- mate-tag correctness on fixture
- rating/theme/index enrichment
- evaluation lookup/provenance
- normalized position hashing
- collision guard
- engine-version difference detection
- live Stockfish authority over corpus when requested
- deterministic personalized puzzle ranking
- checksum-protected external shards
- Phase 48A–48D preservation audits

REVIEW targets requiring the user's full dependency/deployment environment:
- full pnpm typecheck/Biome/Vitest/Vite build
- Caffeine CLI check/build
- real multi-million puzzle build
- real selective evaluation build from the full external evaluation source
