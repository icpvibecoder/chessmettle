# ChessAnvil Phase 7E–7I combined handoff

Base: `chessanvil-phase7abcd-7a-engine-native-source-ready.zip` (Phase 7A–7D cumulative build with the upgraded engine-native 7A coaching layer).

This is a **cumulative Phase 7A–7I source-ready build**. No Phase 7A–7D behavior was intentionally removed.

## 7E — Position Intelligence
- Adds deterministic board analysis for the active `/analysis` position.
- Reports material, center control, bishop pair, open/semi-open files, pawn structure, passed/isolated/doubled pawns, king safety and forcing moves.
- Detects attacked undefended / under-defended pieces using board geometry.
- Generates board-derived plans only from detected features; no LLM and no remote call.
- Follows the exact board position while stepping through a reviewed game.

## 7F — MultiPV
- Adds a dedicated same-origin Stockfish 19 MultiPV worker path.
- Supports 1, 3 or 5 candidate lines.
- Uses full-strength local Stockfish for candidate comparison and validates root moves against ChessAnvil's legal-move generator.
- Parses ranked UCI `multipv` info lines and keeps the score explicitly in side-to-move perspective.
- If the worker fails, ChessAnvil shows legal fallback candidates **without an engine score** instead of pretending they came from Stockfish.
- No CDN/external executable engine dependency.

## 7G — Endgame Lab
- Adds explicit Syzygy tablebase probing for positions with 7 or fewer pieces.
- Uses HTTPS `tablebase.lichess.ovh` only after the user presses the probe button.
- Sends only the current FEN, never a game/account payload.
- Validates returned WDL/DTZ/DTM/move structures before display.
- Correctly inverts per-move tablebase category from the resulting side-to-move perspective back to the player who made the move.
- Clearly labels cursed-win / blessed-loss 50-move-rule cases.
- Fails closed to “tablebase unavailable”; it never invents an exact endgame result.

## 7H — Opening Explorer
- Adds optional masters opening-explorer statistics to the active analysis position.
- Uses HTTPS `explorer.lichess.ovh/masters` only on explicit user action.
- Sends only the current FEN.
- Shows returned sample size, White/draw/Black rates, candidate move counts and average rating when supplied.
- Percentages are computed only from returned counts; no fabricated frequencies.
- No scraping and no copied competitor database bundled into ChessAnvil.

## 7I — Explain This Position
- Adds deterministic position explanation built from 7E board evidence plus 7F Stockfish candidate lines.
- Starts as `board-derived` when no scored engine candidates exist.
- Upgrades to `engine-backed` only when a real scored Stockfish line exists.
- Explains tactical reality, structure/space, king safety and candidate moves.
- Includes coach cues but does not claim a tactical motif or evaluation that was not supported by board/engine evidence.
- No OpenAI/Anthropic/free-form LLM dependency.

## UX integration
All 7E–7I features live inside the existing `/analysis` workspace in five tabs:
1. Position
2. MultiPV
3. Endgame Lab
4. Explorer
5. Explain

This intentionally avoids a new set of thin/indexable feature routes.

## Privacy model
- Local by default: 7E, 7F and 7I are device-local.
- Remote data is opt-in: 7G and 7H make no request until the user presses the relevant button.
- The UI discloses that those optional lookups send only the current FEN to Lichess services.
- No remote executable chess code is introduced.

## Guardrails retained
- Caffeine project identity unchanged.
- `caffeine.toml`, `mops.toml`, workspace/package manifests and lockfile unchanged.
- Frontend/backend Caffeine manifests unchanged.
- Motoko backend/types unchanged.
- Original two-file backend migration history unchanged.
- Real `.old/src/backend/dist/backend.most` cloud stable-memory baseline unchanged.
- Stockfish 19 lite-single JS/WASM unchanged; legacy `stockfish.js` remains forbidden.
- No new npm dependency.
- Public SEO surface remains exactly 197 URLs across 8 child sitemaps.
- No new Phase 7E–7I indexable routes.
- Existing 404/canonical/forbidden-host/source-map/performance/security/stable-state gates remain active.

## Validation
The build is intentionally marked **source-ready** in ChatGPT's build environment. Run:

```bash
chmod +x PHASE7_VALIDATE_USERLAND.sh
./PHASE7_VALIDATE_USERLAND.sh
```

The updated validation pipeline runs 35 gates including Phase 7A–7D audits, Phase 7E–7I audits, TypeScript, Biome, all regression tests, two production builds, security/release audits, `caffeine check --fix`, protected-file hash checks and a final `caffeine build`.

Only after all gates pass does it create:

`~/chessanvil-phase7a-i-validated.zip`
