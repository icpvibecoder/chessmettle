# ChessAnvil Repair Phase 3 — Release Integrity, Security & Portability Handoff

**Baseline:** cumulative Repair R2 source, itself built on R1 + Feature Phases 1–5.  
**Status:** `R3_SOURCE_REPAIRED / CONNECTED_DEPENDENCY_GATES_PENDING / R4_DEPLOYMENT_CERTIFICATION_PENDING / PRODUCTION_BLOCKED`.

Repair R3 does not add another product feature phase. It closes the release-integrity findings from the independent audit while preserving the repaired chess truth, mobile/accessibility layer, multilingual routing, Phase 45 engine architecture, Phase 48 corpus architecture, Caffeine/ICP structure and real `.old` upgrade baseline.

## 1. TypeScript blocker repaired

`AdaptiveTrainingPlan.focusPattern.pattern` now uses the real stored mistake/review-pattern union rather than a generic `string`. This directly removes the three audited `TS2345` call-site mismatch causes in Training.

A parser-only source pass currently reads **396 TS/TSX files with 0 syntax errors**. A dependency-backed `pnpm typecheck` still belongs to the connected UserLAnd gate because this build container does not have the project type packages installed.

## 2. Official Vitest environment repaired

The shared unchanged-intent test setup now installs the two browser/app behaviors missing from the audited official suite:

- `window.matchMedia` with legacy and modern listener methods for responsive hooks/components.
- BigInt JSON serialization matching the app runtime behavior.

The official command remains `vitest run --environment jsdom`; R3 does not weaken or replace the test command.

New official regression coverage was added for:

- `matchMedia` availability;
- BigInt JSON serialization;
- actual Lite fallback engine provenance;
- versioned portable coaching-data round trip;
- unknown-key rejection;
- atomic rollback on failed restore.

The R1 official regression file remains in the suite and continues to cover Fool's Mate, terminal mate/stalemate, effective en-passant repetition, 50-move adjudication, insufficient material, opening ambiguity, selected-player evidence, evidence-store versioning and teaching-position legality.

## 3. Biome blockers repaired at source level

The specific non-format diagnostics from the independent audit were repaired, including:

- type-only import in `DeepAnalysisPanel`;
- unnecessary/missing hook dependencies;
- Contact form label/control association;
- semantic `<output>` status element;
- global `Map` shadowing;
- array-index React keys;
- invalid regex character class;
- unused variables/parameters/template literal;
- `Number.NaN`;
- `for...of` in SEO cleanup.

The current container cannot execute Biome because neither pnpm nor the project dependencies/Biome binary are installed and npm DNS is unavailable. Therefore R3 does **not** claim the final formatter/import-order lane is certified here. The connected validator runs `pnpm --dir src/frontend fix` first, then requires the unchanged `pnpm check` command to pass with zero diagnostics.

## 4. Engine provenance repaired

When Deep/Maximum fails and objective analysis actually comes from Stockfish 19 Lite:

- `providerId` is `stockfish-19-lite`;
- engine name is `Stockfish 19 Lite`;
- actual mode is `quick`;
- actual reached depth is reported from the Lite evaluation;
- the requested Deep/Maximum tier remains visible as `modeRequested`;
- the failed full-provider reason is kept as fallback metadata rather than replacing the actual provider identity.

The Analysis UI consumes runtime provenance rather than a hard-coded “depth 9” description.

## 5. Anonymous analytics hardened without a stable-state migration

`recordProductMetric` remains public/anonymous by design, but the server now owns the allowed dimensions:

- locale is allowlisted to the published locales or collapsed to `other`;
- entry is validated **against the event type**, so valid-looking but impossible event/entry combinations collapse to `other`;
- ordinary events cannot carry a cohort dimension;
- activation cohorts must equal the current UTC day;
- D7 cohorts are accepted only for days 7–13;
- D30 cohorts are accepted only for days 30–36;
- every metric bucket has a hard count ceiling;
- the existing global row ceiling and retention pruning remain.

No new stable actor field was added. No Candid method/signature changed. No R3 migration was added. The real `.old/src/backend/dist/backend.most` is unchanged from R2.

## 6. Portable coaching evidence export/import

A versioned local envelope `chessanvil.coaching-export.v1` now covers the bounded personal evidence graph that the intentionally smaller cloud snapshot omits, including current/legacy mistake and review stores, calculation traces, training progress/history, repertoire, Player Intelligence/representation state, Meta-Coach policy history, OTB/tournament evidence and training experiments.

