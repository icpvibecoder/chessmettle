# ChessAnvil Phase 48G — Personal Intelligence Integration

Phase 48G connects the Phase 48 position/opening/puzzle/evaluation corpus to ChessAnvil's existing local intelligence stack. It is an evidence bridge, not a replacement coach, engine, player model, or profile store.

## Privacy boundary

Private player evidence remains local. The existing review ledger now stores a compact decision trace for the reviewed player's own moves only:

- four-field FEN
- played UCI move
- locally reviewed Stockfish best move when available
- centipawn loss
- move quality
- game phase

No player name, account ID, full private game history, training history, or profile object is sent through the corpus-provider interface. Corpus lookups operate on position hash/FEN plus aggregate filters. Phase 48G snapshots explicitly record `uploadedPlayerData: false` and `crossUserProfileSharing: false`.

Older review records without the optional decision trace remain valid; Phase 48G simply has less personal evidence for them.

## Evidence populations

For an indexed private decision, the bridge can request three separate aggregate populations from the shared Phase 48F position graph:

1. all indexed reference games;
2. the player's rating cohort when a rating is available;
3. 2400+ reference games.

Human evidence remains empirical. Stockfish evidence remains a separate layer. A high-frequency move is not automatically good, and a low-frequency move is not automatically bad.

## Classification gates

Phase 48G uses explicit classifications instead of a single good/bad verdict:

- `UNCOMMON_MOVE`
- `STATISTICALLY_UNDERPERFORMING_MOVE`
- `ENGINE_INFERIOR_MOVE`
- `PERSONALLY_UNSUCCESSFUL_MOVE`
- `MISUNDERSTOOD_POSITION`
- `DELIBERATE_VIABLE_ALTERNATIVE`
- `INSUFFICIENT_EVIDENCE`

`UNCOMMON_MOVE` is frequency-only. `STATISTICALLY_UNDERPERFORMING_MOVE` requires enough games for both the move and the alternative continuation pool, a minimum practical score gap, and a z-threshold. `ENGINE_INFERIOR_MOVE` requires local Stockfish-backed centipawn-loss evidence. `DELIBERATE_VIABLE_ALTERNATIVE` is only emitted when the player explicitly marks the move deliberate and the engine-loss guard does not classify it as inferior. Small samples return `INSUFFICIENT_EVIDENCE` rather than a conclusion.

## Training loop

Actionable evidence can produce a deterministic bridge:

weakness detected
→ corpus evidence
→ exact/continuation reference positions
→ matching Phase 48E puzzles
→ representative Phase 48F games
→ curriculum assignment
→ spaced retesting
→ improvement measurement

Improvement measures are local: delayed retest success, recurring-position centipawn loss, future reviewed-game decision score, and transfer to matching Position DNA structures.

## Existing intelligence systems

Phase 48G emits provenance-labelled, sample-gated signals for the existing systems without replacing their internal models:

- Personal Chess Graph
- Chess MRI
- Position DNA
- Digital Twin
- Capability Model
- Repertoire Intelligence
- Meta-Coach
- Personal Curriculum
- Human Calculation Profiler
- Adversarial Sparring
- retention/forgetting
- Conversion/Defense
- Endgame Mastery
- Universal Evidence Graph

These signals are supplemental evidence. Local model scores and Stockfish analysis remain authoritative within their existing roles until independent player outcomes justify changing them.

## Runtime contract

`PersonalIntelligenceCorpusProvider` extends the Phase 48F indexed-position provider. Implementations may be local, same-origin, or externally backed, but the contract accepts only position-level aggregate requests and optional representative-game pages. Missing corpus service returns no personal conclusion and must not break board analysis, Stockfish, saved training, SEO, or private state.

## Validation

Run from the repository root:

```bash
cd src/frontend
tsc -p tsconfig.phase48g-core.json
node scripts/phase48g-personal-intelligence-audit.mjs
cd ../..
./training/phase48g/run-tests.sh
```

The fixture verifies multi-population comparison, all classification categories used by the training loop, small-sample suppression, puzzle/reference-game handoff, spaced retesting, all fourteen intelligence targets, and privacy invariants.
