# ChessAnvil Phase 7A–7D handoff

Base: cumulative Phase 6E source-ready release candidate, preserving the real Caffeine Draft #4 deployment baseline.

## 7A — Game Review 2.0 (engine-native coaching update)
- Stockfish 19 remains the move-quality authority; no free-form AI or remote chess-analysis API.
- Transparent ChessAnvil review score based on average centipawn loss (explicitly not a competitor accuracy metric).
- Opening/middlegame/endgame summaries, move-quality counts, critical position detection and retry drills.
- Deterministic motif detectors now cover missed/allowed mate, back-rank danger, engine-best-response forks, absolute pins, trapped pieces, hanging/loose pieces, newly overloaded defenders, missed valuable captures, premature queen moves, opening decisions and endgame technique.
- Every explanation includes concrete `evidence[]`, a confidence label (`confirmed` or `engine-supported`) and a deterministic coach cue.
- Anti-hallucination contract: when no narrow motif is proven, ChessAnvil explicitly says so and falls back to the engine swing/PV instead of inventing a tactical story.
- Analysis UI exposes a “Why ChessAnvil believes this” evidence panel before the Stockfish proof line.
- Opening recognition and side-aware repertoire deviation feedback remain integrated into analysis.

## 7B — Personal Mistake Library
- Device-local, bounded library of up to 120 unique positions.
- Stable FEN/move fingerprint deduplication and recurrence counts.
- Stores only reviewed inaccuracies/mistakes/blunders with a legal Stockfish best move.
- Defensive import normalization, bounded text/counters and validated pattern taxonomy.
- Position-level mistake data is deliberately excluded from cloud snapshots.

## 7C — Adaptive Training
- Due queue prioritizes severity, recurrence and evaluation loss.
- Spaced repetition schedule with reset-on-failure behavior.
- Daily target remains deliberately bounded (3–8 positions).
- Training dashboard combines due personal positions, recurring mistake pattern and weakest existing puzzle theme.
- Uses the existing PositionTrainer/legal-move stack rather than a second chess rules implementation.

## 7D — Opening Repertoire
- Side-aware White/Black repertoire entries, bounded to 80 lines.
- Backward-compatible migration from legacy v1 opening favorites.
- Main-line and variation saving from published opening guides.
- Live play and post-game analysis distinguish a player's own deviation from an opponent deviation.
- Personal repertoire route is noindex and excluded from every sitemap.
- Repertoire v2 is allowlisted in the existing bounded cloud progress snapshot; legacy v1 stays mirrored for older drafts.

## Guardrails retained
- Caffeine project identity unchanged.
- `caffeine.toml`, `mops.toml`, workspace manifests, frontend/backend Caffeine manifests and package lockfiles unchanged.
- Backend Motoko, types, original two-file migration history and real `.old/src/backend/dist/backend.most` baseline unchanged.
- No new dependency and no CDN executable dependency.
- Stockfish 19 lite-single JS/WASM retained; legacy `stockfish.js` remains forbidden.
- Public SEO surface remains exactly 197 unique URLs across 8 child sitemaps.
- `/training`, `/training/mistakes`, `/openings/repertoire` and `/account` stay private/noindex and outside sitemaps.
- Existing 404, canonical, forbidden-host, source-map, performance, security and stable-state gates remain active.

## Validation
This artifact is **source-ready**, not falsely labeled fully validated in the ChatGPT execution environment. Run `PHASE7_VALIDATE_USERLAND.sh` from the project root in UserLAnd. It performs 29 gates, including dependency install if needed, TypeScript, Biome, the complete regression suite, two production builds, Phase 7 audits, Phase 6E release audits, security audits, `caffeine check --fix`, protected-file rechecks and a final `caffeine build`. Only then does it create `~/chessanvil-phase7abcd-validated.zip`.
