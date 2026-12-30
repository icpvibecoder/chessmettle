# ChessMettle Repair Phase 5 — Product Trust & Launch Qualification Handoff

## Baseline
Built cumulatively on `chessmettle-repair-r4-rebrand-deployment-certification-source-ready.zip`. R1–R4 repairs, the ChessMettle rebrand, Phase 45 engine architecture and Phase 48 corpus architecture are preserved.

## What R5 repairs

### 1. Educational correctness becomes a build gate
- Added validation metadata to the worked-learning layer.
- Expanded the priority Learn set so all 20 upgraded lessons now have a concrete worked example, an explicit common error and a practice task.
- Added `repair-r5-content-trust-audit.cjs` to validate every published tactic example, endgame solution, model-study PGN, opening main line and priority worked lesson against the real ChessMettle rules engine.
- Added official Vitest coverage for the same content trust contract.
- Updated the editorial policy/methodology to distinguish automated legality verification from human strategic/editorial judgment.

### 2. SEO intent cleanup
- `/play/computer` is explicitly the interactive product surface (`Play chess vs computer — interactive board`).
- Localized `product.play` pages are positioned as the play → review → training guide/handoff, avoiding an identical English title/intent with the interactive route.
- The registry remains authoritative and runtime locale data is regenerated from it.
- No new indexable URLs were added. The public inventory remains 336 URLs.

### 3. Support workflow and launch gate
- Contact reports can use a deliberately configured `VITE_SUPPORT_EMAIL` or HTTPS `VITE_SUPPORT_URL`.
- Preview builds without a delivery destination no longer imply delivery: the report is copied/downloaded locally instead.
- R5 launch certification blocks until a monitored support destination is configured.

### 4. Real-device performance evidence
- Added session-only Core Web Vitals instrumentation for LCP, INP and CLS plus ChessMettle-specific first completed task and local-engine readiness timings.
- No developer dashboard or implementation guide is exposed in the normal player UI. Operators read the snapshot through `window.__CHESSMETTLE_PERFORMANCE_EVIDENCE__()` on a deployed draft.
- The device-evidence gate requires at least three physical/mobile samples and applies the current Core Web Vitals good thresholds: LCP <= 2500 ms, INP <= 200 ms and CLS <= 0.1 at p75.
- First-task and engine-ready timings are recorded as product evidence, not represented as Google ranking thresholds.

### 5. Bundle evidence is now release-specific
- `performance-budget.mjs` no longer writes a stale fixed date.
- Reports include generated timestamp, source identity, raw and gzip sizes and an explicit warning that a bundle budget is not Core Web Vitals certification.

### 6. Launch qualification remains evidence-based
- Full engines and large corpus claims remain governed by their existing qualification gates.
- Production corpus remains unclaimed until actually mounted and validated.
- Premium remains non-purchasable until real capabilities/pricing are deliberately enabled.
- Service-worker cache version bumped to R5 so content/brand changes do not leave stale R4 assets active.

## Source validation completed here
- R5 content trust: 272/272 PASS.
- R5 launch/source audit: 21/21 PASS.
- R1 truth audit: 32/32 PASS.
- R2 access/UX audit: 48/48 PASS.
- R3 release-integrity audit: 42/42 PASS.
- R4 brand/deployment audit: 54/54 PASS.
- R1 behavioral suite: 19/19 PASS.
- Intelligence Phase 2: 39/39 PASS.
- Activation/native polish Phase 3: 96/96 PASS.
- Engine Phase 4: 15/15 PASS (full runtime assets still separately qualified).
- Corpus/reference Phase 5: 20/20 PASS (production corpus still not certified).
- Search/mobile: 143/143 PASS.
- Multilingual SEO: 4 published locales / 96 localized URLs / 24 semantic clusters PASS.
- Phase 8 final source guard: 8/8 PASS / 336 public URLs.
- TypeScript/TSX parser: 398 files / 0 parse errors.
- Backend diff from R4: empty.
- `.old` backend diff from R4: empty.
- Stable baseline SHA-256 unchanged: `4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c`.

## Still required before production sign-off
These are deliberately not fabricated by the source package:
1. Configure a monitored `VITE_SUPPORT_EMAIL` or HTTPS `VITE_SUPPORT_URL`.
2. Run the R3 dependency refresh in connected UserLAnd and clear/triage current high/critical advisories.
3. Run official Biome, TypeScript, Vitest and production Caffeine build/check on the exact final dependency tree.
4. Run authoritative Candid parity and stable-state upgrade rehearsal.
5. Deploy an exact draft and pass `CHESSMETTLE_REPAIR_R5_LIVE_AUDIT.sh`.
6. Capture at least three physical-phone performance sessions and pass `repair-r5-device-evidence-audit.mjs --required`.
7. Verify Internet Identity principal continuity on the intended deployment origin before any domain/derivation change.
8. Do not enable claims/monetization for unqualified full engines or corpus tiers.

## Status
`R5_SOURCE_REPAIRED / FINAL_CONNECTED_AND_DEVICE_EVIDENCE_PENDING / PRODUCTION_BLOCKED`
