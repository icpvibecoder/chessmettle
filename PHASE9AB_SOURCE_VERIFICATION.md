# ChessAnvil Phase 9A + 9B source verification

Built from `chessanvil-phase8-validated.zip`.

## Source checks completed in the build container

- Phase 9A/9B source audit: PASS.
- Phase 8 protected Caffeine/ICP hashes: PASS unchanged.
- Public sitemap invariant: PASS — 8 child sitemaps, 197 URLs, 197 unique.
- New Phase 9 pure TypeScript engine modules: PASS strict `tsc` check.
- New/modified TypeScript/TSX source: PASS syntax transpilation.
- No new remote executable URL, WebSocket or XMLHttpRequest in Phase 9 engine/orchestrator/UI source.

## Full UserLAnd gate

The build container does not contain the project's installed pnpm dependency tree or Caffeine CLI, so the complete production build/test/Caffeine validation is intentionally delegated to `PHASE9AB_VALIDATE_USERLAND.sh`.

That validator preserves the proven mobile-safe test mode (`--maxWorkers=1 --minWorkers=1`) and runs 43 gates including Phase 7/8 regressions, Phase 9 audit, Biome, typecheck, full tests, production build, security/release audits, `caffeine check --fix`, `caffeine build`, protected-hash checks and final ZIP packaging.
