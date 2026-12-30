# ChessAnvil Phases 37–39 — Source Verification

Status: **SOURCE-READY; USERLAND DEPENDENCY-BACKED VALIDATION REQUIRED**

## Completed in the build environment

- Phase 13–16 source audit: PASS
- Phase 17–22 source audit: PASS
- Phase 23–27 source audit: PASS
- Phase 28–32 SEO source audit: PASS
- Phase 33 source audit: PASS
- Phase 33 EXTREME/Omega source audit: PASS
- Phase 34–35 source audit: PASS
- Phase 36 source audit: PASS
- Phase 37–39 source audit: PASS
- Final release source audit: PASS
- Deployment baseline audit: PASS
- Stockfish vendor integrity audit: PASS
- Pure Phase 37–39 TypeScript model check with global TypeScript: PASS
- Phase 37–39 test-source TypeScript check with a minimal Vitest declaration: PASS
- Changed/new TypeScript/TSX syntax transpile check: PASS
- Validator shell syntax: PASS
- Protected-source manifest generated for 90 files

## Deferred to UserLAnd

The source-ready package intentionally excludes installed dependencies. UserLAnd must run `PHASE37_39_VALIDATE_USERLAND.sh` to prove:

- package installation / Caffeine dependency resolution
- Phase 34–35, Phase 36 and Phase 37–39 project typechecks
- full project TypeScript
- Biome
- Phase 37–39 Vitest suite
- focused regression suites
- full regression suite
- production build
- built SEO/release/security/deployment audits
- Phase 36 entitlement runtime
- `caffeine check`
- `caffeine build`
- final protected hashes

## REVIEW items intentionally not activated

1. **Master-game corpus** — matcher is implemented, but a large built-in corpus is not bundled until rights/provenance are reviewed. Only public-domain, licensed or user-provided records are accepted.
2. **Cross-user research transport** — privacy-safe contribution and aggregation algorithms are built, but no network upload is added. A separately reviewed backend/privacy design is required.
3. **Coach Marketplace** — permission model/readiness guard is built, but launch stays blocked until identity, moderation, payment/refund/payout, dispute and audit-log safeguards exist.
4. **Public SDK** — internal protocol exists, but it is intentionally not exposed as a public stable SDK yet.

These REVIEW items are not P1 defects in the released local-first capability layer; they are fail-closed boundaries required by the specification itself.
