# ChessAnvil Phases 40–44 Handoff

## Base

This source package extends `chessanvil-phase37-39-source-ready.zip` and deliberately preserves the Phase 37–39 protected baseline.

## Added capability layers

### Phase 40 — Chess World Model

- Deterministic, bounded position-state modelling.
- Human/practical overlays remain distinct from engine authority.
- Future Map supports 2–5 important branches with uncertainty, critical transitions, practical difficulty and player-specific risk.
- Board-only branches are labeled as such and are never presented as objective move rankings.

### Phase 41 — Autonomous Training Lab

- Hypothesis → intervention → observation → transfer/retention → result loop.
- Versioned, bounded local experiment persistence.
- Evidence-strength classifications prevent weak samples from being presented as strong causal findings.
- Curriculum adjustments are reversible suggestions; the layer does not silently rewrite protected curriculum state.
- Plateau language is restricted to chess-training signals, not health or psychological diagnosis.

### Phase 42 — Player Representation Model

- One shared computational representation of chess capabilities, trends, evidence density, recency and confidence.
- Combines existing Capability Model, PlayerOS, calculation, retention, transfer and Digital Twin evidence.
- Historical snapshots are bounded and retained instead of overwriting the past.
- It is explicitly not an LLM and does not infer off-board personality or psychology.

### Phase 43 — Competitive Simulation & Tournament Intelligence

- Opponent profile built only from user-supplied/available chess evidence.
- Deterministic Synthetic Opponent approximates observed tendencies; it does not claim to predict a human mind or future choice.
- Preparation/readiness signals are planning aids, not match-outcome predictions.
- Tournament sessions and round summaries use bounded local storage.

### Phase 44 — Intelligence OS

- Coordinates the existing/new intelligence modules without replacing them.
- Maintains competing hypotheses and counterevidence.
- Recommendations include evidence, confidence, measurement criteria and fallback action.
- Decision Trace exposes Evidence → Interpretation → Hypothesis → Recommendation → Expected Signal.
- Prediction calibration and self-audit reduce false certainty and surface stale/thin/conflicting evidence.

## New private product surface

`/intelligence` exposes the five layers through one progressive-disclosure Intelligence Center. It is `noindex` and linked from the existing app shell without changing the protected Phase 37–39 header/navigation files.

## Guardrail status

- No existing Phase 37–39 protected file was edited.
- All 90 Phase 37–39 protected hashes pass.
- Backend/canister code was not changed.
- Existing Stockfish/WASM/UCI code was not changed.
- Existing Internet Identity, RBAC, entitlement, analytics, privacy and cloud-snapshot code was not changed.
- No required external LLM, AI API, external API, WebSocket, XHR or fetch dependency was introduced by Phase 40–44 source.
- New persistence is versioned, bounded and device-local.
- New private derived/player/opponent/training state is not silently added to existing cloud snapshots.
- Existing tests were not edited because `AGENTS.md` assigns test files to the tester.
- Existing Free/Premium entitlement behavior is preserved; this pass does not add billing or artificial paywall degradation.

## Local source validation already completed

The source package has passed:

- Phase 40–44 static source audit.
- Existing Phase 37–39 source audit.
- SHA-256 verification of all 90 Phase 37–39 protected files.
- Focused TypeScript compile of the five new non-React intelligence libraries using the project compiler settings with external package types omitted.
- TypeScript syntax/module-graph parse of the new Intelligence Center/page/route integration.

The current build environment does not contain the project's installed pnpm dependencies or Caffeine CLI, so dependency-backed full typecheck, Biome, Vitest, Vite production build, `caffeine check`, and `caffeine build` must be run in UserLAnd before deployment.

## UserLAnd release command

From the extracted project root:

```bash
chmod +x PHASE40_44_VALIDATE_USERLAND.sh
./PHASE40_44_VALIDATE_USERLAND.sh
```

The validator uses `caffeine install` if dependencies are missing and then executes the complete source, typecheck, lint, regression, production-build, security, Caffeine and protected-hash gates. Only upload the generated `$HOME/chessanvil-phase40-44-validated.zip` after all gates pass.
