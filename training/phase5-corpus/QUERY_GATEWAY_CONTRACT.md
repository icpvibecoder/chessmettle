# Reference query gateway contract

The browser product uses a small read-only query gateway in front of the validated Phase 48 corpus indexes. The gateway must expose these JSON endpoints:

- `GET /health` → HTTP 200 when the active reference index is queryable.
- `POST /position` with `{ "positionHash": "<sha256>", "filters"?: {...}, "limit"?: 12, "cursor"?: null }`.
- `POST /opening-tree` with `{ "positionHash": "<sha256>", "filters"?: {...}, "depth"?: 3 }`.
- `POST /evaluations` with `{ "positionHash": "<sha256>" }`.

The browser hashes the normalized FEN locally and does not need to send the FEN for ordinary human-reference queries. The gateway must not accept arbitrary raw-PGN scans on request paths; it serves precomputed Phase 48D/F indexes only. Responses must be scoped to the active validated release.

For ICP deployment, this contract can be backed by dedicated sharded read canisters or an HTTP-facing query canister. Keep the bulk corpus outside the application asset canister.
