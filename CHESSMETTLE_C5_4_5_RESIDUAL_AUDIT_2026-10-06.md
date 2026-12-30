# ChessMettle C5.4–C5.5 residual audit — 6 October 2026

**Verdict: BLOCK.** The cumulative repair closes several concrete failures from the original C5 audit, especially engine-failure handling, ordinary reveal/remount behavior, history-aware UCI requests, provider readiness, terminal Move Lab analysis and the targeted SEO structure. It also introduces two major functional regressions: the calculation trainer crashes on its first interaction, and ordinary PGN review rejects valid scores from the bundled Stockfish Lite provider.

The submitted release status correctly withholds production approval. This audit replaces its environment-blocked uncertainty with independently executed gate results: all four official project commands fail. The source was audited, not repaired or deployed.

**Audited revision and method**

- Archive: `chessmettle-repair-c5-4-5-engine-interop-seo-source-ready.zip`.
- SHA-256: `c87f8de505e7850efb172e1a27d67f17163b9432beb80a1563471427717e7bf4`; matches the supplied checksum.
- Comparison: 82 changed archive paths, including 44 code changes, against the previously audited C5 package. The lockfile and protected frontend build command remain unchanged.
- Independent execution: dependency-backed TypeScript, Vitest, Biome and build commands; local Chromium with the real bundled engine; five standard perft positions; 16 fresh Stockfish oracle cases; learning-history/import probes; and a fresh HTML/sitemap crawl.
- All 521 checked author-code/configuration files remain byte-identical to the submitted archive. Generated reports and audit harnesses are separate from author-code changes.

**Full project gates**

| Command | Independent result | What remains |
| --- | --- | --- |
| `pnpm typecheck` | FAIL, exit 2 | 14 diagnostics: twelve snapshot initialization errors and two duplicate JSX attributes. |
| `pnpm test` | FAIL, exit 1 | 351 passed, 2 failed, 353 total; 62 of 63 test files passed. Both failures are in `meta-coach.test.ts`. |
| `pnpm check` | FAIL, exit 1 | 398 Biome errors across 411 checked files. This is a lint/formatting diagnostic count, not 398 independent functional bugs. |
| `pnpm build` | FAIL, exit 1 | Stops at the first R1 audit because the required predecessor backend baseline is missing. |

To inspect downstream build behavior, I made an isolated diagnostic copy and supplied only the unchanged 1,899-byte predecessor baseline from the previous archive. The complete build then passed, including C5.4/5.5 source 33/33, runtime 16/16, C5 adversarial 23/23 and built-output 24/24 checks. **This does not make the delivered archive buildable or release-qualified.** It establishes that the earlier environment-copy ordering repair works and that narrow build checks still miss the real calculation and review regressions.

**Remaining work, in priority order**

| ID | Priority | Remaining defect or capability gap | Evidence |
| --- | --- | --- | --- |
| R01 | P1 | Calculation trainer crashes before it can freeze a response or start a drill. | Full typecheck and actual browser interaction. |
| R02 | P1 | Valid Stockfish Lite objective scores are rejected as unqualified. Ordinary PGN review cannot complete in this package. | Actual `1. e4 e5 *` review and mounted objective-hook probe. |
| R03 | P1 | The exported package lost the real backend upgrade baseline. | Archive comparison and untouched official build. |
| R04 | P1 | Type, test and lint gates remain red; submitted syntax/focused checks are insufficient. | Four full official gate logs. |
| R05 | P1 | Exposure qualification can become clean again after truncation, import or solution-identity changes. | Direct persistence/import/history probes. |
| R06 | P2 | Outcome tasks still reject verified equivalent solutions; intent mainly changes displayed text. | Rules proof, Stockfish oracle and actual Rc1 rejection. |
| R07 | P2 | Real-game evidence boundaries are incomplete and inconsistent between ingestion paths. | Clearly labelled synthetic-evaluator integration probes and source review. |
| R08 | P2 | PGN result validation still accepts moves after termination and multiple/invalid result markers. | Parser plus legal replay probes. |
| R09 | P2 | Coaching attributes an already unavoidable mate to the player's only legal move. | Actual Stockfish searches and review insight. |
| R10 | P2, capability | Endgame mastery inflation is removed, but measurable mastery is not implemented. | All outputs are hard-coded unknown/null. |
| R11 | P3 | Targeted SEO repairs pass; several other public initial-HTML pages remain thin. | Fresh diagnostic-output crawl. |

