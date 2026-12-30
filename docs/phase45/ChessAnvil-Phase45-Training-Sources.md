# ChessAnvil Phase 45 — Training Sources and Acceptance Specification

Updated: 2 October 2026. One phase extending completed Phases 1–44 and the latest Phase 45 source-ready handoff.

This revision adds a major engine strength-release follow-up after the continuous-improvement prompt, grounded in a source call-path audit. The latest training-runtime-optimized handoff reports Stage A/B runners, native/WASM benchmark commands and an SPSA harness implemented. Its PHASE45_PROVIDER_READINESS.json and PHASE45_SOURCE_VERIFICATION.md, updated at 02:31 UTC on 2 October 2026, still report full-engine assets unavailable, Lc0 unconfigured and Maia checkpoints/runtimes unverified. SPSA execution is blocked until real source-compatible parameter names/bounds are supplied. It records zero acquired training files, newly trained models, expert-reviewed benchmark positions and controlled player trials. These are reported handoff states, not an independent live-runtime certification. This revision does not acquire weights, run training, change the source ZIP or measure strength gains. Source availability is not production approval.

## Major engine strength release — same Phase 45

Apply ChessAnvil-Phase45-Major-Engine-Upgrade-Prompt.md to the current training-runtime-optimized source handoff. This is an implementation and activation follow-up to the existing requirements. It prioritizes operational objective strength and fills concrete execution gaps; it does not create another engine stack. Preserve all previous model, dataset, continuous-improvement and training/runtime requirements.

### Source findings that define the work

The source archive inspected on 2 October 2026 is chessanvil-phase45-training-runtime-optimized-source-ready.zip, Library version 1, 3,961,921 bytes. These findings concern source call paths, not deployed runtime behavior.

- src/frontend/src/hooks/use-stockfish.ts routes Maximum move requests through Phase45EngineSession, with an explicit Lite fallback. Its evaluate(fen, level) function still calls StockfishAdapter.evaluate directly. Audit and connect the remaining objective analysis consumers to their selected full-engine tier without changing intentional sparring limits.
- src/frontend/src/components/analysis/DeepAnalysisPanel.tsx calls usePhase45Engine and offers Quick/Deep/Maximum search, but supplies historyComplete:false with only the current FEN. It directly uses the older root tablebase probe. Carry available legal starting position and move history into these calls; an arbitrary FEN import must remain marked as missing repetition history.
- src/frontend/src/lib/phase45/maximum-review.ts implements runPhase45MaximumReview. The inspected source has no application caller for this orchestration function. Wire the existing pipeline into explicitly selected review flows with configured, verified providers, rather than recreating it.
- The maximum-review function allocates a local search pool, then makes sequential Lc0 and human-provider calls with additional timeouts. That local pool is not an end-to-end request deadline. Startup, queue/network/provider overhead and minimum per-candidate times require explicit accounting.
- src/frontend/src/lib/phase45/provider-adapters.ts supplies a same-origin optional HTTP adapter contract. The archive does not supply a runnable native engine service/gateway implementation. Optional service execution needs an actual owned route/proxy arrangement compatible with deployment.
- The latest readiness and model manifests report Lite available; full browser assets, Lc0/Maia execution, new training, and strength comparisons remain unverified/unrun. A source adapter, import or generated command is not runtime evidence.

### 1. Activate the full official baseline

Reuse the existing vendor/asset-verification scripts, profiles and worker/session machinery. Acquire the pinned full single-thread and multithread Stockfish.js 19 variants from the verified publisher or an audited local directory. Preserve the compatible embedded official NNUE, GPL notices and corresponding-source references. Check release identity, bytes, SHA256 and real UCI output; do not infer engine authenticity from file size or a marker alone.

Keep Quick on Lite. Deep uses lazy-loaded full single-thread execution. Maximum uses full multithread execution only on a device/deployment with verified isolation, SharedArrayBuffer, compatible workers and resource limits; otherwise identify the full single-thread fallback. Verify cold/warm startup and operational inference on the target Android browser and deployed origin. Never rename Lite results as full. Keep a usable local fallback and version-pinned rollback assets.

Primary browser build reference: https://github.com/nmrugg/stockfish.js . Native official baseline: https://stockfishchess.org/download/ . Full engine availability is the first objective-strength dependency; training experiments must compare against that fixed operational baseline.

### 2. Connect the actual application and preserve rule state

Trace every objective evaluation entry point, including analysis, game review, import review, training verification and Maximum play. Reuse the existing engine hooks rather than adding a parallel UI engine. Ensure the selected approved tier reaches actual inference and that returned results retain engine/net/runtime/budget provenance. Ordinary difficulty-limited sparring remains explicitly separate.

Extend compatible request contracts where needed with the legal starting FEN, chronological UCI moves and known rule context. Validate their reconstruction against the requested board. Preserve castling/en-passant rights, halfmove state, repetition and draw semantics. Unknown history remains unknown; no synthetic past is invented. Feed the same validated context to search, root probes, providers and rule-aware caches.

Use the existing Maximum review orchestrator for supported review flows after fixing its resource accounting. Providers without real approved artifacts remain disabled. Reject stale progress and results across position changes, cancellation, unmount, interruption and restarted jobs. Maintain the existing one-active-local-search constraint unless a separately benchmarked architecture earns an exception.

### 3. Enforce one total analysis deadline

Add a monotonic deadline for each request and account for initialization, queue wait, transport, auxiliary model calls, candidate verification and the final unrestricted search. Preserve a documented final-search reserve. Give auxiliary work only the time remaining before that reserve; skip or cancel work when it cannot fit. Reallocate unused verification/provider time to the final search where useful. A cold-start asset download can return a loading/not-ready state under its own explicit policy; it cannot disappear from reported request latency.

