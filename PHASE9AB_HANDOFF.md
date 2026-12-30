# ChessAnvil Phase 9A + 9B handoff

Phase 9A and 9B are implemented as an in-place extension of the validated Phase 8 base.

## 9A — Raw engine power

- Truthful Stockfish 19 Lite bundled-NNUE model registry. No unshipped NNUE is claimed.
- Deterministic position profiler and adaptive search budget.
- Wider/deeper search only when board complexity warrants it.
- MultiPV now accepts bounded hash allocation and higher verification ceilings.
- Two-pass analysis: fast candidate discovery followed by independent deeper verification.
- Bounded session-local LRU cache keyed by FEN, model, depth/time/MultiPV/hash settings.
- Existing deterministic legal fallback remains intact if Stockfish cannot run.

## 9B — Analysis intelligence

- Evaluation stability score across independent search passes.
- Engine disagreement detection (top-move change or material score shift).
- Per-candidate confidence using depth, PV evidence and separation.
- Merged principal-variation tree.
- Conservative board-provable tactical signals (check, capture, promotion, fork pressure, king pressure, hanging-piece pressure).
- New Engine Lab inside the existing /analysis workspace. No new thin/indexable route.

## Guardrails retained

- Caffeine/ICP project structure untouched.
- Existing Phase 8 protected hashes remain valid.
- Backend state, migrations and .old stable baseline untouched.
- Vendored same-origin Stockfish executable pair unchanged.
- No remote executable code or new network dependency.
- No private analysis history added to cloud sync.
- 197 public-route / 8 child-sitemap invariants remain owned by the existing release audits.
- UserLAnd validation continues with single Vitest worker to avoid Android worker contention.

Run `./PHASE9AB_VALIDATE_USERLAND.sh` in UserLAnd before CaffeineAI deployment.
