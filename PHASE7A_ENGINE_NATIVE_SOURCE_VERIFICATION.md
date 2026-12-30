# Phase 7A engine-native coaching — source verification

Base: current cumulative Phase 7A–7D source-ready tree, itself based on Phase 6E and the real Caffeine Draft #4 deployment baseline.

## Source gates completed

- Phase 7 learning-loop source audit: PASS.
- Phase 6E final release source audit: PASS.
- Stockfish 19 lite-single asset integrity: PASS.
- Deployment baseline audit: PASS.
- All 13 protected Caffeine/backend/stable-state hashes: PASS.
- Modified TypeScript/TSX files parse successfully with TypeScript's parser/transpiler.
- Phase 7 learning audit now requires the expanded 7A motif vocabulary, evidence contract, coach cue, confidence field and explicit abstention wording.
- No `fetch`, XMLHttpRequest, WebSocket, OpenAI or Anthropic dependency is permitted in the Game Review implementation.

## Engine-native 7A capabilities

Confirmed board/engine detectors now cover:

1. missed forced mate;
2. forced mate allowed;
3. back-rank danger after the engine's best reply;
4. forks created by the engine's best reply;
5. absolute pins to the king;
6. attacked pieces with no legal escape;
7. attacked and undefended loose/hanging pieces;
8. newly overloaded sole defenders;
9. missed captures of valuable material;
10. premature queen development while minor pieces remain on home squares;
11. opening and endgame fallbacks only when a narrower motif is not proven;
12. calculation fallback with an explicit abstention statement.

Every insight carries `evidence[]`, `confidence`, and `coachCue` in addition to Stockfish's best move/PV.

## Integration checks

- Phase 7B mistake-library pattern allowlist expanded to preserve new 7A motifs.
- Phase 7C adaptive-training test fixture updated for the richer review insight contract.
- Phase 7D repertoire behavior is unchanged.
- Public SEO surface remains 197 URLs across eight child sitemaps.
- Private learning routes remain outside sitemaps.
- Backend schema, migrations, `.old` baseline, package manifests and lockfiles are unchanged.

## Deferred to UserLAnd

Full TypeScript resolution, Biome, Vitest/jsdom, production Vite/prerender, emitted-bundle security scan, `caffeine check --fix`, repeated build/test gates and final `caffeine build` still require the real UserLAnd dependency/Caffeine environment. Run `./PHASE7_VALIDATE_USERLAND.sh` before upload.