Safety boundaries:

- exact storage-key allowlist;
- per-entry and total export-size limits;
- timestamp/schema validation;
- unknown keys rejected;
- restore writes are atomic with best-effort rollback on failure;
- analytics, identity/security state, provider configuration and transient PGN/FEN inputs are excluded;
- export/import is local and does **not** silently expand cloud-sync scope.

The panel is available both before and after Internet Identity sign-in so local-only users can protect their coaching history too.

## 7. Critical/high dependency triage

Unused dependency paths were removed rather than upgraded blindly:

- `react-use` → removes the audited `js-cookie` path;
- `react-quill-new` → removes the audited Quill/`lodash-es` path;
- unused `recharts` + dead chart wrapper → removes the audited `lodash` chart path;
- unused root `sharp` removed.

Remaining critical/high tooling/runtime packages are documented in `CHESSANVIL_REPAIR_R3_DEPENDENCY_TRIAGE.md` with reachability and remediation requirements.

Because this container cannot reach npm, R3 does not invent package-integrity hashes or pretend the lockfile already contains versions it could not install. The connected refresh script upgrades Vite/Vitest/PostCSS, applies narrow same-line security overrides for Seroval/Nano ID/Browserslist, regenerates/prunes the lockfile, runs `pnpm audit --json`, and fails on every untriaged critical/high item. `braces@3.0.3` is the one documented high residual that currently has no published patched version and is limited here to developer-controlled build/watch glob inputs.

## 8. Preserved cumulative product

R3 keeps:

- R1 chess-truth/evidence repairs;
- R2 board/mobile/accessibility/localization repairs;
- Feature Phase 1 site-wide mobile compression;
- Phase 2 Intelligence discovery;
- Phase 3 activation/PWA/native polish;
- Phase 4 honest Quick/Deep/Maximum engine architecture;
- Phase 5 Reference Explorer/corpus runtime and user-facing developer-text cleanup;
- 336 public sitemap URLs and registry-driven multilingual architecture;
- Phase 48 bulk-corpus separation and production qualification guards;
- current backend API/stable schema and real `.old` baseline.

Historical source guards that depended on superseded English-only copy were updated to assert the current localized implementation rather than obsolete literal strings; their behavioral intent was not weakened.

## Source validation completed here

- Repair R1 source audit: **32/32 PASS**
- Repair R2 source audit: **48/48 PASS**
- Repair R3 source audit: **42/42 PASS**
- R1 direct behavioral smoke: **19/19 PASS**
- Phase 1 release-integrity source gate: PASS, **336 URLs**
- Phase 2 Intelligence discovery: **39/39 PASS** after updating its guard to the current localized UI contract
- Native activation: **241/241 PASS** after updating its shell-locale guard to the current R2 locale resolver
- Phase 3 activation/native polish: **96/96 PASS**
- Product metrics source audit: PASS
- Monetization: **24/24 PASS**
- Phase 4 engine source audit: **15/15 PASS** (full assets remain a separate runtime qualification)
- Phase 5 corpus/reference: **20/20 PASS** after updating its player-copy guard to the localized registry
- Search/mobile: **143/143 PASS**
- Multilingual SEO source audit: PASS
- Phase 48D scale fixtures: PASS
- Phase 48E evidence fixtures: PASS
- Phase 48F position/evidence fixtures: PASS
- Phase 48H storage runtime via its compile/run harness: PASS
- TypeScript/TSX parser: **396 files / 0 parse errors**
- `.old` backend baseline SHA-256 unchanged: `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`

## Required connected gates before R3 can be called release-clean

Run `CHESSANVIL_REPAIR_R3_VALIDATE_USERLAND.sh`. It intentionally performs the missing operations in a connected environment:

1. refresh/prune critical/high dependency paths using pnpm;
2. current `pnpm audit` + R3 triage gate;
3. Biome write normalization, then unchanged `pnpm check`;
4. unchanged `pnpm typecheck`;
5. complete official `pnpm test`;
6. production build and built-output/security gates;
7. Phase 48 runtime regressions;
8. `caffeine check --fix`;
9. rerun typecheck/check/test/build after any Caffeine repair;
10. authoritative Candid/deployment parity where the toolchain supplies the generated backend DID.

R4 remains responsible for the actual Caffeine upgrade rehearsal, identity continuity, private-route refresh behavior, deployed headers/PWA behavior and physical-device deployment certification.
