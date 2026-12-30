# ChessAnvil Phase 48 — Corpus Validation

## Release decision

**PHASE 48 PRODUCTION COMPLETION: BLOCKED — REAL EXTERNAL CORPUS NOT PRESENT IN THIS BUILD ENVIRONMENT**

Phase 48H source/runtime architecture can pass independently, but the user-defined completion rule requires a real validated external corpus. No production corpus/evidence/puzzle/evaluation roots were supplied or mounted here, so exact 10M+ totals and deep file checksums cannot be truthfully reported.

## What can be validated in this package

- storage/index/repository/cache abstraction;
- object/file storage adapter;
- ICP-native sharded read adapter;
- storage-backend migration/failover;
- version-aware cache invalidation;
- failure isolation and degraded-state messaging;
- source ZIP bulk-data guards;
- all Phase 48A–48G source/fixture gates available in the repository;
- Phase 47 multilingual source regression protection;
- Stockfish asset integrity source gate;
- Caffeine deployment baseline source gate.

## Production-only gate

The real completion validator is:

```bash
node training/phase48h/validate-production-corpus.mjs \
  --corpus-root /path/to/real/phase48d-corpus \
  --evidence-root /path/to/real/phase48f-evidence \
  --puzzle-root /path/to/real/phase48e-puzzles \
  --evaluation-root /path/to/real/phase48e-evaluations \
  --deep
```

It refuses to PASS without:

1. a published active release with at least 10,000,000 exactly counted games;
2. every active segment manifest checksum matching;
3. every active corpus file SHA-256 matching;
4. exact segment game-count sum matching the release total;
5. CC0 provenance for the main corpus;
6. a Phase 48F evidence index built from the same active release and exact game total;
7. a non-empty real CC0 puzzle corpus with valid checksums;
8. a non-empty real CC0 evaluation corpus with valid checksums and position-frequency prioritization;
9. a successful real indexed-position latency benchmark.

## No placeholder claims

Fixture counts, source registry capacity targets, and example manifests are not accepted as production totals. This report must remain BLOCKED until the external validator returns `productionComplete: true`.