**R01 — response snapshot is self-referential**

In `src/frontend/src/components/training/CalculationTrainerV2.tsx`, `captureSnapshot()` initializes `const snapshot` using `snapshot.candidates`, `snapshot.expectedReply`, and four other properties of that same not-yet-initialized variable. This creates twelve TS2448/TS2454 diagnostics and a JavaScript temporal-dead-zone failure.

Reproduction: build a calculation drill with the real bundled engine, fill the response fields, then click a board square or Reveal. Both actions raise `Cannot access 'snapshot' before initialization`. The fields remain editable; no calculation trace or reveal event is produced by the tested actions. The engine successfully generated the drill, so this is a response-capture failure rather than an engine availability problem.

Capture and validate the actual React input state into the declared snapshot types. Verify both a normal first move and Reveal, including field immutability and the resulting evidence. A syntax-only scan cannot detect this failure.

**R02 — provider fallback is confused with unavailable objective evidence**

`isComparableEngineEvaluation()` in `lib/chess/engine-semantics.ts` rejects every evaluation whose `provenance.fallback` is true. The Phase45-to-legacy conversion and objective hook set this flag when a requested stronger mode uses a real Stockfish Lite engine. Consequently, an exact, scored Stockfish result is treated like an unavailable heuristic reply.

The actual standard-position hook result had `source: stockfish`, depth 14, an exact +23cp score, a legal `e2e4` best move, complete supplied history, and `fallback: true`. `qualifiedWhitePerspective()` returned null. The ordinary legal PGN `1. e4 e5 *` displayed “Objective engine analysis is unavailable or unqualified” and offered no player-model save action. Full Stockfish assets are absent, so this affects the provider path available in the submitted package.

Separate a change of requested analysis tier from a failure to obtain objective engine evidence. Preserve explicit Lite/fallback disclosure while accepting its verified exact cp/mate result. Continue rejecting the deterministic move-selection heuristic and genuinely missing/bounded scores. Test the successful Lite path and the failed-worker path together; the latter now behaves correctly.

**R03 — predecessor baseline was dropped from the ZIP**

The previous archive contained `.old/src/backend/dist/backend.most`. The new archive contains the ancestor directories but omits this file and its `dist` directory. Both R1 and deployment-baseline audits require the real predecessor baseline; the delivered build stops before Vite.

Restore the actual unchanged predecessor artifact in the export, preserving its expected hash. A fabricated or empty file would defeat the upgrade check. The diagnostic restoration was isolated and is documented in `source-identity.json`; the audited source was left unchanged.

**R04 — finish the actual official gates**

Besides R01, `EndgameDetailPage.tsx` and `PuzzlesPage.tsx` each supply `alternativeSolutions` twice in one JSX element. These produce the remaining two TypeScript diagnostics.

The two failing Meta-Coach tests now expect null values from fixtures that deliberately contain substantial evidence. The implementation returns a heuristic planning ROI of 45 and a time-budget planning index of 41. The visible UI already calls these heuristic priority indices and distinguishes them from predicted skill/rating gains. Resolve the test/implementation contract deliberately; suppress unsupported measurements while retaining honestly labelled planning heuristics where intended. Do not change assertions merely to obtain a green run.

Finish lint/formatting work and rerun all four official commands on the final exported revision. The build's 33/33 and 16/16 C5.4/5.5 checks cover selected source patterns and pure modules; they do not establish that the React drill or real objective-review flow works.

**R05 — qualification is not durable across retention and import boundaries**

Ordinary navigation is repaired: Reveal Opposition, leave the route, return and solve. The browser records `assisted: true`, `firstAttempt: false`, `blindEligible: false`, and no unassisted endgame success increment. An identical solution under another task alias also preserves exposure.

