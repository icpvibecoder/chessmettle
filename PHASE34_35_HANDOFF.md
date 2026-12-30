# ChessAnvil — Phases 34 + 35 Handoff

## Status

Source integration complete on top of Phase 33 EXTREME + Omega.

No new public/indexable route was added. Both phases live inside the existing private `/training` workspace and local tournament-prep workflow.

## Phase 34 — PlayerOS + Causal Learning Intelligence

Implemented:

- Personal Chess Operating System (`PlayerOSModel`)
  - decision latency / critical-vs-ordinary clock ratio
  - confidence calibration
  - calculation-collapse risk
  - risk tolerance
  - clock management
  - conversion / defensive resilience
  - memory stability
  - adaptation readiness
- Position Genome
  - tactical density
  - candidate entropy
  - strategic horizon
  - transformation probability
  - evaluation fragility
  - error sensitivity
  - personal + practical difficulty
- Error Genome
  - cause
  - trigger
  - context
  - recurrence probability
  - prevention rule
- Mistake Precursor Detection
- Causal Improvement Engine
  - expected vs observed immediate / transfer / delayed effect
  - causal confidence and evidence
- Counterfactual Training Simulator
  - 7 / 30 / 90-day paths
  - expected gain / retention / transfer / fatigue / regret
- Personal Skill Transfer Graph
- Forgetting Forecast
- Training Dose Optimizer
- Evidence Reliability Layer
- Chess Experiment Engine
- Personal Chess Research Lab

## Phase 35 — Competitive Intelligence + Adversarial Performance

Implemented:

- Tournament Performance Twin
  - training strength vs competitive execution
  - pressure stability
  - opening-surprise resilience
  - late-game resilience
- Opponent DNA from user-supplied local PGNs only
  - opening predictability
  - repertoire breadth
  - observed sample score
  - color balance
  - explicit unknown/evidence-limited traits
- Matchup Engine
  - complexity target
  - opening priority
  - exchange policy
  - clock policy
  - tactical policy
  - endgame policy
  - exploit / avoid plan
- Decision Process Reconstruction
- Human-vs-Engine Divergence Map
- Practical Difficulty Engine
- Adaptive Sparring Personality targeting
- Curriculum Adversary
- Competitive Transfer Verification
- Tournament game-plan generation through the upgraded Tournament Prep panel

## Guardrails preserved

- no external AI / LLM dependency
- no required external API dependency
- no WebSocket multiplayer dependency
- Stockfish/WASM untouched
- local-first/private derived intelligence
- Internet Identity / backend schema untouched
- no cloud persistence of derived PlayerOS/Opponent DNA/research models
- no new public SEO routes
- existing 240-route public SEO surface preserved
- existing research/dataset/backlink infrastructure preserved
- CaffeineAI/ICP project structure preserved
- Phase 33 EXTREME + Omega extended, not replaced

## New files

- `src/frontend/src/lib/training/player-os.ts`
- `src/frontend/src/lib/training/causal-learning.ts`
- `src/frontend/src/lib/preparation/competitive-intelligence.ts`
- `src/frontend/src/components/training/PlayerLearningLabPanel.tsx`
- `src/frontend/src/components/training/CompetitiveIntelligencePanel.tsx`
- `src/frontend/src/__tests__/phase34-35.test.ts`
- `src/frontend/scripts/phase34-35-audit.mjs`
- `src/frontend/tsconfig.phase34-35.json`

## Modified integration files

- `src/frontend/src/pages/TrainingPage.tsx`
- `src/frontend/src/components/preparation/TournamentPrepPanel.tsx`

The build also carries forward the lint/test timeout fixes established during the final Phase 33 EXTREME + Omega UserLAnd validation.