Avoid several full-model searches competing on a phone. Reuse worker/hash state only under compatible engine/net/configuration and rule-history keys. Use advertised UCI options and device-bounded thread/hash settings. Best-move searches use MultiPV=1; requested comparison output can use multiple lines. Do not claim score stability or increased depth establishes certainty.

Measure wall time, completed work, deadline overruns, cold/warm startup, cancellation, memory and resource usage. Compare the repaired scheduler against spending the same permitted resources on full Stockfish. Its gain remains experimental until qualification.

### 4. Supply a runnable optional native Maximum service

Implement a portable native UCI worker for the pinned full official Stockfish, plus a bounded owned gateway/proxy that serves the existing application contracts. Native execution and optional GPU inference stay outside ICP canisters. Reuse build/benchmark tooling and provider identities. Return runnable startup/configuration instructions and health diagnostics that check actual binary identity, supported UCI options, compatible NNUE, checksums and successful inference.

A same-origin frontend path requires a real configured ingress/reverse-proxy mapping to both the ICP application and the owned service; a Motoko/asset canister does not become a native-process server by declaring that path. Provide and validate the supported deployment arrangement. If that infrastructure is absent, leave the native mode unavailable and retain browser execution.

Authenticate at the trusted gateway, keep credentials on the server, bound queues and per-user jobs/time/memory, validate legal requests, stop timed-out jobs and recover failed workers. Require explicit position-sharing/service opt-in, preserve local functionality on disconnect, and avoid recording private PGNs by default. Do not provision paid servers, change DNS, publish or start billable jobs automatically. UserLAnd can run compatible native CPU validation; do not assume a phone supplies suitable GPU training hardware.

Report additional server CPU/GPU resources and transport overhead separately from any equal-resource algorithmic result. Native acceleration is a deployment capability to measure, not a universal speed guarantee.

### 5. Activate complementary Lc0 analysis and native tablebases

Use the official selected Lc0 checkpoint/runtime/backend and record its real revision, terms, checksum and inference evidence. BT4-it332 is currently listed first on the official best-networks page; treat it as an acquisition/comparison candidate, not automatic approval. Compare smaller compatible networks for useful search under the actual hardware/time/memory ceilings. The listed large GPU checkpoint is unsuitable as an ordinary phone bundle.

Primary source: https://lczero.org/play/networks/bestnets/ . The acquired engine/backend must support the chosen network architecture. Reuse the existing candidate adapter/orchestrator: Lc0 proposes legal moves, Stockfish checks candidates and completes unrestricted search. Do not average incompatible scores, merge weights or replace search with voting. Human-move and coaching models retain separate tasks. Qualify the hybrid after overhead and removal tests; standalone full Stockfish remains available.

For native Stockfish, support real installed Syzygy tables during search via the advertised options. Start with storage-appropriate coverage; larger six/seven-piece coverage is optional configured infrastructure. Check installed tables, probe limits and actual hits. Preserve WDL/DTZ and fifty-move/repetition semantics, including the history limitations of standalone root probes. Distinguish browser root lookup from native in-search probing and report missing coverage. Tablebases improve correctness within coverage; they do not imply a large general strength gain. Do not bundle complete seven-piece tables.

Primary source: https://official-stockfish.github.io/docs/stockfish-wiki/Advanced-topics.html .

### 6. Execute bounded compatible training, generation and tuning pilots

Extend the existing training workspace with runnable legal self-play/teacher-data generation, using a pinned permitted engine/net/source-compatible generator, reproducible seeds and explicit resource caps. Keep positions/history, game outcomes and teacher labels in the formats and score perspective expected by the actual compatible trainer. Longer searches and disagreement are uncertain reference signals unless solved or independently adjudicated. Reject corrupted/illegal examples; audit label conversions.

Acquire a bounded audited subset of the permitted official Stockfish binpacks and generated/verified hard cases. Preserve ordinary-position replay. Run the existing broad-only/mixed/staged comparisons only after trainer/features/data/export compatibility is established. Do not fabricate reviewed labels, data counts or compute runs. The initial pilot must be sized for actual available native/GPU resources; automatic scale-up or billing is excluded.

Produce actual checkpoints and compatible .nnue exports, provenance/hashes and training logs. Test them in the intended native and browser build where supported; evaluation parity and legal mapping are separate from strength. Keep official weights as the champion unless independent matches support promotion. A small specialist fine-tune can hurt general play, so ordinary and unseen position families remain required.

Resolve real source-compatible SPSA parameter names/bounds before running capped search tuning. Keep NNUE, search tuning and learned-controller changes isolated during diagnosis and initial qualification. Existing controller experiments must compare with the corrected deterministic scheduler and full Stockfish at the same total budget.

Primary trainer: https://github.com/official-stockfish/nnue-pytorch . Training scripts alone do not finish this work; unavailable data/compute/weights leave the experiment REVIEW.

### Required completion evidence

