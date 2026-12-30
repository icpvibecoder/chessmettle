# ChessAnvil Phase 33 — Meta-Coach / Learning Optimization Engine

Phase 33 is implemented as an optimization layer above Phases 1–32. It does not replace the existing chess engine, evidence graph, capability model, curriculum, training, SEO or persistence systems.

## Implemented optimization systems

- Active-learning diagnostic selection based on model uncertainty and information value.
- Causal weakness chains with explicit falsifiers and intervention tests.
- Curriculum simulation across focused, balanced and transfer-heavy strategies.
- Multi-horizon scoring for today, 7-day, 30-day and 90-day effects.
- Learning debt, bottleneck and improvement-cascade scoring.
- Personal dependency/root-cause candidates derived from existing capability/calculation evidence.
- Mastery stability, context/generalization, estimated knowledge half-life and maintenance cadence.
- Error persistence and intervention escalation instead of indefinite drill repetition.
- Training-method ensembles and strategy switching when prior evidence is flat/regressing.
- Persistent local learning-policy version support; no cloud sync is added.
- Self-audit, contradiction detection, uncertainty map and evidence freshness weighting.
- Personal-baseline orientation; no official rating prediction.
- Micro-skill decomposition/recomposition support and scenario planning.
- Session ordering, difficulty, follow-up and return cadence are selected deterministically.
- Player override is preserved; recommendations are advisory.

## Guardrails

- No AI/LLM integration.
- No new external API dependency.
- No WebSocket multiplayer dependency.
- No new fetch/XHR/WebSocket path in Phase 33 code.
- No backend schema or migration changes.
- Existing Phase 1–32 source files are preserved except the minimum TrainingPage integration surface.
- Phase 33 remains inside the private `/training` workspace; no new public SEO route is introduced.
- Existing SEO/canonical/404 architecture is unchanged.
- Learning-policy history uses bounded localStorage only and is not added to cloud snapshots.

## Extreme-extension coverage map

- 33AA–AC: active diagnostic selection, root-cause hypotheses, falsifiers and intervention-effect measurement.
- 33AD–AE: curriculum simulation plus today/7d/30d/90d multi-horizon scoring.
- 33AF–AI: learning debt, personal prerequisite/root-cause signals, cascade potential and critical bottleneck ranking.
- 33AJ–AM: internal performance ceiling, mastery stability, context robustness and novelty-stress diagnostics.
- 33AN–AQ: adversarial diagnostics, confidence challenge, error persistence and escalation ladder.
- 33AR–AU: method ensembles, strategy switching, personal learning policy and bounded local policy-version history.
- 33AV–AZ: self-audit, contradictions, uncertainty map, evidence freshness and personal baseline orientation.
- 33BA–BC: micro-skill decomposition/recomposition support and cross-domain leverage/cascade scoring.
- 33BD–BI: session composition, warm-up/ending, explanation dosage, hint/autonomy reduction and independent application.
- 33BJ–BN: robustness testing, regression warnings, maintenance, anti-overtraining and diversity floors.
- 33BO–BQ: goal weighting/conflict handling and deterministic training-scenario comparisons.
- 33BR–BV: path compression/expansion, personal concept difficulty, half-life estimates and generalization.
- 33BW–BZ: exception/failure-condition stress testing, compound weaknesses and evidence-backed high-leverage habits.

The implementation remains advisory: the player may override any curriculum or method recommendation.
