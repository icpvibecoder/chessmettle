# ChessAnvil — Phase 1 handoff

## Scope completed

Phase 1 repairs the **release integrity and build-gate blockers** identified in the 4 October traffic/ad-revenue audit. It does not implement Phase 2's localized HTML-generator repair.

### 1. Real predecessor baseline restored

`.old/src/backend/dist/backend.most` was recovered from the preserved Phase 40–44 source archive and restored byte-for-byte. It is 1,899 bytes with SHA-256 `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`. `mops.toml` still uses that path with `check-limit = 1`. The deployment-baseline source gate now passes.

### 2. Six TypeScript findings repaired in source

- `SiteHeader.tsx`: route/hash navigation now uses a discriminated entry type so typed router links receive route literals only.
- `MobileNav.tsx`: same route/hash narrowing repair.
- `LocalizedSeoPage`/registry contract: `LocalizedBreadcrumb` is now a real readonly `[string, string]` tuple.
- `game-review.test.ts`: both audited `AnalyzedMove` fixtures now include UCI evidence.
- `phase15-16-labs.test.ts`: audited fixture now includes UCI evidence.

### 3. Five failing/stale tests reconciled

- Sitemap child-path expectations support nested locale sitemap files.
- Sitemap inventory assertions derive counts and URL membership from `multilingual-url-policy.json` rather than freezing the pre-multilingual 240-URL total.
- Malformed-FEN test matches current user copy and still verifies the board is untouched.
- Training-route title check accepts the current typographic apostrophe.
- Phase 45 history reconstruction now uses/asserts correct en-passant target squares and independently checks reconstructed FEN plus the UCI position command.

### 4. Validation added

`src/frontend/scripts/phase1-release-integrity-audit.mjs` protects the restored baseline and all audit-specific repairs. `PHASE1_VALIDATE_USERLAND.sh` runs the source gates and, when the normal dependency/CLI environment exists, full TypeScript, Biome, Vitest, direct Vite, built security/baseline checks and Caffeine validation.

## What remains REVIEW

This execution environment does not contain the project's installed pnpm dependency tree or Caffeine CLI, so full TypeScript/Biome/Vitest/Vite/Caffeine evidence must be produced by the included UserLAnd validator. The implementation fixes are present; dependency-backed certification is not fabricated.

## Deliberately deferred to Phase 2

The official package-level frontend build invokes the localized prerender generator after Vite. The external audit demonstrated that this generator currently inherits the English homepage body on the 96 localized routes. That P0 issue belongs to Phase 2 and is intentionally left visible rather than bypassed here.
