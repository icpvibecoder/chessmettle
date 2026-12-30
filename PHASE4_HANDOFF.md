# ChessAnvil Phase 4 Handoff

Phase 4 is intended to be combined with Phase 3 and uploaded once as Caffeine Draft 3.

## Security changes
- caller-only Motoko cloud ownership retained and guarded by an automated build check;
- anonymous callers rejected for every custom cloud method;
- cloud snapshot ceiling tightened to 200,000 characters;
- strict version/key/value validation before sync/restore;
- rollback-safe local restore;
- cloud deletion confirmation;
- chart `dangerouslySetInnerHTML` removed;
- source/build security scanner integrated into the existing Vite build;
- privacy and security public pages added;
- II app metadata added without hardcoding a temporary derivation origin;
- account wording corrected: cloud data is account-scoped but not end-to-end encrypted.

## SEO/public changes
- `/privacy` and `/security` are indexable public pages.
- Controlled sitemap inventory increases from 111 to 113 unique URLs.
- `/account` remains noindex and absent from all sitemaps.

## Caffeine guardrails
The protected Caffeine manifests, package manager files and dependency versions are intentionally unchanged. `mops.toml` retains `--actor-idl=src/backend/system-idl`. No npm dependency was added or upgraded. No Stockfish asset was duplicated. No deployment host or Caffeine preview URL was hardcoded into production SEO or Internet Identity configuration.

## UserLAnd gate
Run, in this order:

```bash
caffeine build
caffeine check --fix
caffeine preview --build --project-id 01a0eede-0034-73f9-b74b-97f65dbe4fde
```

The Vite build now runs both the forbidden-host gate and the Phase 4 security gate against the real emitted frontend bundle.

Do not broad-refactor if Caffeine reports a compatibility error. Fix the smallest reported issue and rerun all three commands.