Three independently reproduced gaps remain in `attempt-ledger.ts` and `portable-coaching-data.ts`:

1. Append 500 unrelated events after a reveal. The bounded ledger evicts the reveal; history returns `revealed: false`, `assisted: false`, and zero attempts.
2. Import a legitimate 500-event history into a browser with one existing local reveal. Restore stores 501 events, but the reader examines only the first 500. The local reveal is still in storage yet no longer affects qualification.
3. Keep the same position but add an equivalent solution or increment task version. Exact solution/version matching returns clean history for a position whose answer has already been exposed.

Retain durable position exposure separately from the bounded detailed event log, and reconcile imported evidence conservatively. A content revision can create a new assessment version without making a previously seen position novel again.

Calculation traces also use the current component's `assistedRef` for `preReveal`, rather than the durable attempt qualification. This remains a source-level concern behind R01: resetting/rebuilding the component can clear that ref. After repairing the crash, verify trace eligibility through remount/rebuild and use the qualified attempt event as the authoritative input.

**R06 — valid mate-in-two alternatives still fail the task**

For `7k/8/6K1/8/8/8/8/6R1 w - - 0 1`, the trainer now accepts Ra1 and Rb1. Rb1 was accepted in the real browser, closing that exact earlier example. The independently searched engine also reports Rc1, Rd1 and Re1 as mate in two. The rules controller verifies each full line: rook to c1/d1/e1, ...Kg8, then rook to c8/d8/e8 is checkmate.

The actual browser still rejects Rc1. `taskIntent="force-mate"` changes the displayed intent but does not change the exact-line acceptance rule. Other intents likewise do not implement a win/draw/technique predicate. The independent benchmark still derives one engine move and grades an exact match as 100 or 0; the calculation board likewise follows one PV even though candidate-quality logic considers more than one root move.

Keep exact matching for explicitly guided recall. For outcome assessment, accept independently verified equivalent continuations or evaluate the stated goal. Include the full equivalent-move set for this small mating example and validate alternatives under legal defensive replies.

**R07 — reachability is a partial filter, not a consistent learning boundary**

The original two-queens/eight-pawns example is now correctly identified as composed/unreachable, and `automatedReviewPgn()` rejects it before requesting a score. However, the manual analysis/save path and `buildReviewLedgerRecord()` do not enforce `replayed.evidenceEligible`; the ledger function accepts that same example when supplied otherwise qualified score fixtures.

There is also a missed necessary constraint: `4k3/8/8/8/8/4B3/PPPPPPPP/2B1K3 w - - 0 1` has White's eight pawns and two bishops on the same square color. Bishops preserve square color, while an extra bishop of that color requires a pawn promotion; all eight pawns remain. This is an inference from the initial position and piece movement/promotion rules, not a demand for a general retrograde solver. The current piece-count-only promotion check marks it plausible and automated review accepts it with the synthetic exact-score evaluator. [FIDE rules, Articles 2 and 3](https://handbook.fide.com/chapter/e012023).

Apply a shared evidence-eligibility check at every real-game ingestion/persistence boundary and add necessary bishop-color promotion accounting. Continue allowing composed positions for board exploration. These integration probes use explicitly synthetic scores; they do not claim that a composed game was saved through the current browser. The real browser's two-queen example was refused by Stockfish as unsupported, and R02 separately blocks ordinary scored review.

**R08 — PGN termination remains permissive in the wrong places**

Nested variations, brace/line comments, escaped tags, attached NAGs, mismatched tag/movetext results and SetUp/FEN consistency are substantially improved. The original nested-RAV input now replays exactly e4, e5, Nf3, Nc6.

Residual probes still accept all of these without a replay error and mark the result evidence-eligible:

- `[Result "*"]` followed by `1. e4 e5 * 2. Nf3 Nc6 *`.
- `[Result "0-1"]` followed by `1. e4 e5 1-0 2. Nf3 Nc6 0-1`.
- `[Result "banana"]` followed by legal movetext without a termination token.

