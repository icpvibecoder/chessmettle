# ChessAnvil Phase 4 — Analytics + Retention Measurement Handoff

Date: 2026-10-04
Base: `chessanvil-phase3-native-activation-starter-drill-source-ready.zip`

## Scope

Phase 4 closes the confirmed measurement gaps from the ChessAnvil traffic/ad-revenue audit without changing public routes, chess engines, corpus architecture, entitlements, saved user data, or the Phase 1–3 release/SEO/activation repairs.

The implementation adds privacy-preserving, first-party aggregate product measurement for the activation loop:

`landing -> task start -> valid import -> usable analysis -> mistake save -> drill completion -> later active session`

It deliberately does **not** send or aggregate PGN, FEN, moves, usernames, Principal IDs, URLs, query strings, or free-form user text.

## Implemented

### First-party aggregate collector

- Added a fixed `ProductMetricEvent` backend contract and bounded aggregate counters.
- Added a timestamped Motoko migration: `src/backend/migrations/20261004_105500.mo`.
- Preserved the historical migrations unchanged and appended the new migration in timestamp order.
- New actor stable fields are type-only declarations, following the current Caffeine/Motoko migration pattern.
- The observation day is derived on the canister; the client cannot choose the event day.
- Event rows are bounded by a rolling retention window and maximum unique-row cap.
- The write endpoint does not persist or branch on caller identity.
- Aggregate reads are admin-only.

### Browser analytics bridge

- Reworked `product-analytics.ts` around a bounded offline queue.
- Aggregate payload is limited to fixed event, bounded locale, bounded semantic entry, and optional coarse activation-cohort day.
- Paths retained for local diagnostics have query/hash stripped and are never sent to the aggregate collector.
- Added one `session_started` denominator per browser session.
- Added a site-wide bridge that flushes aggregate events when the actor is ready/online and retries bounded queued events.

### Correct event semantics

- `sign_in_attempted` is recorded before the login flow; `sign_in_succeeded` is emitted only after authentication is actually observed.
- `valid_import` fires only after a valid pasted/fetched game is accepted.
- Analysis task start and usable analysis completion are separate events.
- Saving real critical positions records `mistake_saved` only after storage succeeds.
- Training now distinguishes start, failed move, reveal, abandon, and terminal completion.
- Wrong moves no longer count as completed training.
- Play records a task start only after the user has actually made a move.

### Safe attribution

- Localized landing pages emit `landing_view` with registry locale and semantic page ID.
- Major Home/header/mobile/product-funnel CTAs use bounded semantic-entry IDs.
- Shared product routes keep locale attribution without copying URL query strings into analytics.

### Retention definitions

The aggregate collector uses an activation cohort created by the first usable analysis or completed drill.

- **D7 return window** = a later active session on days 7–13 after activation.
- **D30 return window** = a later active session on days 30–36 after activation.

These are intentionally named windows. They are not described as exact day-7/day-30 retention.

### Admin reporting

The Account page now contains an authenticated admin-only, noindex aggregate panel with a rolling 120-day view for:

- sessions;
- landing views;
- task starts;
- valid imports;
- usable analysis results;
- mistakes saved;
- drills completed;
- D7 return window;
- D30 return window.

The panel receives aggregate counters only and exposes the denominator used for retention windows.

### Privacy disclosure

The Privacy page now documents aggregate product measurement and the excluded data classes.

## Validation completed in this environment

- Phase 4 product-metrics source audit: **PASS 28/28**.
- TypeScript 5.8.3 parser/transpile scan: **365 files / 0 syntax errors**.
- Phase 1 integrity regression: PASS.
- Phase 2 localized-output source regression: PASS.
- Phase 3 activation regression: PASS.
- Multilingual/SEO activation-retention source regression: PASS.
- Real `.old` deployment-baseline source gate: PASS.
- Final-release source gate: PASS with the two historical migrations preserved and the new timestamped migration appended.
- Stockfish Lite asset integrity: PASS.
- Phase 48H storage/external-corpus source audit: PASS.
- Cumulative source validator: **10 PASS / 5 REVIEW / 0 BLOCK**.

## REVIEW — must be executed in UserLAnd/Caffeine

This environment does not contain the project dependency install, `pnpm`, Motoko compiler/Caffeine CLI, Biome, Vitest, or Vite runtime toolchain. Therefore the following are not falsely marked PASS:

1. Motoko stable-state migration compatibility against the real `.old` predecessor.
2. Caffeine-generated Candid/bindgen parity with the manually source-ready frontend declarations.
3. Full TypeScript project typecheck.
4. Focused Phase 4 and full Vitest regression suite.
5. Biome project check.
6. Real Vite production build and post-build security/SEO/payload gates.
7. `caffeine check --fix` and `caffeine preview --build`.

Run `CHESSANVIL_PHASE4_VALIDATE_USERLAND.sh` from the project root. A production-ready PASS requires all blocking gates to succeed.

## Preservation notes

- No public route was added.
- No Phase 45 engine code, Stockfish asset, Phase 48 corpus implementation, or bulk corpus payload was changed.
- No user chess data is placed in the aggregate analytics contract.
- Existing local diagnostic analytics remain browser-local and are explicitly distinct from aggregate cohort reporting.
- The real `.old/src/backend/dist/backend.most` restored in Phase 1 remains intact.
