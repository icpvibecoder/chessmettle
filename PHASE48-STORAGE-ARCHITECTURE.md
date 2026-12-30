# ChessAnvil Phase 48 — Storage Architecture

## Status

Phase 48H implements the production storage boundary and validation gates. Bulk corpus data remains external to the ChessAnvil application source. This document describes the runtime/storage contract; it does **not** claim that the real 10M+ release has been ingested in this build environment.

## Separation of concerns

```text
ChessAnvil Product Logic
        |
        v
CorpusRepository
   |         |
   |         +--> CorpusCache (release-version aware)
   |
   +--> CorpusIndex
   |      |- Position Index
   |      |- Opening Index
   |      |- Puzzle Index
   |      `- Evaluation Index
   |
   `--> CorpusStorageAdapter
          |- HTTP/Object/File Storage
          |- ICP Sharded Storage
          `- Migration/Failover Adapter

External immutable data
   |- catalog.json
   |- releases/v1/release.json
   |- segments/<immutable-id>/...
   |- Phase48F position/opening evidence indexes
   |- Phase48E puzzle indexes/shards
   `- Phase48E evaluation indexes/shards
```

`CorpusRepository` is the only product-facing boundary. Product features do not know which storage backend holds bytes and do not scan PGNs.

## Initial scalable storage

`HttpObjectCorpusStorageAdapter` reads immutable corpus objects through HTTPS. This works with object/file storage gateways that expose stable URLs and byte-range reads. It is suitable for the initial deployment because bulk bytes stay outside the Caffeine source ZIP and can be served independently of the application canister.

Caffeine's documented file-storage model also keeps file bytes outside the app canister and stores only compact references in application state. That makes it compatible with the Phase 48 separation rule when the corpus operator chooses to use Caffeine-managed file storage.

## ICP-native path

`IcpNativeCorpusStorageAdapter` accepts an actor/gateway-neutral `IcpCorpusReadClient`. A production ICP topology can therefore use dedicated canisters without changing `CorpusRepository` or product logic:

```text
ChessAnvil Core / User State Canister
  |- user account + saved cloud progress only
  `- compact corpus registry pointer only

Corpus Registry Canister
  |- active release/version
  |- manifest hashes
  `- shard routing metadata

Position Index Canister(s)
Opening Index Canister(s)
Puzzle Index Canister(s)
Evaluation Index Canister(s)

Immutable Data Shard Canisters
  |- game shards
  |- position/evidence shards
  |- puzzle shards
  `- evaluation shards
```

Large immutable corpus bytes must not be placed in the critical user-state canister or in one Motoko stable variable. ICP stable memory persists across upgrades and is large per canister, but a 10M–100M+ corpus should be horizontally sharded so release growth, failure domains, and upgrades remain independent.

## Backend migration

`MigratingCorpusStorageAdapter` reads from a primary backend and falls back to the previous backend. This supports staged migration such as:

1. object/file storage is the active source;
2. ICP shard canisters are populated and checksum-verified;
3. reads prefer ICP but fail over to object storage;
4. after an observation period, the old backend can be retired without product-code changes.

## Release/version model

Phase 48D releases remain immutable snapshots over immutable segment IDs:

- `v1`: initial production release;
- `v1.1`: retain valid v1 segments and add/replace selected segments;
- `v2`: larger or materially changed corpus release.

Application upgrades read the currently active release from a small catalog. They do not rebuild or re-upload corpus shards.

## Caching

`VersionAwareMemoryCorpusCache` separates namespaces for:

- manifest/release metadata;
- immutable-shard metadata;
- hot positions;
- opening trees;
- evaluation evidence.

All keys include the corpus release version. Switching releases invalidates the old release cache without touching user data. Immutable shard bytes should also use storage/CDN cache headers where supported.

## Failure isolation

Corpus failures are converted into typed `DEGRADED` or `UNAVAILABLE` results. The repository does not throw corpus outages into unrelated application systems. Corpus loss must not prevent:

- board/legal move interaction;
- Stockfish 19/WASM analysis;
- saved user/cloud data;
- Personal Chess Graph and local intelligence;
- already stored/local training;
- multilingual SEO/static pages.

The user-facing fallback message states that reference evidence is temporarily unavailable and that core/local analysis remains available.

## Source ZIP rule

Normal source and Caffeine builds contain schemas, interfaces, manifests/examples, access logic, caching, validation scripts, and offline tooling only. They must not contain `.pgn`, `.zst`, `.sqlite`, `.parquet`, or other production corpus payloads.

## Current implementation files

- `src/frontend/src/corpus/runtime-storage.ts`
- `src/frontend/src/corpus/storage-adapters.ts`
- `src/frontend/src/corpus/index-adapters.ts`
- `src/frontend/src/corpus/runtime-cache.ts`
- `src/frontend/src/corpus/repository.ts`
- `src/frontend/src/corpus/degraded-state.ts`
- `training/phase48h/validate-production-corpus.mjs`

## Authoritative external references

- ICP stable memory / regions: https://docs.internetcomputer.org/languages/motoko/icp-features/stable-memory/
- ICP data persistence guidance: https://docs.internetcomputer.org/guides/backends/data-persistence/
- Caffeine file storage: https://help.caffeine.ai/hc/en-us/articles/46899797313812-What-Is-File-Storage
- Caffeine ZIP upload rules: https://help.caffeine.ai/hc/en-us/articles/49135143011860-Downloading-and-Uploading-Your-Project-Code
