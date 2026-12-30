# ChessAnvil Phase 13–16 handoff

Phases 13–16 are implemented in one source pass and deliberately split into two product phases.

## Phase A — 13 + 14: Personal Chess Graph + Structural Position Engine

### Phase 13 — Personal Chess Graph
- Links private mistake evidence across recurring patterns, openings, game phases and structural position fingerprints.
- Uses the existing local mistake library and review ledger only; no new backend schema or remote persistence.
- Surfaces strongest recurring links and evidence counts in the existing `/training` workspace.

### Phase 14 — Structural Position Engine
- Deterministic board-derived structure classification: IQP, hanging pawns, Carlsbad-like, symmetrical, open/closed center and mixed structures.
- Extracts open/semi-open files, pawn islands, isolated/doubled/passed pawns, pawn levers, king shelter, weak squares, knight outposts and rook-file pressure.
- Adds structural transformation signals to the active personal training position.

## Phase B — 15 + 16: Why Not? Move Lab + Conversion/Defense Lab

### Phase 15 — Why Not? Move Lab
- Adds a legal-move selector inside the existing `/analysis` deep tools.
- Compares a player-selected legal move against the existing two-pass verified local Stockfish path.
- Evaluates the resulting position from the original mover's perspective, estimates centipawn loss, shows the first reply line and reports deterministic structural consequences.
- No new engine provider or remote service is introduced.

### Phase 16 — Conversion & Defense Lab
- Reuses already-computed local game-review evaluations to identify high-confidence conversion slips and defensive resources.
- Distinguishes conversion categories such as simplification, counterplay, endgame technique, king activity and calculation.
- Detects defensive resources found, useful counterplay and defensive chances reduced.
- Provides bounded conversion/defense scores as review signals, not ratings or claims about player psychology.

## Product surface
- Phase 13–14 is integrated into the existing private `/training` workspace.
- Phase 15–16 is integrated into the existing `/analysis` workspace and deep-analysis tabs.
- No new public/indexable route is added.

## Guardrails retained
- No AI/LLM SDK or inference service.
- No new fetch, XMLHttpRequest or WebSocket path in Phase 13–16 code.
- Local same-origin Stockfish remains the engine authority.
- Caffeine/ICP protected files, backend state, migrations and `.old` stable baseline are untouched.
- Existing 197 public URL / 8 child sitemap invariants are unchanged.
- New graph/structure/lab derived state is not added to cloud snapshots.
- UserLAnd Vitest remains forced to `--maxWorkers=1 --minWorkers=1`.

Run `./PHASE13_16_VALIDATE_USERLAND.sh` in UserLAnd before CaffeineAI deployment.
