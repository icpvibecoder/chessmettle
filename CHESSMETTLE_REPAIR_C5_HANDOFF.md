# ChessMettle Repair C5 — Release Qualification Handoff

## Baseline
C5 extends the completed C4 Learning Science & Coaching Qualification package. C1 evidence integrity, C2 chess/curriculum correctness, C3 engine semantics and C4 learning-science qualification remain cumulative and are regression-gated.

## C5 purpose
C5 is a release gate, not a feature phase. Its job is to prevent a source-ready archive, stale `dist/`, historical PASS file, missing provider, or untested device/browser path from being mistaken for a production-certified ChessMettle release.

## Release blockers repaired in source

### 1. Real TypeScript blocker repaired
`mistakePatternCounts()` widened the stored `ReviewPattern` union to `string`, leaving `adaptive-training.ts` incompatible with its `focusPattern` contract. C5 preserves `StoredMistake["pattern"]` through aggregation. A focused strict semantic TypeScript check now passes.

### 2. C4 nullability now survives downstream consumers
C4 correctly made unsupported coaching measurements nullable. Several downstream intelligence modules still assumed those values were numbers. C5 repairs those consumers instead of using non-null assertions:
- unknown calculation dimensions are omitted from Player Representation estimates;
- Digital Twin candidate-risk logic requires qualified numeric calculation dimensions;
- Predictive Weakness does not create candidate-entropy claims from an unknown candidate-generation score;
- Meta-Coach scenario rescaling preserves null expected/retention/transfer forecasts;
- Meta-Coach Omega gets an explicit `generalizationQualified` contract;
- review-ledger records now capture qualified conversion and defensive opportunity denominators for new evidence;
- competitive-intelligence reconstruction uses explicit unknown wording when qualified calculation evidence is absent.

### 3. Production host scanning repaired
The former build check could reject harmless emitted prose containing `preview.` or `staging`. C5 scans URL/host-shaped values instead. Real Caffeine draft, localhost, loopback, staging, preview, temp/local and ngrok endpoints still block production output.

### 4. Test isolation hardened
The shared Vitest setup now re-establishes a valid `matchMedia` implementation after each test if a suite restored or reset mocks. Responsive route/component tests can no longer be poisoned by earlier mock lifecycle behavior.

### 5. Release evidence consolidated
C5 adds:
- `repair-c5-release-source-audit.mjs`
- `repair-c5-adversarial-probes.cjs`
- `repair-c5-built-audit.mjs`
- `repair-c5-operator-evidence-audit.mjs`
- `repair-c5-release-status.mjs`
- `CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE_TEMPLATE.json`
- `CHESSMETTLE_REPAIR_C5_VALIDATE_USERLAND.sh`

The ordinary frontend build now runs the C5 source/adversarial gate before Vite and the C5 built-output audit after the emitted performance/security/deployment checks.

### 6. Deployed evidence is fail-closed
Production certification additionally requires:
- a fresh dependency-backed install, typecheck, Vitest suite, Biome check and Vite build;
- physical mobile performance evidence;
- final HTTPS origin live PWA/404 checks;
- Android + desktop Chromium + non-Chromium browser evidence;
- Internet Identity sign-in, anonymous rejection, cloud snapshot round-trip, deletion and cross-principal isolation;
- keyboard/focus/reduced-motion/screen-reader smoke evidence;
- PWA install/offline/update recovery;
- live Quick worker, cancellation recovery and terminal-state handling;
- local persistence and portable export/import round trips;
- working support-delivery path;
- honest corpus/provider qualification.

## Adversarial validation completed here
- C5 source audit: **32/32 PASS**
- C5 adversarial probes: **16/16 PASS**
- C5 dependency-free domain semantic TypeScript check: **PASS**
- Executable TS/TSX syntax sweep: **404 / 404 parse without syntax error**
- C1: **22/22 PASS**
- C2: **22/22 source + 22/22 runtime PASS**
- C3: **30/30 source + 29/29 runtime PASS**
- C4: **24/24 source + 8/8 runtime PASS**
- R1: **32/32 source + 19/19 behavior PASS**
- R2: **48/48 PASS**
- R3: **42/42 PASS**
- R4: **54/54 PASS**
- R5: **276/276 content + 21/21 launch PASS**
- Phase 8 source: **8/8 PASS**
- engine activation: **15/15 PASS**
- corpus/reference: **20/20 PASS**
- search/mobile: **143/143 PASS**
- ads config, Stockfish assets, source security and backend deployment baseline: **PASS**
- production-claim manifest: **PASS fail-closed** (`qualifiedTier=NONE`; 100M/production corpus/Deep/Maximum claims remain false)

## What is not certified here
The environment cannot obtain pnpm because DNS resolution for `registry.npmjs.org` fails with `EAI_AGAIN`. Therefore a fresh dependency-backed `pnpm typecheck`, Vitest, Biome and Vite build could not be executed here. There is also no supplied final deployed origin, physical-device dataset or completed operator evidence.

Consequently the release status is deliberately:

**`SOURCE_QUALIFIED_PRODUCTION_PENDING`**

This is not a production PASS. Run `./CHESSMETTLE_REPAIR_C5_VALIDATE_USERLAND.sh` in a connected environment with the final origin and required evidence files. The script fails closed and writes production certification only when every gate passes.