1. Demonstrate application UI/request -> selected full engine -> actual legal result, with live engine/net identity and correct fallback status. An imported module or mocked inference cannot pass this gate.
2. Compare operational full Stockfish against the current Lite baseline at defined matched device/time limits, including startup policy, unseen tactical/positional/endgame suites and balanced opening-pair matches. Report outcomes and uncertainty.
3. Compare optional native/hybrid/controller/custom-network challengers against the fixed full official baseline with declared hardware, CPU/GPU, wall time, memory and cost. Separate extra-compute gains. Reallocate saved compute in model-removal comparisons where feasible.
4. Use independent qualification games, frozen unseen families and prespecified statistical decisions; preserve the existing multiple-comparison/optional-stopping rules. Record actual PGNs/logs. Failed or inconclusive research leaves the champion unchanged.
5. Complete affected chess/history/cancellation tests, target-runtime worker smoke, frontend typecheck/Biome/build, applicable security/SEO and Caffeine checks. Preserve required project structure/imports/bindings/Candid/state/upgrades/II/RBAC/privacy/routes/entitlements. Follow current ICP guidance before backend edits.
6. Return the integrated source ZIP/SHA256, UserLAnd validator, actual activation/training/match commands and logs, and updated manifests with PASS/REVIEW/BLOCK per deliverable. Full baseline activation and a demonstrated user path are required before claiming this engine release operational. Research wins, complete Phase45 completion and competitor superiority require their own evidence.

## Goal

Improve objective analysis and practical coaching through full-engine execution, compatible experimental training, distinct human-behaviour models, verified data and controlled model promotion. Competitor parity is a target to measure; superiority is not an assumed acceptance result.

Use the master prompt in ChessAnvil-Phase45-Prompt.md and its training/runtime, continuous-improvement and major-engine follow-ups together with this specification. Reuse current architecture, extend existing modules and preserve all original Phase 45 requirements reproduced below.

## Continuous improvement extension — same Phase 45

Apply ChessAnvil-Phase45-Continuous-Improvement-Prompt.md after the existing master and Training Optimization follow-up. Extend the current training-runtime-optimized source handoff; reuse its experiment runners, SPSA harness, provider contracts, manifests and validators. All previous training/runtime requirements remain in force. This adds a repeatable improvement lifecycle; it does not create a second engine stack or assume each training cycle will produce a better model.

### Upstream candidate tracking

Provide an explicit native/offline command to inspect official Stockfish releases/NNUE changes, selected Lc0 networks and approved Maia revisions. Record source revision, licence, checksum, expected runtime/features and change notes. Treat newer releases as candidates. Validate network format, UCI options, history/rule handling and actual runtime compatibility before benchmarking. Pin the deployed champion and keep its assets available; a new version or larger checkpoint is not automatic promotion. Public source inspection does not send player records or activate billable compute. Optional external scheduling requires configured ownership/budgets; this specification does not create a ChatGPT reminder or remote job.

Primary references: https://github.com/official-stockfish/Stockfish/releases ; https://github.com/official-stockfish/nnue-pytorch ; https://lczero.org/play/networks/bestnets/ ; https://github.com/CSSLab/maia3 . Revalidate selected sources when acquiring actual artifacts.

### Failure ledger and experiment selection

Capture reproducible failures from permitted tests and consented/local evidence: incorrect rule handling, invalid moves/lines, unstable search decisions, missed defensive resources, unsupported explanations, badly calibrated human predictions and runtime/worker errors. Store full relevant legal history, clocks when known, provider/model fingerprint, search budget, expected versus actual output, reproduction command and evidence status. A longer search or provider disagreement is a reference signal, not automatic proof of a mistake. Separate solved/tablebase-backed facts, expert-reviewed judgments and uncertain deeper-reference labels.

Deduplicate by game/position family and task. Prioritize confirmed severity, observed recurrence, coverage gaps and the cost of investigating the failure. Create one bounded experiment with a hypothesis, target metric, minimum useful effect, runtime/data requirements and resource cap. Identify whether the likely remedy is a rule/adapter fix, runtime optimization, more search, a controller change, dataset correction or a trained-model change. Actual quality gains are judged by the relevant task, not one combined engine/coaching score.

### Legal stress generation and regression reproduction

Generate standard-chess stress examples through legal move sequences and verified existing positions. Target narrow defences, quiet resources, underpromotions, stalemate, perpetual/repetition and fifty-move edge cases, together with search cancellation and interruption/resume. Preserve rule/history constraints; reject invalid synthetic positions and unverified labels. Use supported solved positions where available; use recorded deep-reference uncertainty elsewhere. Synthetic examples become bounded training or validation material only after checks. Reproduce and minimize operational failures without removing the history/state that causes them.

### Permanent regressions and fresh sealed evaluation

Maintain two evaluation tracks. Permanent regression tests protect known correctness and past failure fixes; because they are repeatedly seen, they cannot alone establish new strength gains. Fresh versioned qualification sets/opening families assess strength and generalization. Isolate training, development, tuning and qualification by the applicable game/player/time/near-duplicate family keys. Freeze each qualification set before selecting candidates; record who/what has accessed its labels. Do not mine qualification failures into a retrained model and report improvement on the same set as unseen performance.

Extend existing statistical gates with a declared release-level comparison plan. Account for trying many challengers, reused tests and optional stopping. Tune on development evidence; qualify selected candidates using independent balanced games and untouched task data, prespecified hypotheses/decision bounds, meaningful effect thresholds and confidence reporting. Stop failed/futile runs under the declared rules; capped or inconclusive evidence remains REVIEW. Refresh qualification sets deliberately, retaining old known failures as regressions. No fabricated expert review or corpus counts.

### Champions by task, device and budget

Register champions separately for objective analysis, human prediction, coaching and controller policy, keyed by supported browser/native device class and latency/resource tier. Compare error/strength, useful-analysis latency, memory and declared CPU/GPU/cost limits. Build profiles from actual measurements; a profile without evidence remains unavailable/REVIEW. Largest Maia/Lc0 variants enter the Maximum comparison but do not win solely by size. Keep full official Stockfish as the objective reference and local deterministic fallbacks where required.