The tokenizer overwrites its result and continues collecting moves after termination. Validate the permitted result values and a single game boundary; reject or explicitly split trailing games rather than combining their moves. The PGN specification requires one concluding termination marker matching the Result tag. [PGN specification, §8.2.6](https://www.saremba.de/chessgml/standards/pgn/pgn-complete.htm#c8.2.6).

**R09 — unavoidable mate is described as a decision failure**

For `8/8/8/8/5q2/6k1/8/7K w - - 0 1`, the rules controller finds only `h1g1`. Real Stockfish searches identify a forced loss before Kg1 and a mating continuation for Black afterward. The review correctly records Kg1 as best with zero centipawn loss, but its confirmed explanation says Kg1 “allowed the opponent a forced mating sequence” and calls it a concrete king-safety failure.

Compare the pre-move and post-move outcome before assigning causality. A player who is already lost and makes the only legal/best defense has not newly allowed mate. Use typed terminal outcomes as well: a synthetic terminal evaluation with nullable legacy `mateIn` still trips the old missed-mate explanation, although current normal adapters supply the compatibility mate value and the actual Move Lab mate case is repaired.

**R10 — conservative endgame output is honest, but mastery remains deferred**

Repeated success no longer manufactures 91/92/100 mastery. The new function returns `mastery: null`, state `unknown` and empty concept evidence for every concept, regardless of supplied mistakes/reviews/progress. Practice successes appear only in a narrative.

This closes the fabrication problem. It does not implement the requested distinct-position, varied-defense, delayed-retention and transfer qualification pathway. Present this capability as unmeasured/deferred until qualified observations can produce a concept-specific result. Repeating one short line must never substitute for that evidence.

**R11 — SEO structure is repaired; content depth and live behavior need separate work**

The fresh diagnostic output contains 345 HTML files, 336 indexable pages and 336 unique sitemap URLs. The independent crawl found zero missing emitted sitemap targets, invalid indexable canonicals, missing H1s, broken local link targets, missing hreflang targets or nonreciprocal hreflang relationships within the checked output. Structured-data JSON parses.

The root and all four language homepages also retain the identical five-member alternate cluster after browser hydration, including reciprocal root `x-default`. The 32 localized hub-locale bodies now differ by topic rather than sharing the old identical content. The targeted raw core pages contain approximately 128 words at `/`, 109 at `/analysis`, 120 at `/openings`, 102 at `/endgames` and 115 at `/chess-rules` using this crawler's whitespace count.

These close the specific F13 and targeted F14 regressions. Other initial-HTML pages still contain little main content: `/games` 13 words, `/learn` 21, `/puzzles` 23, and `/data` 19. Extend useful topic content and direct content-item links to these remaining hubs. Word count is only a screening measurement, not a Google ranking threshold, and whitespace counts are unsuitable for comparing Chinese content depth. Duplicate product-name titles across language versions are also not proof of duplicate main content.

This was a local raw-HTML and browser audit, not an observed Googlebot crawl or indexing certification. Google documents reciprocal localized-page links and a separate JavaScript rendering stage. [Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions) and [JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

**Closure status of the original C5 findings**

| Earlier finding | Current status | Independent conclusion |
| --- | --- | --- |
| F01 — env emitted too late | CLOSED in diagnostic build | Deployment copy now emits env before the C5 output gate. Delivered build remains blocked by R03. |
| F02 — full gates fail | OPEN | All four still fail; the new type errors and missing baseline are regressions. |
| F03 — missing engine yields perfect saved review | CLOSED for tested failure path | Null/unavailable searches now withhold review/save. Valid Lite scores are also rejected: new R02. |
| F04 — reveal/remount regains blind status | PARTIAL | Ordinary remount and same-solution alias fixed; truncation/import/version/solution changes remain R05. |
| F05 — post-reveal calculation evidence | BROKEN / not qualified | Snapshot capture now crashes; durable trace assistance still needs verification after R01. |
| F06 — equivalent solutions rejected | PARTIAL | Added Rb1 and d3 alternatives work; Rc1/Rd1/Re1 and outcome-driven assessment remain R06. |
| F07 — repetition invents endgame mastery | CLOSED as an honesty defect | Fabricated scores removed; actual mastery measurement deferred, R10. |
| F08 — portable export loses exposure keys | PARTIAL | Key round-trip succeeds; a bounded import can still hide existing exposure, R05. |
| F09 — nested PGN fails | CLOSED for original case | Structural nested parsing works; result boundaries still fail, R08. |
| F10 — adapter drops game history | CLOSED for tested contexts | Exact startpos-plus-four-moves command preserved; invalid context falls back to current FEN with incomplete history. |
| F11 — delivered mate is unknown in Move Lab | CLOSED | Real-engine Qg7# case now returns best, loss zero and terminal proposed utility. |
| F12 — readiness labels overstate availability | CLOSED for tested paths | Failed search blocks Quick; real search verifies it; Full/Lc0/Maia/Syzygy are separately unverified/optional. |
| F13 — root alternate reciprocity | CLOSED in built and hydrated output | All five homepage members include the same alternate cluster. |
| F14 — identical hubs / thin targeted core | CLOSED for targeted repairs | Distinct 32 hub bodies and improved five core shells; other thin hubs remain R11. |
| F15 — controller moves after terminal draw | CLOSED | Bare-king dead-position state now remains unchanged after attempted movement. |
| F16 — impossible promotion material accepted as real | PARTIAL | Original example caught; common learning boundary and bishop-color invariant incomplete, R07. |

**Positive chess and product checks retained**

All five perft references passed: start depth 3 = 8,902; Kiwipete depth 2 = 2,039; rook/en-passant depth 3 = 2,812; promotion position depth 2 = 264; pins position depth 2 = 1,486. Pinned en passant, effective en-passant repetition identity, four promotion choices, claimable threefold versus automatic fivefold, terminal dead-position behavior, and mate precedence over the 75-move threshold passed.

The real browser accepted e4 and the bundled engine replied legally with ...Nc6. Undo and New game restored the starting position. The sampled desktop routes and five mobile routes rendered without uncaught errors or horizontal overflow, apart from the separately reproduced calculation errors. All 12 curated puzzle/endgame primary/alternative sets and all 26 opening lines are legal; the 20 instructive model PGNs replay. These checks establish the tested behavior, not an engine Elo rating, universal chess correctness, a large reference corpus or pedagogical mastery.

The reused domain harness records 18/22 checks passing. Its four negative observations are explicitly retained: noncanonical promotion SAN without `=` is an optional import extension; raw legacy `whitePerspective` is not the new qualification function; the nullable terminal compatibility fixture exposes R09's semantic limitation; and pre-existing mate attribution is confirmed by R09's real-engine example. None is silently converted into a green aggregate result.

**Production evidence still required**

After the source blockers are repaired, produce one coherent release-evidence chain for the exact final package: clean full official gates, dependency-backed build, Caffeine backend/interface/upgrade checks against the real predecessor, actual deployed origin and response headers, account/cloud ownership behavior, browser/device performance and accessibility, PWA offline/update boundaries, genuine HTTP 404 behavior, and live canonical/hreflang/robots/sitemap results. The supplied env contract still contains deployment placeholders; its file presence is not a working production backend.

No authenticated Caffeine deployment, live production backend, physical-device run, Search Console indexing state or external provider operation was certified here. Keep the current release decision BLOCK until those required checks are satisfied.

**Recommended next repair scope**

Repair R01/R02 first; restore the actual predecessor artifact; remove duplicate attributes; reconcile the Meta-Coach test contract; complete lint and the full gates. Then make exposure qualification durable, implement outcome-aware assessment, share the real-game evidence boundary, and tighten PGN/mate explanations. Preserve the existing correct missing-score behavior, history reconstruction, honest provider labels and SEO repairs. Extend the independent verification to real React first-interaction and ordinary Lite-backed review flows, not just string-presence or pure-helper checks.

The companion evidence ZIP includes logs, JSON results, browser captures, source identity/diff, and reproduction harnesses. Its README distinguishes the untouched official build from the isolated diagnostic build and actual engines from injected/synthetic evaluators.
