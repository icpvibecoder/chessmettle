# ChessAnvil Phase 3 Handoff

## Scope delivered

Phase 3 extends the validated Phase 2 base without changing the protected Caffeine project manifests or package manager configuration.

### Private accounts and progress
- Internet Identity sign-in through the existing Caffeine infrastructure.
- Upgrade-safe Motoko migration adding a per-principal private user-state map.
- Optional display name, Free/Premium entitlement field, timestamps, and a bounded versioned cloud snapshot.
- Explicit device-to-cloud sync and explicit cloud-to-device restore; no silent overwrite.
- Cloud snapshot allowlist: saved games, repertoire, training progress/history, and daily-puzzle record.
- Anonymous/local-first play and training remain fully functional.

### Dashboard and retention
- Private `/account` route with `noindex`.
- Saved-game W/D/L summary, puzzle accuracy, opening mastery, repertoire size, daily streak, Forge level and achievements.
- Recent training ledger and deterministic recommendations.
- Centralized premium-entitlement architecture; no fake checkout or payment flow.

### Tools
- `/tools/`
- `/tools/elo-calculator`
- `/tools/rating-change-calculator`
- `/tools/performance-rating`
- `/tools/pgn-viewer`
- `/tools/pgn-editor`
- `/tools/fen-viewer`
- `/tools/fen-editor`
- `/tools/opening-finder`
- `/tools/position-analyzer`
- `/tools/chess-clock`

The position analyzer reuses the existing browser Stockfish worker. No second engine bundle is introduced.

### SEO/content scale
- 59 human-written Learn reference pages.
- Existing 13 opening pages and 9 endgame pages retained.
- 10 functional tool pages.
- 6 original instructive/model-game studies with legal PGN replay and original commentary.
- Core/puzzle hubs retained.
- 111 URLs in the controlled Phase 3 sitemap set.
- Sitemap index plus core/openings/endgames/learn/tools/games child sitemaps.
- Private/transient/account/imported-game state excluded from sitemaps.

### Monetization foundation
- Central Free/Premium entitlement definitions.
- Disabled-by-default content-page ad slots only on informational study pages.
- No ads inserted into gameplay, analysis boards, puzzle solving, or opening/endgame drills.
- No billing integration is faked; checkout remains absent until a supported provider is explicitly configured.

## Caffeine compatibility preserved

Unchanged from the validated Phase 2 base:
- `caffeine.toml`
- `mops.toml`
- `src/frontend/caffeine.toml`
- `src/frontend/package.json`
- `src/backend/caffeine.toml`
- root `package.json`
- `pnpm-lock.yaml`

`mops.toml` retains the required:

```toml
--actor-idl=src/backend/system-idl
```

Caffeine SDK packages remain package dependencies:
- `@caffeineai/core-infrastructure`
- `@caffeineai/object-storage`

No vendored/local SDK replacements were added.

## Payload discipline
- No new npm dependencies.
- No duplicate Stockfish binary.
- No giant opening/puzzle/game database.
- New public content is compact structured TypeScript and loaded behind lazy feature routes.
- Generated `src/frontend/dist/`, `node_modules`, caches and logs are not part of the handoff ZIP.

## Reserved for later phases
- Generative AI / chatbot.
- Realtime PvP, bullet/blitz matchmaking, tournaments and spectator rooms.
- Public user profiles or indexable user games.
- Full 2,000–2,500-page mature SEO expansion.
- Live billing/Stripe connection until explicitly configured and validated.