Measure which additional model calls improve the appropriate task after overhead. Reallocate saved resources to the baseline in removal tests where feasible. A coaching or human-prediction champion cannot override objective chess truth. Preserve the final unrestricted Stockfish search and prevent human likelihood from pruning sound moves. Store actual provider/model/budget contribution traces with each analysis result.

### Targeted retraining and controller experiments

Use the failure ledger and coverage report to select bounded permitted shards, stronger verified labels or legal stress examples. Preserve ordinary-position replay and source diversity. Extend the existing broad-only/mixed/staged NNUE experiments; compare label quality, sampling or controller policy changes separately from simultaneous search-parameter changes. Track data coverage and learning curves by relevant phase/material/time-control/rating families. Train candidate networks only on actual native/GPU resources, export compatible artifacts and rerun the intended native/WASM task checks.

Test learned compute allocation against the existing scheduler and giving the same budget to full Stockfish. Calibrate escalation/abstention using independently adjudicated decisions. Do not label score stability or engine agreement as certainty. Reuse population priors for sparse personal data; keep player learning-outcome tests separate from objective strength tests.

### Shadow evaluation, controlled release and rollback

Evaluate qualified candidates in bounded shadow runs that record what they would recommend while the current champion remains responsible for user-visible results. Respect existing privacy, opt-in trials and resource limits. An administrator can approve a staged release to supported profiles after the required offline/live gates pass; this specification authorizes no remote deployment or silent model replacement. Monitor observable runtime failures, calibration/quality evidence and resource regressions. Unknown live chess truth is not inferred solely from a user ignoring a suggestion or losing a game. Define measured rollback criteria and retain the prior champion/assets/configuration.

### Lifecycle and delivery

Implement a versioned experiment ledger and runnable native/offline lifecycle command: inspect candidate or failure → prepare audited data/config → train/tune/build when available → validate/export → qualify → shadow → approve/promote or reject → monitor/rollback. Keep data, code, configuration, artifact and report fingerprints together. Record acquired, weights-loaded, operational, evaluated and approved states independently. Include rejection and inconclusive results; an unsuccessful cycle keeps the existing champion.

Extend the existing validator, manifests and evidence report with executed commands/logs, per-profile champions, failure/data coverage, qualification-set versions, decision rules and rollback targets. The app may display bounded status/results; Motoko canisters do not perform GPU training. No automatic private-data upload, public Fishtest submission, remote activation or paid jobs. Deliver actual updated source ZIP/SHA-256 only when implementation has occurred; specification-only changes remain clearly labelled. Keep all original Caffeine/ICP/build/security/SEO/state/privacy gates.

## Maximum engine execution and model integration — required extension

The target is a substantial engine upgrade from the current Lite baseline plus genuine task-specific model inference. Complete the existing Phase 45 acquisition and provider paths before adding another abstraction layer. A provider registry, selector, heuristic stand-in or training configuration does not satisfy real model integration.

### Full engine operation

- Acquire and verify the full Stockfish 19 browser assets and their matching official network. Reuse the existing acquisition/verification scripts where correct. Pin the exact package/build, asset hashes and upstream notices; retain Quick Lite for small downloads.
- Deep runs the full single-thread build. Maximum uses the full multithread build only after deployed cross-origin isolation and SharedArrayBuffer support are checked. Fall back explicitly to full single-thread, or report full unavailable if its assets also fail. A Lite result must retain its Lite identity.
- Objective analysis uses the advertised equivalent of Skill Level 20, UCI_LimitStrength=false and MultiPV=1. Obtain options from the actual UCI handshake; do not send unsupported options. Lower playing strengths belong to sparring settings and must not leak into analysis.
- Benchmark thread/hash choices on each supported device profile. A larger thread count or allocation is not automatically faster. Keep compute bounded and cancelable; allow longer user-selected Maximum searches and progressive results. Record elapsed time, nodes, completed depth, engine/network and actual fallback. Search depth is not a common strength scale across engines.
- Keep lazy loading and cache recovery, legal state/history, draw rules, score perspective, mate distance and stale-job protection correct. Extend current schedulers/caches rather than replacing them.
- Optional native/server Stockfish can support longer analysis on configured external compute. Report browser versus server execution and the actual budget. Account for network overhead; do not provision, bill or transmit private games automatically.

### Objective second-opinion procedure

1. Validate the position and relevant game history. If a supported solved endgame probe is available, preserve its rule assumptions, coverage and root scope.
2. Run unrestricted full Stockfish search to establish a primary move and baseline. Reserve an explicit share of the total budget for final unrestricted search so auxiliary work cannot consume it all.
3. Use a verified Lc0 runtime/checkpoint to search selected difficult positions and propose additional legal candidates. Use the strongest measured hardware-compatible checkpoint within the configured limits. The official best-network list is a starting point: https://lczero.org/play/networks/bestnets/ . Pin the selected revision; network lists change.
4. Form a bounded legal candidate union from Stockfish, Lc0, relevant existing counterfactuals and the played move. Use supported UCI searchmoves and deeper reply/refutation searches to examine alternatives. Preserve full history and root perspective for every branch. Restricted-search output is evidence about the supplied candidates, not proof of the unrestricted best move.
5. Complete the final unrestricted full Stockfish search and compare the verified candidate evidence. Replay proposed principal variations legally. Keep tablebase facts separate from approximate search judgments; keep Lc0 and Stockfish scores separate.
6. Explain a changed conclusion with the verified continuation. If providers or search passes still disagree, retain uncertainty and offer continued analysis within a fresh budget. Agreement and stable scores alone do not establish calibrated certainty.

