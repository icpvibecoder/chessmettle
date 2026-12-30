# ChessMettle Repair C3 — Engine Semantics Handoff

## Baseline

Built cumulatively on the completed C2 package:

- `chessmettle-repair-c2-chess-input-curriculum-integrity-source-ready.zip`
- C2 SHA-256: `df1efa02a1ac2ba5fba30d08547443ee5edb486b2ef087ffdc4f17370984d9d3`
- C1 evidence-integrity and C2 chess-input/curriculum protections are preserved.

C3 does not add a second engine stack. It repairs the semantics, provenance, scheduling and cache contracts around the existing Stockfish/Phase45 engine paths.

## What C3 repairs

### 1. One canonical engine-result contract

Added `src/frontend/src/lib/chess/engine-semantics.ts` with explicit discriminated result semantics:

- exact/bounded centipawn scores;
- exact/bounded mate scores;
- WDL values;
- terminal rule outcomes;
- unavailable analysis;
- engine/rules/fallback provenance.

Legacy numeric fields remain only where required for compatibility. They no longer create an objective zero score when the canonical score is absent.

### 2. Objective analysis fails closed

The deterministic emergency move heuristic remains available for play continuity, but it is explicitly marked as unavailable for objective analysis. Review, loss, capability and comparison paths do not consume it as if Stockfish had evaluated the position.

`StockfishAdapter.evaluateObjective()` now returns no objective evaluation when:

- the worker/search falls back to a heuristic;
- canonical cp/mate output is absent; or
- the UCI score is only a lower/upper bound rather than an exact score.

Bounded scores can still be displayed as bounded engine information.

### 3. Terminal positions are first-class

Checkmate, stalemate and rule-derived terminal draws are resolved before UCI search where the application already has sufficient legal-state evidence. Terminal results carry explicit rules provenance and do not become fake `0.00` evaluations.

Phase45 can also identify automatic fivefold repetition when complete repetition history is supplied.

Deep Analysis reports the terminal condition instead of launching an unnecessary fallback search.

### 4. History-safe engine caching

Phase45 cache reuse is disabled when prehistory is incomplete. Complete-history cache identities continue to include:

- normalized current FEN;
- origin/base position;
- move history;
- repetition keys/history coverage.

A FEN alone therefore cannot incorrectly share a repetition-sensitive evaluation across unknown histories.

### 5. Coherent MultiPV snapshots

Both the Phase45 and legacy MultiPV pipelines now retain per-depth snapshots and only expose a complete rank set from one coherent depth. Lines from different depths are not merged into one apparently simultaneous ranking.

### 6. Shared engine search scheduler

Added `src/frontend/src/lib/chess/engine-search-scheduler.ts` and routed major Stockfish consumers through it. Engine work is serialized through one FIFO permit boundary instead of unrelated components silently running competing searches at the same time.

Covered paths include:

- normal Stockfish best-move/evaluation search;
- Phase45 searches;
- MultiPV analysis;
- practical candidate verification.

### 7. Bound-aware downstream comparisons

Objective comparison consumers now require comparable exact engine evidence. UCI `lowerbound` and `upperbound` semantics are preserved rather than silently treated as exact cp values.

Updated consumers include analysis intelligence, practical intelligence, chess understanding, engine strength and engine power.

### 8. C3 is part of the build gate

The frontend build chain now runs:

- `repair-c3-engine-semantics-audit.mjs`
- `repair-c3-runtime-probes.cjs`

before the existing downstream source/build gates.

## Validation completed in this environment

### C3-specific

- C3 source-contract audit: **30/30 PASS**.
- C3 executable semantic probes: **29/29 PASS**.
- C3 pure dependency graph TypeScript semantic check: **PASS**.
- Executable TS/TSX syntax sweep: **404 files, 0 failures**.

The runtime probes cover, among other things:

- cp/mate/bound/WDL parsing;
- unavailable does not become 0cp;
- exact-score-only objective consumption;
- heuristic play fallback remains usable but is not objective evidence;
- explicit terminal checkmate/dead/75-move outcomes without spawning Stockfish;
- complete-history cache reuse;
- incomplete-history cache bypass;
- coherent MultiPV depth snapshots;
- shared scheduler serialization;
- C1 fail-closed review behavior remaining intact.

### Inherited gates rerun after C3

- C2 source: **22/22 PASS**.
- C2 runtime: **22/22 PASS**.
- C1 source: **22/22 PASS**.
- Repair R1 source: **32/32 PASS**.
- Repair R1 behavioral: **19/19 PASS**.
- Repair R2 source: **48/48 PASS**.
- Repair R3 source: **42/42 PASS**.
- Repair R4 source: **54/54 PASS**.
- Repair R5 content trust: **276/276 PASS**.
- Repair R5 launch source: **21/21 PASS**.
- Phase 8 source: **8/8 PASS**.
- Phase 4 engine activation: **15/15 PASS**.
- Phase 5 corpus/reference: **20/20 PASS**.
- Phase 7 search/mobile: **143/143 PASS**.
- Ads configuration audit: **PASS**.
- Stockfish asset verification: **PASS**.

## Dependency-backed qualification

A fresh dependency-backed `pnpm typecheck`, Vitest suite, Biome check and Vite production build could not be executed in this runtime because Corepack cannot currently resolve `registry.npmjs.org` (`getaddrinfo EAI_AGAIN`). This is recorded as an environment limitation, not a passing gate.

`CHESSMETTLE_REPAIR_C3_VALIDATE_USERLAND.sh` is included to run the connected/frozen dependency gates on UserLAnd or another network-capable Linux environment.

C3 therefore has **implementation + source/runtime validation complete**, but it is not being mislabeled as final production certification. Full release/browser/provider qualification remains C5 work.

## C3 status

**C3 — Engine Semantics: IMPLEMENTATION COMPLETE / SOURCE-RUNTIME VALIDATED.**

Next repair tranche: **C4 — Learning Science & Coaching Qualification**.
