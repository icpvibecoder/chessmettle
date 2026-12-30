# ChessAnvil Phase 48 — Data Sources and Licensing

## Main corpus policy

The production ChessAnvil reference corpus accepts only source datasets with documented redistribution and commercial-use rights. The main corpus track is CC0. A source with different obligations must remain isolated and cannot be silently merged into the CC0 release.

## Approved source classes

| Source ID | Dataset | Source URL | Licence | Main corpus |
|---|---|---|---|---|
| `lichess-standard-games` | Lichess standard games | https://database.lichess.org/ | CC0 1.0 | Approved |
| `lichess-puzzles` | Lichess puzzle database | https://database.lichess.org/#puzzles | CC0 1.0 | Approved independent evidence layer |
| `lichess-evaluations` | Lichess evaluation database | https://database.lichess.org/#evals | CC0 1.0 | Approved independent evidence layer |
| `lichess-broadcast-isolated` | Lichess official Broadcast games | https://database.lichess.org/#broadcasts | CC BY-SA 4.0 | Isolated; not enabled in the main CC0 path |

Licence URLs:

- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/

## Required provenance per retrieved dataset

Every real dataset version must record:

- source/source ID;
- source URL;
- licence and licence URL;
- retrieval timestamp;
- upstream dataset version/file identity;
- upstream checksum where published;
- locally verified SHA-256 checksum;
- transform version;
- output release/version;
- immutable shard checksums.

No source-level licence registry entry is proof that a file was actually downloaded. Production validation accepts only retrieved files with real provenance and verified checksums.

## Game-corpus quality selection

Phase 48D uses deterministic, globally deduplicated selection and tracks overlapping quality coverage instead of concatenating independent buckets. The target release preserves rating, time-control, year, ECO/opening and source diversity while refusing duplicates used only to inflate the count.

## Puzzle corpus

Phase 48E validates puzzle move legality and solution sequencing before acceptance. Puzzle indexes support theme, rating, opening, material pattern, pawn structure, Position DNA, curriculum skill and weakness-category retrieval.

## Evaluation corpus

Phase 48E accepts useful precomputed evaluations as evidence, not engine authority. Production evaluation ingestion must use Phase 48D position-frequency evidence so frequently encountered/useful positions are prioritized. Stored evidence records engine/version/depth/nodes/PVs/provenance. Fresh Stockfish 19/WASM analysis remains authoritative when stronger or newer analysis is requested.

## Broadcast isolation

Broadcast data has different licence obligations and remains disabled in the main CC0 ingestion path. Any future Broadcast integration requires its own release track, attribution handling, ShareAlike review and separate manifests.

## Current production-data status

This source package contains no production game/puzzle/evaluation payloads. The final Phase 48 production validator requires external roots for the published game corpus, Phase 48F evidence index, Phase 48E puzzle corpus and Phase 48E evaluation corpus. Until those real roots pass deep validation, Phase 48 is not marked production-complete.