Critical-move selection may use score reversals, a narrow defensive choice, candidate instability, sacrifices, conversion failures and provider disagreement. These triggers are implementation hypotheses until calibrated against held-out deeper-reference decisions. Include ordinary positions in evaluation to prevent overfitting to spectacular failures. Never prune objectively sound moves because a human model finds them unlikely, and never choose a winner by majority vote or averaging incompatible evaluations.

### Use each model at its full task capability

| Model or layer | Maximum-profile job | Required evidence |
| --- | --- | --- |
| Full Stockfish 19 / official NNUE | Primary unrestricted search, candidate verification, refutations and objective conclusions | Real full asset loads, UCI readiness, valid output and measured comparison with the current Lite baseline |
| Lc0 with selected strong compatible network | Independent searched alternatives on difficult positions; optional permitted offline teacher data | Acquired checkpoint, real runtime/backend, legal output, native performance and contribution comparison |
| Maia-3 79M | Primary Maximum human move prediction and human sparring, conditioned on supported player/opponent rating and reconstructed history | Runtime and chosen weight terms checked; log loss, move agreement and calibration on untouched human games; compare 23M/5M fallback cost and accuracy |
| Clock/error-risk model | Predict time-pressure risk and guide practical explanations/drill selection | Valid clock-labelled samples, actual trained checkpoint and time-control/rating-specific calibration |
| Personal adaptation | Adjust human likelihood and teaching priorities from sufficient chronological player evidence | Population prior, sparse-data fallback and improvement on later unseen decisions |
| Teaching/concept model | Recognize verified motifs and select a relevant transferable lesson | Rights-cleared labels, held-out checks and blind explanation review; board claims still verified by chess search |
| Learning-outcome model | Select practice likely to improve retention and transfer per unit effort | Actual Phase 41 intervention/outcome records, controlled validation and uncertainty |
| Learned analysis controller | Allocate additional search/provider calls where they improve the result | Comparison with the existing scheduler and spending the saved resources on Stockfish alone |

The Maia project currently describes 79M as its best-accuracy variant and 23M/5M as smaller alternatives: https://github.com/CSSLab/maia3 . Independently validate that ordering for ChessAnvil's target population. Maia predicts human choices; its value/GUI fields do not become objective engine evaluations. Use its likely replies to build realistic sparring, illustrate natural-looking mistakes and prioritize practical drills. Verify every claimed trap or punishment with objective search; retain an objectively best recommendation separately from human practicality.

Maximum uses every approved model with a relevant job during a full review, and reuses/batches results across the game. It need not run all Maia variants or every research model on every move. Larger networks and extra calls must earn their resource use through the appropriate task metrics. Allie and Oxi can enter comparison experiments after runtime/weights/terms checks; activate only a demonstrated complementary benefit. ChessMimic restrictions from the catalogue continue to apply.

### Real inference and deployment contracts

- Each activated provider must have a real acquired artifact/checksum, compatible runtime, validated input/output mapping and live smoke-test evidence. Record acquired, weights-loaded, runtime-tested, benchmarked and approved stages independently. Existing PASS asset checks must not silently imply a passed inference or model-strength test.
- Lc0/Maia native inference and GPU training run outside Motoko canisters. A verified browser port can be used later after native/export parity, move/history mapping and device testing. Do not assume a Python checkpoint runs in the current WASM worker.
- Define a versioned adapter contract carrying position/history, supported rating/clock context, job identity, timeout and task-specific result type. Validate legal moves and score perspective at the boundary. Protect configured services, cancel stale requests, and keep credentials out of frontend bundles.
- Preserve privacy, optional service configuration and local chess operation. Missing weights/runtime leave the provider unavailable with an explicit fallback; no simulated model output presented as inference.
- Retain per-review contribution traces: actual model/checkpoint, task, time/nodes where applicable, candidate added, deeper verification requested, prediction used, changed lesson or no measured contribution. Surface the analysis mode and completion status clearly; detailed traces belong in an optional evidence view.

### Training for measured improvement

Maintain separate objective, human, clock and teaching objectives. Use the permitted data catalogue and an initial bounded pilot, then scale selected shards only when validation curves, data quality and resources justify it. The current 250,000-record handoff default is an ingestion safety limit, not an adequate universal training size or a model-quality claim.

For compatible NNUE experiments, use the official trainer, architecture-matched features/export and verified labels. A Python checkpoint must be converted to the correct network format and integrated with the intended native/WASM build. Optional permitted teacher/student experiments may use Stockfish/Lc0 data with separate targets; incompatible weights and raw scores are never merged. Search-parameter tuning is isolated from network changes so a gain can be attributed. Keep the official full Stockfish model available throughout.

Mine validated hard cases from training/validation and consented evidence: disagreement, shallow/deep reversals, missed defences and conversion errors. Generate deeper-reference labels with recorded budgets and uncertainty, not automatic ground-truth claims. Preserve representative ordinary positions, frozen test sets and versioned manifests. Do not mine the final benchmark repeatedly and then report it as unseen.

### Substantial-upgrade release evidence

