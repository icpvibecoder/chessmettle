# ChessMettle C5.6A — Regression Recovery & Official Green Build

Date: 2026-10-06
Baseline: C5.4/C5.5 cumulative package (`c87f8de...7e7bf4`).
Independent acceptance source: `ChessMettle-C5.4-C5.5-Residual-Audit-2026-10-06.md`.

## Implemented

- R01: repaired `CalculationTrainerV2.captureSnapshot()` temporal-dead-zone/self-reference. The immutable snapshot now captures the actual React response fields and locks them at first interaction/reveal.
- R02: separated objective-provider tier fallback from heuristic/unavailable fallback. Exact cp/mate Stockfish Lite results remain comparable objective evidence while `source=fallback`, `source=unknown`, unavailable and bounded scores remain unqualified.
- R03: restored the genuine predecessor `.old/src/backend/dist/backend.most` from the retained R5 lineage. Size 1,899 bytes; SHA-256 `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`.
- Removed duplicate `alternativeSolutions` JSX attributes in EndgameDetailPage and PuzzlesPage.
- Added `repair-c56a-regression-probes.cjs` and chained it into the normal C5 source gate.
- Preserved the existing Meta-Coach planning heuristic contract. The residual audit identified the two failing tests as stale expectations against deliberately substantial evidence; AGENTS.md assigns test files to the designated tester, so this production repair does not rewrite those tests merely to manufacture a green run.

## Validation in this runtime

- C5.6A regression probes: 7/7 PASS.
- C5 source: 53/53 PASS.
- C5.4/C5.5 source: 33/33 PASS.
- C5.4/C5.5 runtime: 16/16 PASS.
- C5 adversarial: 23/23 PASS.
- R1: 32/32 PASS.
- R2: 48/48 PASS.
- R3: 42/42 PASS.
- R4: 54/54 PASS.
- R5 content: 276/276 PASS.
- R5 launch: 21/21 PASS.
- Executable TS/TSX syntax sweep: 404 files / 0 syntax failures.

## Official-gate status

NOT CERTIFIED in this runtime. `node_modules` is intentionally absent from the source archive and Corepack cannot resolve `registry.npmjs.org` (`EAI_AGAIN`), so the exact dependency-backed `pnpm typecheck`, `pnpm test`, `pnpm check`, and `pnpm build` commands cannot be rerun here.

The independent residual audit ran those commands against the predecessor C5.4/C5.5 package. C5.6A repairs the reported production type/runtime defects and missing baseline, but the two Meta-Coach test expectations require the designated test owner to reconcile them with the intentionally retained planning-heuristic contract, and the Biome gate still requires a connected formatting pass. Therefore this package remains fail-closed and is not labelled official-green or production-qualified.
