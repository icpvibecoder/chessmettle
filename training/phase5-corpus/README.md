# ChessAnvil reference-corpus release kit

This folder contains operator configuration for verified 10M, 25M, 50M and 100M release tiers. It does not contain bulk games. Use the existing Phase 48B ingestion pipeline to create licensed normalized inputs, then `training/phase48d/scale-corpus.mjs` to build/validate/publish an immutable release, Phase 48E/F to produce puzzle/evaluation/evidence indexes, and Phase 48H for the final deep production validation.

The product must never display a tier from these target files. It displays only the exact count in a validated active release.

Runtime UI configuration after a release is published:

- `VITE_CORPUS_STORAGE_BASE_URL`: immutable corpus catalog/release root
- `VITE_CORPUS_QUERY_BASE_URL`: query gateway implementing `/health`, `/position`, `/opening-tree`, `/evaluations`

Keep bulk corpus bytes outside the CaffeineAI application ZIP.