- **Current-to-new engine:** compare operational full Stockfish against the existing Lite engine at matched target-device budgets on unseen tactical/endgame/positional suites and balanced opening-pair matches. Report observed outcomes and uncertainty; do not invent an Elo increase.
- **Hybrid value:** compare the combined controller/providers with full Stockfish alone at matched wall time and declared resource ceilings. Record CPU/GPU usage, downloads/warmup, provider latency and configured cost. If additional GPU/server resources are used, report that as an extra-compute result, separately from an equal-resource algorithmic gain.
- **Contribution:** remove each additional model/controller component in turn. Reallocate its saved time/resources to the baseline when feasible. Keep a provider only for demonstrated objective, human-prediction or coaching benefit; a human-model gain does not establish stronger engine play.
- **Training promotion:** held-out task metrics and equal-budget playing tests must support the claimed benefit. Fitted training loss, number of models and corpus size cannot approve a release checkpoint. Use balanced paired games, a prespecified statistical decision and confidence reporting; the old champion remains available for rollback.
- **Practical quality:** verify solved-endgame rule handling, legal refutations, explanation support, uncertain cases, opening provenance and accepted alternatives. Complete ordinary Android performance/recovery checks and the existing app/ICP gates.
- **Completion:** distinguish specification, source implementation, acquired assets, operational inference, trained models and measured benefit. A source-ready package with unavailable full assets or model runtimes does not complete the Maximum engine/model upgrade. Mark each remaining dependency REVIEW with a concrete activation step.

## Model catalogue

| Candidate | Role | Primary source | Readiness and deployment |
| --- | --- | --- | --- |
| Stockfish 19 full / official NNUE | Primary objective search and evaluation; benchmark reference | https://stockfishchess.org/download/ ; https://github.com/nmrugg/stockfish.js | Upgrade existing Lite provider through verified, lazy-loaded single/multithread variants. Keep compatible official weights as the baseline. Preserve upstream notices and hashes. |
| Stockfish-compatible experimental NNUE | Research evaluation network trained on selected verified data | https://github.com/official-stockfish/nnue-pytorch | Offline research. Architecture, features, network format and binary must match. Promote only after equal-budget strength and regression tests. No claim that importing PGNs retrains the running engine. |
| Lc0 / compatible published network | Alternative candidates and optional offline policy/value teacher | https://github.com/LeelaChessZero/lc0 ; https://lczero.org/play/networks/ | Optional verified native/GPU provider. Check the selected checkpoint and hardware rather than treating all Lc0 networks as identical. Record independent outputs and provenance. |
| Maia-3 5M / 23M; optional 79M | Rating-conditioned human move likelihood and sparring | https://github.com/CSSLab/maia3 ; https://huggingface.co/UofTCSSLab/Maia3-5M ; https://huggingface.co/UofTCSSLab/Maia3-23M ; https://huggingface.co/UofTCSSLab/Maia3-79M | Compare variants, then select for accuracy/latency. Official runtime is Python/PyTorch/UCI. Browser conversion is unverified. Repository advertises AGPL-3.0; verify chosen weights and release obligations. Human WDL/GUI scores are not Stockfish evaluations. |
| ALLIE / Allie v2 | Research comparator for human move/time behaviour | https://github.com/ippolito-cmu/allie ; https://github.com/y0mingzhang/allie ; https://openreview.net/forum?id=bc2H72hGxB | Optional research comparison only. Distinguish this human-aligned ALLIE from similarly named engine projects. V2 uses a substantially larger Qwen-based model and native infrastructure; no required LLM integration. Verify actual weights, licences and practical cost before any provider activation. |
| Oxi | Additional candidate for rating/clock-conditioned human move prediction | https://github.com/marcusbuffett/oxi/blob/main/README.md | Discovery candidate, not an approved production dependency. Repository description was retrieved; weight availability, licensing and runtime suitability remain REVIEW. Never substitute advertised prediction accuracy for independent tests. |
| ChessMimic | Research reference for move, clock and outcome modelling | https://github.com/thomasj02/1e4_ai ; https://arxiv.org/abs/2606.04473 | Repository explicitly labels code and checkpoints PolyForm Noncommercial 1.0.0. Exclude these artifacts from commercial release absent separate permission. Do not use them for teacher-label generation or distillation into release weights unless that use is cleared. Develop an independent model from permitted data. |

The named Maia sizes are variants of one model family. This catalogue is a set of candidates to evaluate, not an instruction to run every candidate on every position.

## Data catalogue

