# ChessMettle Repair C1 — Evidence Integrity and Training Trust Handoff

Built: 2026-10-06
Baseline: `chessmettle-repair-r5-product-trust-launch-qualification-source-ready.zip`

## Status

C1 source implementation is complete and packaged cumulatively on the R5 baseline. It repairs the trust/measurement defects selected for C1 without replacing the existing engine, corpus, multilingual, SEO, security, entitlement, or Caffeine/ICP architecture.

A dependency-backed browser/Vite qualification is still required in a connected environment because this build environment has no usable pnpm/dependency installation and DNS access to the npm registry is unavailable. The included UserLAnd validator performs those remaining gates.

## C1 repairs

### 1. Trainer legality, reset identity, reveal contamination, immutable attempts

- Added full-line validation before a trainer task can create evidence.
- Empty solutions and illegal UCI solution steps are unavailable instead of scoreable.
- Trainer identity includes task id/version, FEN, and solution; same-FEN/new-solution tasks reset correctly.
- Reveal is persisted immediately as assistance evidence.
- Corrected or revealed completions can finish the UI task but do not call the legacy success/mastery callback as independent success.
- Added an immutable event ledger with task identity, timestamps, reveal/assistance status, first-attempt status, retry count, actual player moves, and outcome.
- Abandoned started tasks are recorded instead of silently disappearing.

### 2. Null-engine review handling

- Automated review now fails closed when the initial or any subsequent objective engine evaluation is unavailable.
- No missing evaluation is converted to zero centipawns, a “best” move, a perfect review score, or a learning update.
- Existing import UI error handling receives an explicit unavailable-analysis error instead of fabricated review evidence.

### 3. Independent benchmark isolation and exposure tracking

- Benchmark presentation and reveal are persisted in a separate exposure ledger.
- Only the first blind attempt on a distinct held-out benchmark can contribute independent-transfer evidence.
- Repeats, retries, assisted attempts, and post-reveal attempts never increase the distinct independent count.
- Trust requires three distinct qualifying held-out items; a single repeated benchmark can no longer become trustworthy.
- Confidence is locked before the first move/reveal.
- Predicted Meta-Coach effects no longer become measured transfer observations.
- Three benchmark FENs that exposed the non-moving king to check were corrected and revalidated.

### 4. Unknown means unknown

- Untested endgame concepts now return `mastery: null` instead of a fabricated midpoint.
- Generic endgame game scores/mistakes are no longer projected onto every named endgame concept.
- Empty calculation history reports zero evidence and `insufficient evidence`, not midpoint cognition scores or a diagnosed weakness.
- Untested repertoire recall/understanding/handling/risk/study-efficiency remain null.
- No conversion or defensive opportunity produces null scores rather than 100/50-style defaults.
- Capability, evidence-graph, red-team, sparring, and closed-loop surfaces skip unknown values instead of silently turning them into evidence.

### 5. Retention scheduling

- Retention due dates are read from the persisted schedule and do not move forward simply because the page is viewed on a later day.
- Legacy records missing a valid `nextReviewAt` derive a deterministic fallback from their persisted last attempt/last seen/created timestamp plus interval.
- UI wording no longer calls a review streak level “transfer”.

## Regression coverage

Added `src/frontend/src/__tests__/repair-c1-evidence-integrity.test.ts` covering:

- empty and illegal trainer solution rejection;
- null-engine fail-closed review;
- predictions not becoming transfer observations;
- repeated benchmark contamination;
- benchmark start legality;
- unknown endgame/calculation/repertoire/conversion/defense values;
- retention due-date stability.

Existing Phase 19–22 and Phase 37–39 assertions were updated only where their former expectations encoded the defects C1 intentionally removes.

## Validation performed in this environment

- Repair C1 source gate: **22/22 PASS**.
- C1 executable pure-module probes: **15/15 PASS**.
- Pure C1 TypeScript dependency graph: **0 semantic type errors** using TypeScript 5.8.3 with external type packages excluded.
- All frontend TS/TSX sources: **399 files transpiled, 0 syntax errors**.
- Inherited gates after C1 changes:
  - Repair R3: **42/42 PASS**
  - Repair R4: **54/54 PASS**
  - Repair R5 content: **272/272 PASS**
  - Repair R5 launch: **21/21 PASS**
  - Phase 8 source: **8/8 PASS**
  - Engine activation Phase 4: **15/15 PASS**
  - Reference/corpus Phase 5: **20/20 PASS**
  - Search/mobile Phase 7: **143/143 PASS**
  - ads-config: PASS
  - Stockfish vendor asset verification: PASS

## Connected-environment gate still required

The attempted pnpm typecheck could not start because Corepack tried to reach `registry.npmjs.org` and DNS failed with `EAI_AGAIN`. This is an environment/dependency-availability block, not a passing full-build result.

Run `./CHESSMETTLE_REPAIR_C1_VALIDATE_USERLAND.sh` in UserLAnd/Linux with pnpm and dependency/network access. Do not call C1 production-certified until that script, including full typecheck, Vitest, Biome, Vite/build gates and `caffeine check` where available, passes.
