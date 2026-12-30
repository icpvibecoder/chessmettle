# ChessAnvil Phase 6B Handoff

## Scope
Phase 6B strengthens chess interaction on top of the deployment-aware Draft 4 / Phase 6A base. No Caffeine manifest, backend stable-state file, Motoko source, migration, dependency manifest, or `.old` deployment baseline is changed.

## Implemented
- Board selections now use the current FEN castling and en-passant fields instead of hard-coded `-` values.
- Legal-move counts now reflect castling and en-passant rights in the live position.
- Undo reconstruction starts from the actual imported FEN when a game began from a custom position.
- Shared opening recognition is used by live play and analysis instead of duplicated matching logic.
- Live games identify the best matching opening family/line and link directly to the canonical opening guide.
- A played game can be handed to `/analysis` through session-scoped PGN transfer; it is not placed in a crawlable query string or persistent cloud state.
- Regression coverage added for castling targets, en-passant targets, and longest-prefix opening recognition.

## Guardrails
- Phase 6A Stockfish/UCI worker and vendored JS/WASM stay unchanged.
- No runtime CDN code or new npm dependency.
- No backend/state/migration edits.
- No new public/indexable route.