| Source | Data and intended use | Requirements |
| --- | --- | --- |
| Lichess rated games — https://database.lichess.org/#standard_games | Human move distributions, rating-conditioned models, opening tendencies and practical error examples | Primary export project: https://github.com/lichess-org/database . Source publishes CC0 exports. Stratify ratings/time controls/phases; filter the intended chess variant. Clock/evaluation fields are not complete across all games. |
| Lichess clocks in rated PGNs — same rated-game source | Independent thinking-time, time-pressure and error-risk models | Interpret increments/time controls correctly, handle missing clocks and interruptions. Do not infer a psychological state from clock data. |
| Lichess evaluations — https://database.lichess.org/#evals | Starting objective-analysis examples and candidate labels | Preserve source engine/version, depth/nodes, score perspective and available lines. Reanalyse selected critical examples with the fixed baseline. Stored board FEN alone cannot recover repetition history. |
| Lichess puzzles — https://database.lichess.org/#puzzles ; https://huggingface.co/datasets/Lichess/chess-puzzles | Tactical motifs, difficulty and verified solution training | Official dataset is labelled CC0. Validate each sequence from its declared starting position. Puzzle ratings/themes are teaching labels, not objective engine strength labels. |
| Lichess opening names — https://github.com/lichess-org/chess-openings | ECO labels, opening-family classification and transposition grouping | CC0 collection. Classification data does not establish the best opening move; validate preparation separately with engine evidence. |
| Stockfish master binpacks — https://huggingface.co/datasets/official-stockfish/master-binpacks | Published NNUE training material | Catalogue lists ODbL. Pin chosen files and verify provenance/terms. Stream or select bounded subsets; do not download an entire collection into the app package. Filter variants and inspect format/label compatibility. |
| Stockfish small-network binpacks — https://huggingface.co/datasets/official-stockfish/master-smallnet-binpacks | Additional experimental small-network training material | Source presence verified; inspect selected files, licence, target architecture and data-generation details before use. This is training data, not a ready stronger Stockfish-19 Lite checkpoint. |
| Stockfish Fishtest PGNs — https://huggingface.co/datasets/official-stockfish/fishtest_pgns | Engine-play examples and reproducible test context | Archive describes long-time-control games with evaluation/depth/time comments. Dataset card labels LGPL-3.0. Games include different test engines and historic versions; never treat every label as current Stockfish 19 truth. |
| Stockfish data generation / training guidance — https://github.com/official-stockfish/nnue-pytorch/wiki/Training-datasets | Reproducible teacher-labelled/self-play position generation and binpack handling | Pin generator/build/net/seeds/settings. Empirical dataset tests determine suitability. Lc0-derived data can be a candidate; it does not guarantee improvement. |
| Lc0 training/self-play — https://lczero.org/play/networks/ ; https://lczero.org/dev/wiki/neural-net-training/ | Optional policy/value examples for compatible research models | Discover the actual published run/files, permissions and format. Guidance pages are not datasets themselves. Keep policy/value targets separate; no unvalidated conversion to Stockfish centipawns. |
| Syzygy-compatible solved positions — https://official-stockfish.github.io/docs/stockfish-wiki/Advanced-topics.html | Exact WDL/DTZ examples within supported table coverage and rules | Use permitted data or reproduce supported smaller tables. Preserve fifty-move/repetition/castling constraints. Root lookup is different from probing during search. Complete seven-piece data is unsuitable for app bundling. |
| Rights-cleared expert/master positions | Concepts, accepted alternatives and teaching explanations | Use licensed, public-domain or user-provided material with established rights. Human review must actually happen. No unverified bulk master-game corpus. |
| Opt-in ChessAnvil evidence | Decisions, considered alternatives, confidence, clock, drills, delayed retention and later transfer | Extend existing local evidence schema compatibly. Record actual outcomes and consent; no automatic upload. Personal reasoning labels require reported traces or expert validation, not deduction solely from a bad move. |

Observed source pages remain references until selected files are acquired and checked. Revalidate licences, revisions and checksums at acquisition; report unavailable pages/files as REVIEW.

## Specialized models and training objectives

1. Objective evaluation/search: official full Stockfish first; experimental compatible NNUE only after measured strength gains. Optional Lc0 candidates must receive chess verification.
2. Human move likelihood: population Maia baseline plus evidence-supported local personal adaptation. Low-sample players use a cautious population prior.
3. Clock/error risk: independently train on permitted clock-annotated games; evaluate by time control and rating. Predict distributions or intervals where appropriate rather than implying exact thinking time.
4. Concept/teaching recognition: train on verified motif and expert-labelled examples. Engine-verifiable consequences remain separate from inferred cause.
5. Learning outcome: extend Phase 41 using actual intervention, effort, delayed retention and unseen-transfer outcomes. Account for exercise difficulty, assistance and selection effects. Observational correlation is not a causal training benefit.
6. Analysis controller: extend the existing scheduler and Phase 44. Learn when further search or another provider reduces decision error for the same total resource budget. Detect unfamiliar/poorly covered position families; abstain or escalate. Never prune objective candidates solely because a human model calls them unlikely.

## Reproducible offline pipeline

- Acquire bounded version-pinned shards with recorded terms/checksums. No uncontrolled full-corpus downloads.
- Normalize legal standard-chess games and positions while preserving six-field FEN, relevant move/repetition history, clocks, perspective and variant.
- Deduplicate identical games and near-duplicate position families; isolate benchmark contamination.
- Preserve distinct labels: objective engine/tablebase, human action, clock/outcome and teaching concepts. Keep teacher identities and settings; no score averaging or weight merging across incompatible architectures.
- Select ordinary positions plus verified hard cases: shallow/deep reversals, Stockfish/Lc0 disagreements, natural-looking errors, defensive resources, failed conversion and time-pressure mistakes.
- Partition chronologically and by game/player/position family for the appropriate task. Use separate in-distribution and unseen-player/position tests. Freeze final holdouts before iterative mining.
- Train only when actual compute/data are available. Record hardware, seed, settings, software revisions, data hashes, losses and checkpoint hashes. Start with a bounded pilot; scale only after measured benefit.
- For experimental NNUE, keep feature architecture, export format and intended Stockfish build compatible. Optional teacher/student distillation and search tuning are isolated research experiments.
- For mobile export/quantization, compare native and exported predictions, legal move mapping, history handling and latency. A model conversion is not assumed to work in browser WASM/WebGPU.
- Register compatible artifacts with task, version, licence, runtime, size, checksum, training provenance, benchmark report and fallback. Missing artifacts leave the provider unavailable; no synthetic readiness.

Training is offline on suitable native/GPU infrastructure. CaffeineAI/ICP hosts the application and compatible inference assets; UserLAnd can validate/package/deploy them. No claim that an ordinary phone or Motoko canister performs large-model GPU training.

## Model evaluation and promotion

