# ChessAnvil Phase 48A — Source Verification

Revision: `corpus-architecture-licensing-2026-10-03`

## PASS

- Corpus architecture is additive and contains no bulk corpus payload.
- Required typed structures are implemented: CorpusManifest, CorpusVersion, CorpusSource, CorpusLicense, CorpusShard, GameRecord, PositionRecord, MoveStatistic, OpeningRecord, RatingBucket, TimeControlBucket, EvaluationRecord, PuzzleRecord, IngestionRun and CorpusChecksum.
- Game/position contracts contain the requested fields.
- Storage is descriptor/index oriented; immutable shard bytes remain external to the CaffeineAI project.
- Position lookup, opening statistics, human move frequency, rating/time-control comparisons, puzzles and cached evaluation query interfaces are defined.
- Personalized training evidence references aggregate corpus data without requiring player-data upload.
- Every future retrieved dataset must carry source, source URL, license, license URL, retrievedAt, datasetVersion, checksum and transformVersion.
- Lichess standard games, puzzles and evaluations are the only ingestion-enabled Phase 48A source classes.
- Lichess Broadcast is separately represented as CC BY-SA 4.0 and disabled from the main CC0 ingestion path.
- `/sources` documents provenance and licensing publicly.
- Phase 47 multilingual source audit passes after the changes.
- Phase 47 protected hashes remain unchanged.
- Stockfish vendor integrity and deployment baseline checks pass.
- Existing final-release source audit continues to pass with 336 discovery URLs.
- Phase 48A core corpus TypeScript passes a dedicated strict no-emit compile; modified UI/router files also pass TypeScript parser validation; Node and shell scripts pass syntax checks.

## REVIEW

The validation container does not include project `node_modules`/pnpm, so dependency-backed full typecheck, Biome, Vitest, real Vite build and Caffeine CLI gates remain UserLAnd/runtime gates. The standalone `tsc` attempt stopped because `@types/node` and `vite/client` definitions were unavailable, not because of a Phase 48A source diagnostic.

## Explicit non-claims

Phase 48A does not download or ingest 10M games, create remote storage, provision a service, create billable infrastructure, or claim a live corpus backend.
