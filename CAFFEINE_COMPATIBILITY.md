# Caffeine Compatibility Contract

Every external ChessMettle edit must remain round-trip compatible with CaffeineAI.


## Repair R4 rebrand and deployment continuity

- Public brand: **ChessMettle**.
- Keep the existing Caffeine project ID, `[workspace]` topology, backend name, generated bindings, migration history, canister state and `.old` stable baseline unchanged during the rebrand.
- Keep legacy browser-storage/internal namespaces such as `chessanvil.*` for backwards compatibility unless an explicit, tested data migration replaces them.
- The current canonical production origin remains authoritative until the owner supplies and validates a replacement domain. A brand rename is not permission to invent or silently migrate an origin.
- Preserve Internet Identity principal continuity: do not set a temporary preview/draft origin as `ii_derivation_origin`; test any future origin migration before rollout.
- `/.well-known/ii-app-metadata` and the referenced same-origin ChessMettle logo must be emitted with the expected JSON/image content types and CORS headers.
- `/intelligence` and `/reference` are private product routes with direct-load noindex shells; they must remain absent from public sitemaps.
- Run `CHESSMETTLE_REPAIR_R4_VALIDATE_USERLAND.sh` and then the live-origin audit on the exact preview candidate before promotion.

## Preserve
- `caffeine.toml`
- `mops.toml`
- `src/frontend/caffeine.toml`
- `src/frontend/package.json`
- `src/backend/caffeine.toml`
- existing `src/frontend/` and `src/backend/` roots

Keep `@caffeineai/core-infrastructure` and `@caffeineai/object-storage` as package dependencies/imports. Never vendor or replace them with local copies.

## Change discipline
- Extend healthy components instead of broadly refactoring them.
- Do not switch package managers or upgrade unrelated dependencies.
- Keep Stockfish as one browser-loaded engine asset; do not duplicate it.
- Do not embed giant opening/puzzle databases in the initial bundle.
- Lazy-load heavy feature routes and future datasets.
- Do not hardcode `caffeine.xyz`, localhost, preview/staging/deployment hosts into production SEO output.
- Preserve centralized site-origin, canonical, metadata, sitemap and structured-data helpers.

## Handoff gate
Run local typecheck/build/critical tests where dependencies are available, inspect payload growth, then run on an authenticated Caffeine CLI environment:

```bash
caffeine check --fix
caffeine preview --build
```

If either command fails, fix only the reported compatibility/build issue before broader changes.

## Phase 4 security guardrails
- Keep custom user-state reads/writes keyed from the authenticated `caller`; never trust a frontend-supplied Principal as an ownership selector.
- Reject the anonymous principal for all cloud-account methods.
- Keep per-user cloud data bounded and validate the client snapshot independently of backend limits.
- Do not add a custom `preupgrade`/`pre_upgrade` hook without a dedicated upgrade review.
- Do not add backend `await` boundaries without reviewing partial-state and reentrancy behavior.
- Do not enable OQL entities for user records.
- Do not hardcode temporary hosts into `ii_derivation_origin` or `/.well-known/ii-alternative-origins`.
- Do not add third-party executable JavaScript, remote fonts, or remote CSS without an explicit supply-chain/CSP review.
- Preserve the build-time `security-audit.mjs` and forbidden-host gates.
- Deployed-only checks (controllers, certified response headers, actual II derivation origin, cycles/freezing threshold) must be completed on the Caffeine preview/live canisters; source inspection cannot prove them.

## Phase 9C/9D compatibility
Phase 9C/9D does not change Caffeine project topology, backend state, generated declarations, package manifests or vendored engine assets. New logic is frontend-only and retains the single-worker UserLAnd validation path. The provider abstraction is local-only; no new external service or credential is required.

## Phase 9E/9F extension

Phase 9E/9F is frontend-only and preserves the existing Caffeine project identity, backend state/migrations, generated infrastructure dependencies and stable baseline. It introduces no new remote API/AI dependency and no new public route. Validate with `PHASE9EF_VALIDATE_USERLAND.sh` before deployment.

## Phase 13–16 compatibility note

Phase 13–16 does not modify the protected Caffeine project structure, generated bindings, backend state schema, migration history, package manifests, canister configs or vendored Stockfish executable assets. All new functionality is frontend-local and remains inside existing `/training` and `/analysis` surfaces.
