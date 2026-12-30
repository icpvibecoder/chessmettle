# Phase 7A engine-native coaching update

This revision strengthens Game Review 2.0 without introducing an LLM, remote chess-analysis API, new dependency, route expansion, backend schema change, or migration change.

## What changed

- Stockfish 19 remains the authority for move quality, best continuation, centipawn loss and mate detection.
- ChessAnvil now layers deterministic board detectors over Stockfish evidence for:
  - forced mate missed / forced mate allowed;
  - back-rank danger;
  - forks created by the engine's best reply;
  - absolute pins to the king;
  - trapped pieces;
  - attacked, undefended loose pieces;
  - newly overloaded sole defenders;
  - missed captures of valuable material;
  - premature queen movement while minor pieces remain undeveloped;
  - opening/endgame fallback explanations when no narrower motif is proven.
- Every review insight now exposes:
  - `evidence[]` — concrete facts supporting the explanation;
  - `confidence` — `confirmed` for board-proven motifs or `engine-supported` for broader explanations;
  - `coachCue` — a deterministic training instruction tied to the detected issue.
- The analysis UI shows a "Why ChessAnvil believes this" evidence panel before the engine PV.
- The fallback explanation explicitly says when no narrower motif was confirmed. This is an anti-hallucination requirement, not just UI copy.
- The Phase 7B mistake-library import allowlist was extended so the richer 7A motifs remain intact when saved locally.

## Guardrails retained

- No OpenAI/Anthropic/remote LLM execution.
- No remote executable chess code.
- No change to Stockfish 19 lite-single JS/WASM assets.
- No change to the public 197-route SEO surface or eight child sitemaps.
- No change to Caffeine manifests, Motoko backend, stable schema, migration history, `.old` baseline, package manifests or lockfile.
- Mistake positions remain device-local; the cloud snapshot privacy envelope is unchanged.
