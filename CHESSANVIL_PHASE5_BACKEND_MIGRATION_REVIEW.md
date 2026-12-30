# ChessAnvil Phase 5 — backend migration review

Status: **SOURCE PASS / CAFFEINE COMPILE REVIEW**

Phase 5 adds three aggregate-only monetization events to the Phase 4 product-metrics variant:

- `ad_slot_eligible`
- `ad_request_started`
- `ad_request_failed`

No identity, Principal, username, PGN, FEN, move, URL/query string or ad creative is added to the aggregate payload. Existing payload fields remain `event`, `locale`, `entry`, and optional coarse `cohortDay`.

Because `ProductMetricEvent` is stored inside the stable `productMetricCounts` map, Phase 5 does **not** silently mutate the Phase 4 stable type. It adds `src/backend/migrations/20261004_125500.mo`, which defines the previous event/count types, creates a map using the expanded event type, converts each existing row with an exhaustive `upgradeEvent` switch, and preserves `productMetricState`.

The real Phase 1 `.old/src/backend/dist/backend.most` baseline remains present and unchanged. No `preupgrade` hook or new `await` boundary was introduced.

## Mandatory release proof

The migration is not called production-certified until the normal Caffeine toolchain succeeds against the restored real predecessor signature:

1. `caffeine check --fix`
2. re-run `node src/frontend/scripts/phase4-product-metrics-audit.mjs`
3. re-run `node src/frontend/scripts/phase5-monetization-audit.mjs`
4. full frontend TypeScript/Biome/Vitest/build
5. `caffeine preview --build`

`caffeine check --fix` is also the authoritative binding-regeneration gate. The source-ready Candid declarations have been updated for review, but manually updated generated files are not treated as production proof.

The current ICP guidance was checked before the backend change. Its top-level instruction says current skills/tooling are authoritative because Motoko and IC tooling change rapidly. The dedicated writing-Motoko skill endpoint could not be fetched from this environment, so the package deliberately leaves the actual Caffeine compile/migration proof as REVIEW rather than fabricating it.
