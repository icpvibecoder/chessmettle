# ChessMettle C5.6B — Evidence & Assessment Completion

Date: 2026-10-06
Base: `chessmettle-repair-c5-6a-regression-recovery-source-ready.zip`
Residual audit basis: `ChessMettle-C5.4-C5.5-Residual-Audit-2026-10-06.md`

## Scope

C5.6B closes the residual audit's R05–R09 evidence/assessment defects while preserving the C5.6A regression fixes, C5.4/C5.5 engine/SEO repairs, C1–C4 evidence semantics, CaffeineAI/ICP structure, legacy storage namespaces, configured origin, and the real `.old` backend predecessor baseline.

## R05 — durable exposure qualification

- Added `chessmettle.training-exposure-index.v1`, a compact per-position qualification store independent of the 500-event detailed ledger.
- The qualification index is not retention-trimmed. Once a position is revealed/assisted/attempted, ordinary event retention cannot make it novel again.
- Position exposure is keyed by normalized board state rather than task version or solution identity, so aliases, task-version changes, and equivalent-solution edits do not restore blind status.
- Portable coaching export includes the durable index.
- Restore migrates legacy local evidence before merging incoming data, conservatively merges the index, then reconciles merged detailed evidence back into the index.
- Calculation traces now use the persisted attempt event's `blindEligible` result instead of a component-local reveal flag.
- Attempt evidence is emitted before downstream failure-measurement callbacks.

## R06 — outcome-aware assessment

- Added a bounded legal-rules forced-mate proof for `force-mate` tasks.
- A candidate is accepted only when it forces mate against every legal defence within the task horizon.
- The audited equivalent rook moves Rc1, Rd1 and Re1 are now accepted alongside Ra1/Rb1 in the mate-in-two seed.
- Unsupported generic `any-winning-move` and `hold-draw` intents fail closed unless an objective outcome verifier is added; they are no longer silently graded as memorized-line recall.
- The existing Nxe5 seed is labelled practice-only rather than claiming generic winning-move semantics.

## R07 — one real-game evidence boundary

- Added shared `requireReplayEvidenceEligible()` for real-game learning persistence.
- Automated review, review-ledger persistence, manual player-model save and manual mistake-library save all honor the shared boundary.
- Composed positions remain usable for board analysis/exploration.
- Reachability now includes bishop square-color promotion accounting. Two same-color bishops with all eight original pawns is correctly rejected as real-game evidence.

## R08 — PGN termination integrity

- Result tags are restricted to `1-0`, `0-1`, `1/2-1/2`, `*`.
- More than one main-line termination marker is rejected.
- Main-line movetext after termination is rejected.
- A PGN carrying a Result tag must have exactly one matching movetext termination token.
- Existing nested-RAV, comments, NAG, escaped-tag and SetUp/FEN protections remain intact.

## R09 — causal mate coaching

- Mate attribution now checks whether the moving side was already under a forced mate before the move.
- Already-lost -> still-lost after a best/only move is not labelled as newly allowing mate.
- Typed mate scores are preferred over nullable legacy compatibility fields when available.

## R10 — mastery honesty

Endgame mastery remains explicitly unmeasured (`null` / `unknown`) until distinct blind positions, varied defence, delayed retention and transfer evidence exist. C5.6B does not reintroduce fabricated mastery numbers.

## Validation

- C5.6B source audit: 22/22 PASS
- C5.6B executable residual probes: 12/12 PASS
- C5 base source: 53/53 PASS
- C5.4/C5.5 source: 33/33 PASS
- C5.4/C5.5 runtime: 16/16 PASS
- C5.6A regression probes: 7/7 PASS
- C5 adversarial probes: 23/23 PASS
- R1 source 32/32; R1 behavior 19/19
- R2 48/48
- R3/R4/R5 inherited gates: PASS
- Phase 8 source 8/8
- Engine activation 15/15
- Corpus/reference 20 PASS / 0 BLOCK
- Search/mobile 143/143
- Ads config PASS
- Stockfish assets PASS
- TS/TSX parser sweep: 404 files / 0 syntax errors

## Release status

BLOCK. The official dependency-backed `pnpm typecheck`, `pnpm test`, `pnpm check`, and `pnpm build` chain has not been demonstrated on this exact C5.6B revision in the current runtime because Corepack cannot resolve `registry.npmjs.org` (`EAI_AGAIN`). The residual audit's test-owner Meta-Coach contract and Biome cleanup remain part of the official-gate work. Production/live C5.6C evidence is also still outstanding.
