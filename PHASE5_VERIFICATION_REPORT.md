# ChessAnvil Phase 5 Verification Report

Date: 2026-09-30

## Local verification completed

| Check | Result |
|---|---|
| Protected Caffeine manifests vs Phase 4 | PASS — unchanged |
| Correct `actor-idl` compiler flag | PASS |
| New npm dependencies | PASS — none |
| TypeScript/TSX syntax parse | PASS — 156 files |
| Prerender generation | PASS — 197 routes |
| Controlled URL cap | PASS — 197 within 150–250 |
| Child sitemaps | PASS — 8 |
| Unique generated titles | PASS — 197 |
| Unique generated descriptions | PASS — 197 |
| Generated canonical matching | PASS |
| One H1 per generated route | PASS |
| Sitemap route parity | PASS — 197 URLs |
| Forbidden-host scan | PASS |
| Phase 4 security audit | PASS |
| Private/transient sitemap leakage | PASS — none found |
| Opening dataset JSON/CSV | PASS — 39/39 records |
| Social image dimensions | PASS — 1200×630 |

## Commands executed in this environment

```text
node src/frontend/scripts/prerender-public-routes.mjs --sync-public
node src/frontend/scripts/check-forbidden-hosts.mjs
node src/frontend/scripts/security-audit.mjs
TypeScript compiler-API syntax parse across frontend source
Static HTML metadata/canonical/H1/sitemap parity validation
```

## Not executed here
The Caffeine CLI and installed pnpm dependency tree are unavailable in this container, therefore these are intentionally marked **PENDING USERLAND**, not PASS:

```text
caffeine build
caffeine check --fix
caffeine preview --build --project-id 01a0eede-0034-73f9-b74b-97f65dbe4fde
```

If any of those fail, repair only the specific compatibility error and preserve the protected manifests/security model unless the error demonstrates that a protected setting itself is invalid.
