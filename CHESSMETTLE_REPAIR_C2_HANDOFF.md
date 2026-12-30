# ChessMettle Repair C2 — Chess Input & Curriculum Integrity

Built cumulatively on **Repair C1 — Evidence Integrity**.

C1 source ZIP SHA-256:
`88d471fa43e68de09f8f23ce8f4a997bd3077f74d2170de08f5bfd20d9b015a6`

## C2 objective

C1 stopped contaminated or unavailable evidence from becoming player-skill claims. C2 repairs the chess inputs and instructional contracts that feed that evidence. The release principle is simple: malformed positions must not enter analysis/training, legal rules must be represented accurately, and a lesson must not reject a verified equivalent answer merely because it differs from one memorized line.

## Implemented

### 1. Shared strict FEN boundary

Added `src/frontend/src/lib/chess/fen-validation.ts` and routed user/external FEN entry through it across:

- Play/computer FEN loading;
- PGN FEN headers used for analysis;
- Analysis-page FEN mode;
- Phase 45 engine-profile validation;
- training-task validation;
- FEN viewer/editor/validator and FEN-based chess tools;
- Reference Game Explorer and the in-analysis reference panel.

Validation now rejects, before those surfaces use the position:

- wrong field/rank/file structure;
- missing or duplicate kings;
- adjacent kings;
- invalid side/counters;
- pawns stranded on rank 1/8;
- excessive piece/pawn counts;
- castling rights inconsistent with king/rook placement;
- inconsistent or phantom en-passant targets;
- both kings being in check;
- a position where the side that just moved left its own king in check.

`parseFen` remains a lightweight internal parser for trusted generated state; it is no longer the public-validity contract.

### 2. King-capture prohibition

Legal-move generation explicitly excludes moves whose destination contains the opposing king. This protects downstream callers even if an untrusted raw board bypasses the strict FEN boundary.

### 3. Correct draw/dead-position semantics

Game state now carries typed draw reasons and claimable draw conditions.

- threefold repetition: claimable;
- 50 moves by each side without pawn move/capture: claimable;
- fivefold repetition: automatic draw;
- 75 moves by each side without pawn move/capture: automatic draw, after checkmate precedence;
- stalemate and dead-position draws receive distinct reasons;
- same-colour-complex bishop-only dead positions are recognized regardless of which side owns the bishops;
- Play exposes a draw-claim action only to the side to move; the computer takes a valid claim on its own turn;
- result/status UI no longer labels every draw as a fifty-move draw.

This follows the claim/automatic distinction in FIDE Laws of Chess articles 9.2, 9.3 and 9.6. Official reference: https://handbook.fide.com/chapter/E012023

### 4. Curriculum repairs

The audited first puzzle no longer punishes the concrete tactic `Nxe5` in favour of the memorized `Bc4` script. It now trains the loose e5 pawn directly.

Endgame repairs include:

- opposition with a real pawn-ending objective rather than bare kings;
- a Lucena setup where the attacking king blocks immediate promotion and the line actually reaches the fourth-rank bridge;
- a Philidor third-rank defensive structure with both rooks and the pawn present;
- a rook-pawn exercise with an opposing rook;
- a corrected basic rook-mate line.

Every active puzzle/endgame FEN and stored solution line is executed by the C2 runtime gate.

### 5. Equivalent-move grading infrastructure

`PositionTrainer` now supports `alternativeSolutions`: multiple independently verified complete lines can be accepted for the same task.

The trainer:

- validates every supplied solution variant before interaction;
- accepts only a move matching a verified line at the current step;
- locks subsequent autoplay/grading to the selected verified variant;
- keeps task identity/reset state sensitive to the complete solution set;
- preserves C1 reveal/assistance and immutable-attempt evidence rules.

The C2 runtime probes exercise the multi-line matcher with two legal alternative first moves and reject an illegal/unlisted move.

## Validation completed in this environment

- C2 source audit: **22/22 PASS**
- C2 executable adversarial probes: **22/22 PASS**
- C1 source audit retained: **22/22 PASS**
- R1 behavioral smoke retained: **19/19 PASS**
- R1 chess-truth source audit: **32/32 PASS**
- R2 access/UX source audit: **48/48 PASS**
- R3 release-integrity source audit: **42/42 PASS**
- R4 brand/deployment source audit: **54/54 PASS**
- R5 content-trust audit: **276/276 PASS**
- R5 launch source audit: **21/21 PASS**
- Phase 8 source-only gate: **8/8 PASS**
- Phase 4 engine source audit: **15/15 PASS**
- Phase 5 corpus/reference audit: **20/20 PASS**
- Phase 7 search/mobile audit: **143/143 PASS**
- ads configuration audit: **PASS**
- Stockfish asset verification: **PASS**
- C2 pure TypeScript semantic graph: **PASS**
- executable TS/TSX syntax transpilation: **401 files / 0 failures**
- runtime i18n regenerated for all 4 currently published locales.

## Validation not claimed here

This environment has no project `node_modules`, and `pnpm` is not installed. Corepack attempted to resolve pnpm from `registry.npmjs.org` and failed with DNS `EAI_AGAIN`. Therefore this handoff does **not** falsely claim a fresh dependency-backed full Vitest/Biome/Vite production build.

That full-project release qualification remains part of C5. A UserLAnd validation script is included so the dependency-backed checks can be rerun in a connected environment.

## C2 acceptance status

**C2 implementation: COMPLETE.**

**C2 source/runtime qualification: PASS.**

**Whole-product production certification: not claimed; reserved for C5 after connected dependency, browser/device and deployed-runtime gates.**
