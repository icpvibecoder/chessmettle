# ChessAnvil Phase 45 — Major Engine Strength Release — PASS / REVIEW / BLOCK

Revision: `major-engine-strength-release-2026-10-02`

This is the same Phase 45. It applies the attached Major Engine Strength Release prompt and revised Training Sources specification to the latest training-runtime-optimized handoff. Previous Phase 45 model/data/training/runtime requirements remain controlling.

## PASS — implemented and source-verified

- **Objective call-path wiring:** `useStockfish().evaluate()` now routes objective evaluation through the Phase 45 tiered engine session with **Deep as the default**, while full-strength Lite remains an explicitly identified fallback. Intentional lower-strength sparring remains separate.
- **Game/review history:** analysis, imported automated game review and play requests carry the legal start/base FEN and chronological UCI moves when available. Standard-start games can retain complete history; arbitrary FEN imports remain explicitly history-incomplete rather than inventing repetition history.
- **Analysis provenance:** the existing Analysis UI now carries Phase 45 rule/history context into Deep/Maximum and can surface actual engine/net/tier/fallback provenance.
- **Maximum review app wiring:** the existing `runPhase45MaximumReview` orchestration is callable from the Phase 45 analysis flow instead of remaining an unused library function.
- **One real end-to-end deadline:** Maximum review uses a monotonic hard abort deadline covering baseline search, optional native/Lc0/human calls, restricted candidate verification and the final unrestricted Stockfish pass. A final-search reserve is maintained; auxiliary work is skipped when it cannot fit.
- **Objective authority preserved:** unrestricted Stockfish remains the final objective authority. Native/Lc0 candidates can trigger deeper verification but are not averaged/voted with Stockfish; human likelihood never prunes objectively sound moves.
- **Optional native Stockfish path:** a portable Python UCI gateway, same-origin frontend adapter, trusted-proxy deployment contract and Nginx mapping example are implemented outside ICP. The gateway hashes the real binary, discovers advertised UCI options, validates six-field FEN/history/legal root moves, bounds concurrent jobs/time/threads/hash, supports configured Syzygy options/hit reporting, and does not persist PGNs/positions by default.
- **Native/browser separation:** native binaries are not presented as browser workers. Browser execution remains available and optional native service use requires explicit configuration/opt-in.
- **Legal teacher/self-play pilot:** a bounded deterministic generator is present for permitted pinned UCI engines. It records exact FEN/history, engine SHA/identity/default net, seed/node budgets and marks labels as search references rather than solved truth.
- **Training/runtime follow-up preserved:** Stage A/B NNUE, broad/mixed/staged comparison, native/WASM profiling, isolated SPSA tooling, independent statistical evaluation and rollback/promotion gates remain intact.
- **Provider readiness honesty:** full Stockfish, Lc0, Maia and trained challenger states remain separately tracked as acquired / weights-loaded / runtime-tested / benchmarked / approved. Source code or a registry entry does not upgrade those states.
- **Prior-phase compatibility:** 101 of 102 Phase 40–44 protected files remain byte-identical. The only intentional overlay is `src/frontend/src/pages/AnalysisPage.tsx`, required by the new Phase 45 specification to propagate actual rule/history context and engine provenance. The historical Phase 40–44 manifest itself was **not rewritten**.
- **Source validation:** Phase 45 source audit, objective call-path audit, prior-phase compatibility audit, Phase 37–39 source audit, manifest honesty checks, Quick/Lite asset verification, deployment baseline, final-release source audit, focused Phase 45 TypeScript, Python syntax and shell syntax all pass in this environment.

## REVIEW — real assets/runtime/compute/evidence still required

- **Full official Stockfish 19 browser baseline:** full single/multithread JS/WASM assets remain unacquired here. A fresh acquisition attempt failed because this source environment could not resolve `api.github.com` (`EAI_AGAIN`). Deep/Maximum therefore remain non-operational as full providers in this source handoff.
- **Live UI → full engine proof:** requires acquired assets plus deployed single/multithread worker smoke showing a legal result and exact engine/net/tier/fallback provenance.
- **Maximum multithreading:** requires deployed cross-origin isolation, `SharedArrayBuffer`, target-device limits and real worker output.
- **Native service:** source path is implemented, but no pinned native Stockfish binary is installed in this container, `python-chess` is not installed here, and no trusted-proxy deployment/live gateway search was executed.
- **Native Syzygy:** configured option/hit plumbing exists; installed tables, coverage, WDL/DTZ behavior and real in-search hits remain untested.
- **Lc0:** BT4-it332 (or a measured compatible alternative) remains an acquisition/comparison candidate. No checkpoint/runtime/backend/live inference or equal-resource contribution evidence exists here.
- **Maia:** 79M/23M/5M checkpoints, runtime/terms, held-out move prediction and calibration remain unverified/unrun.
- **Dataset acquisition:** acquired Phase 45 training files remain `0`; no official binpack shard or generated teacher corpus is bundled/claimed.
- **NNUE training:** Stage A/Stage B and broad/mixed/staged runs remain unexecuted; no challenger checkpoint or `.nnue` export exists.
- **Runtime parity:** no real challenger `.nnue` native/WASM parity run exists.
- **SPSA:** source-compatible parameter names/bounds and real games remain unrun; independent balanced short/target/long validation remains unrun.
- **Strength evidence:** full-vs-Lite, hybrid/native/custom-vs-full equal-resource and extra-compute comparisons have not been run. No Elo gain is claimed.
- **Expert/player evidence:** expert-reviewed benchmark positions remain `0`; controlled Phase 41 player trials remain `0`.
- **Production gates:** built-dist security/SEO, full dependency typecheck, Biome, Vitest regressions, production build, `caffeine check`, `caffeine build`, live workers and Android battery/thermal/recovery remain UserLAnd/deployment gates.
- **Historical Phase 40–44 audit:** its original byte-hash invariant reports the intentional `AnalysisPage.tsx` Phase 45 overlay as a mismatch. This is recorded as REVIEW, while the new compatibility audit proves the other 101 protected files unchanged and validates the required overlay semantics.
- **Competitor parity/superiority:** unproven.

## BLOCK — must not be promoted or claimed

- ChessMimic commercial artifacts, teacher labels or distillation use without separate permission.
- Marking Deep/Maximum full Stockfish operational before exact assets and live UCI evidence exist.
- Promoting a custom NNUE/search/controller challenger before the fixed full official Stockfish champion is operational and independent qualification passes.
- Treating a provider registry, source adapter, checkpoint URL or mocked response as real inference.
- Averaging/voting incompatible engine/model scores, merging incompatible weights, or allowing human-likelihood models to override objective chess truth.
- Mining frozen final qualification sets into training and then reporting the same sets as unseen.
- Automatic private-data uploads, public Fishtest submission, billable compute provisioning, DNS/deployment changes or silent external-service activation.
- Fabricated training runs, reviewed-position counts, Elo/strength gains, player-improvement gains, runtime success or competitor superiority.
