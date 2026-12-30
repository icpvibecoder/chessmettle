# Project Guidance

## User Preferences

- Brand: ChessMettle — tagline 'Strategic. Resilient. Precise.' — Play. Analyze. Train. Improve.
- Premium corporate visual system: midnight charcoal, graphite/steel, electric blue/cyan; precise, restrained, accessible, and original
- Stockfish is the only chess engine; prefer browser-side chess/engine computation
- Original logo and icon; never imitate Chess.com or Lichess
- Human-first SEO copy; no keyword stuffing or thin pages
- Preserve healthy existing code; extend rather than rewrite

## Accepted Requirements

[Filled after each deployed build — what the user asked for and the build delivered]

## Verified Commands

- **typecheck**: `pnpm typecheck`
- **fix**: `pnpm fix`
- **build**: `pnpm build`

## Learnings

- Captured-piece tracking must record the captured piece at move-apply time (handles en passant where the destination square is empty) rather than inferring it from a later FEN.
- Biome useSemanticElements wants native elements: role=status -> <output>, role=meter -> <meter>, role=grid/gridcell -> <table>/<td>, role=radio/radiogroup -> <input type=radio> in a <fieldset>.
- jsdom does not implement Element.scrollIntoView; auto-scroll effects must use scrollTop or guard the call.
- The frontend build script in src/frontend/package.json and caffeine.toml are protected; wire extra build checks through a Vite plugin in vite.config.js instead.
- A forbidden-host scan over dist/ must allowlist @icp-sdk/core internals (known-hosts array, isLocal() 127.0.0.1 check, secure-context hostname check).
- Test files live in src/frontend/src/__tests__/ and are owned by the tester; production workers must not edit them.
- Phase 1 baseline recorded passing `pnpm typecheck`, `pnpm check`, `pnpm build`, and 131 Vitest tests. After external edits, rerun the official local/Caffeine gates before deployment.
- Phase 2 adds `/analysis`, puzzle routes, opening/detail routes, endgame/detail routes, `/learn`, and `/tactics`; all are lazy-loaded through the central route tree.
- Phase 2 training datasets are intentionally small and curated; future scale must not become a giant frontend JSON payload.
- Opening, puzzle, endgame, and analysis progress remains local/anonymous in Phase 2; authenticated Motoko persistence is reserved for Phase 3.
- Phase 3 adds optional Internet Identity cloud progress via an upgrade-safe Motoko migration. Cloud data is one bounded, versioned snapshot of allowlisted local keys; restore is explicit and never silently overwrites a device.
- Phase 3 public scale remains controlled: 111 indexable URLs across core, openings, endgames, learning, tools, and model-game studies. Expansion must preserve human-first value rather than mass-generating thin routes.
- Phase 3 monetization is architecture-only: centralized Free/Premium entitlements and disabled-by-default content ad slots. No fake checkout is rendered without an explicitly configured supported billing integration.
- Phase 3 keeps tool/game/content routes lazy and avoids large embedded datasets. Stockfish remains one browser-side engine asset.
- Phase 4 hardens the Phase 3 account surface: caller-bound Motoko ownership, anonymous rejection, bounded cloud snapshots, strict snapshot parsing, rollback-safe device restore, deletion confirmation, public privacy/security disclosures, and a production security build gate.
- Never hardcode a draft, preview, caffeine.xyz, localhost, raw gateway, or staging origin as an Internet Identity derivation origin. Drafts and the eventual custom domain must be tested for principal continuity before Live rollout.
- ChessMettle cloud progress is account-scoped, not end-to-end encrypted. Do not describe canister-stored data as confidential storage.
- Any future custom backend method that accepts a Principal identifying the target user, adds an inter-canister await, exposes OQL entities, or adds a pre-upgrade hook requires an explicit security review before merge.
- The Caffeine admin deployment link is sensitive until the owner has claimed admin. Do not publish or share its admin-token form.
- The canonical site origin is centralized in src/frontend/src/config/site.json productionOrigin and consumed by src/frontend/src/lib/site-config.ts (SITE_ORIGIN, canonicalUrl, absoluteUrl), which feeds every canonical tag, og:url, JSON-LD @id and sitemap entry. Change the origin there, not in individual components.
- Static public/ files (robots.txt, sitemap.xml, sitemap-*.xml, the four language child sitemaps under public/sitemaps/, and index.html og/twitter image tags) carry the host literal and must be updated alongside site.json; the build regenerates them from the configured origin with --sync-public.
- Build-audit scripts that pin the canonical host must be updated with it: security-audit.mjs, phase8-audit.mjs, phase8-final-production-audit.mjs, repair-r4-brand-deployment-audit.mjs, repair-r1-chess-truth-audit.mjs, repair-c56a-regression-probes.cjs, repair-c56c-source-audit.mjs.
- The .old/ stable backend baseline is gitignored and rebuilt to 4143 bytes; audit scripts that assert its size or hash must match that committed baseline.
- verify-stockfish-assets.mjs must skip manifest entries whose files are absent (unvendored .wasm) while still hashing, size-checking and signature-checking every committed asset.
- The Caffeine actor-idl guardrail is verified through generated bindings (declarations/backend.did.*, backend.d.ts) and src/backend/system-idl/, not a mops.toml flag; mops.toml is protected and its args fields are immutable.