- Objective strength: compare with the fixed official full Stockfish 19 baseline on the same target hardware, time/hash/thread budgets, rule state, balanced opening pairs and supported tables. Use held-out tactical/endgame/positional suites plus enough engine matches for a statistical estimate. A fitted-loss improvement alone is insufficient.
- Hybrid/controller benefit: include provider overhead in the compute/time budget; compare with spending the same resources on Stockfish. Remove one model at a time to measure contribution.
- Human accuracy: held-out log loss/top-k move agreement and calibration, broken down by rating, phase and time control. A human-likelihood score is not an engine accuracy score.
- Personal adaptation: unseen chronological player decisions; sparse-data baseline and uncertainty. No off-board personality inference.
- Clock/error models: calibration and time/risk errors on valid clock samples; test each claimed time control.
- Coaching: blind expert checks of correctness, clarity, useful lesson and supported board claims; independent accepted alternatives.
- Training effect: usability pilot and opt-in controlled adaptive-vs-fixed trial at matched practice time. Measure repeated error, unseen transfer, delayed retention, improvement per hour and engagement; rating secondary.
- Mobile: real Android startup/download, cancellation, interrupted session recovery, worker errors, memory, latency and battery behaviour.
- Promotion: challenger stays inactive until its relevant benefit and non-regression gates pass. Keep champion/checkpoint history and reversible rollback. Detect deterioration in live consented/local evidence; do not silently retrain or publish weights from it.
- Competitor comparisons: separate objective strength, human prediction and teaching outcomes. Define the baseline/settings and report uncertainty. No unsupported 10x, superhuman-coaching or competitor-parity claims.

Implement a dataset/model registry, bounded import adapters, training/evaluation/export scripts and explicit provider states. A registry entry, mocked test or source-ready adapter is not a trained/operational model.

## Original Phase 45 scope — preserved in full

CHESSANVIL — PHASE 45: ENGINE STRENGTH + VERIFIED IMPROVEMENT

Extend completed Phases 1–44; audit first and implement only missing work. Reuse existing schedulers, evidence graphs, Meta-Coach, World Model, Training Lab, player/opponent models and Intelligence OS. No duplicate systems or regressions.

ENGINE: Keep Lite for Quick; add lazy full Stockfish 19 with matching official NNUE for Deep, plus multithreading where supported for Maximum. Verify assets/licences; never silently use Lite as full. Calibrate threads/hash/time to device, memory, battery and thermal limits. Preserve workers, cancellation, caching and honest fallbacks. Use MultiPV=1 for strongest search; multiple lines for comparisons. Spend extra search on critical moves, unstable scores and suspected errors; retain engine/version/budget provenance.

EXACT ENDGAMES: Extend optional Syzygy access up to seven pieces, including kings. Distinguish root lookup from supported in-search probing; respect fifty-move/repetition rules, DTZ and missing tables. Never bundle huge tablebases or label heuristic results exact.

SECOND OPINION: Add an optional Lc0 provider for capable external GPU/native infrastructure, disabled until configured. Preserve local play; no required service or pretend GPU compute in ICP canisters. On selected hard positions, use engine disagreement to trigger deeper candidate verification; never average scores/vote or assume the hybrid stronger. Compare with Stockfish alone at equal time/compute budgets. Add vetted opening preparation where missing, with provenance.

COACHING: Link each explanation to the played move/intended idea, verified reply, consequence, better alternative and transferable lesson. Verify board claims; separate objective facts from hypotheses about thinking and abstain when unsupported. Blind expert review scores correctness/clarity/usefulness. Keep explanations deterministic; no required LLM and no LLM override of chess truth.

EVIDENCE: Expand toward 1,000–3,000 legal, rights-cleared, expert-reviewed positions covering calculation, strategy, endgames, practical play and unfamiliar transfer; include accepted alternatives. Separate train/test by game and position family. Calibrate risk/confidence against held-out outcomes; never fabricate corpus size/review status.

OUTCOMES: Extend Phase 41 with opt-in adaptive-vs-fixed training trials at matched practice time. Measure recurring errors, unseen-position performance, delayed retention, gains/hour and completion/return; rating is secondary. Run usability pilot, then size controlled trials from observed variability. Outcomes remain unproven until real trials finish.

HUMAN PLAY + UX: Validate Phase 43 against held-out human PGNs; separate strength/style and avoid arbitrary blunders. Assess openings, choices, pressure and clock behaviour only with adequate data. One daily flow: review → priority → short practice → later progress check. Test ordinary Android, downloads, interruption/resume and recovery.

GUARDRAILS: Preserve caffeine.toml, mops.toml, src/frontend/{caffeine.toml,package.json}, src/backend/caffeine.toml; package-based Caffeine imports/bindings, Candid/state/upgrades, identity/RBAC, privacy, routes/SEO, entitlements and history. No unrelated refactors/toolchain changes; keep compatible bounded persistence and optional external access; no automatic uploads/billing. Follow current ICP guidance for backend changes.

GATES: Typecheck, Biome, meaningful engine/chess/coaching/regression tests, production build, security/SEO audits, caffeine check/build and live worker smoke tests. Benchmark gains; do not claim superiority without evidence. Return source ZIP + SHA256 + UserLAnd validator + PASS/REVIEW/BLOCK handoff; mark unrun gates and unavailable services honestly.

## Delivery

One integrated Phase 45 application source ZIP with SHA-256, UserLAnd validator, offline training scripts/configs, reproducible dataset and model manifests, benchmark protocol, and PASS/REVIEW/BLOCK handoff. Include actual logs for executed work. Never label unrun GPU training, unavailable weights, licensing restrictions, absent expert review or unfinished player trials PASS.
