import type { AnalyzedMove, MoveQuality } from "@/lib/chess/analysis";
import {
  PIECE_VALUES,
  coordsToSquare,
  findPiece,
  parseFen,
  squareToCoords,
} from "@/lib/chess/fen";
import {
  allLegalMoves,
  applyGameMove,
  createInitialState,
  inCheck,
  toSan,
  uciToMove,
} from "@/lib/chess/game-controller";
import type {
  BoardState,
  Color,
  Piece,
  PieceType,
  Square,
} from "@/lib/chess/types";

export type ReviewPhase = "opening" | "middlegame" | "endgame";
export type ReviewPattern =
  | "missed-mate"
  | "mate-threat"
  | "back-rank-danger"
  | "fork-threat"
  | "pinned-piece"
  | "trapped-piece"
  | "loose-piece"
  | "overloaded-defender"
  | "missed-capture"
  | "premature-queen"
  | "opening-decision"
  | "endgame-technique"
  | "calculation";

export type ReviewConfidence = "confirmed" | "engine-supported";

export interface MoveReviewInsight {
  ply: number;
  san: string;
  mover: Color;
  beforeFen: string;
  afterFen: string;
  quality: MoveQuality;
  lossCp: number;
  phase: ReviewPhase;
  pattern: ReviewPattern;
  patternLabel: string;
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  explanation: string;
  evidence: string[];
  coachCue: string;
  confidence: ReviewConfidence;
  engineLine: string[];
}

export interface PhaseReview {
  phase: ReviewPhase;
  moves: number;
  averageLossCp: number;
  score: number;
}

export interface GameReviewSummary {
  reviewScore: number;
  averageLossCp: number;
  qualityCounts: Record<MoveQuality, number>;
  phaseReviews: PhaseReview[];
  critical: MoveReviewInsight | null;
  insights: MoveReviewInsight[];
}

interface PieceRef {
  square: Square;
  piece: Piece;
}

const PATTERN_LABELS: Record<ReviewPattern, string> = {
  "missed-mate": "Missed forced mate",
  "mate-threat": "Forced mate allowed",
  "back-rank-danger": "Back-rank danger",
  "fork-threat": "Fork allowed",
  "pinned-piece": "Pinned piece",
  "trapped-piece": "Trapped piece",
  "loose-piece": "Hanging / loose piece",
  "overloaded-defender": "Overloaded defender",
  "missed-capture": "Missed tactical capture",
  "premature-queen": "Premature queen move",
  "opening-decision": "Opening decision",
  "endgame-technique": "Endgame technique",
  calculation: "Calculation",
};

function opposite(color: Color): Color {
  return color === "white" ? "black" : "white";
}

function pieceName(type: PieceType): string {
  return (
    {
      p: "pawn",
      n: "knight",
      b: "bishop",
      r: "rook",
      q: "queen",
      k: "king",
    } as const
  )[type];
}

function pieceDescription(ref: PieceRef): string {
  return `${pieceName(ref.piece.type)} on ${ref.square}`;
}

export function reviewPhaseFor(ply: number, fen: string): ReviewPhase {
  if (ply <= 16) return "opening";
  const pieceCount = Object.keys(parseFen(fen).board).length;
  return pieceCount <= 10 ? "endgame" : "middlegame";
}

function scoreFromAverageLoss(averageLossCp: number): number {
  if (!Number.isFinite(averageLossCp) || averageLossCp <= 0) return 100;
  return Math.max(
    1,
    Math.min(100, Math.round(100 * Math.exp(-averageLossCp / 185))),
  );
}

export function bestMoveSan(fen: string, uci: string | null): string | null {
  if (!uci) return null;
  try {
    const state = createInitialState(fen);
    const parsed = parseFen(fen);
    const move = uciToMove(uci);
    if (!move) return null;
    const legal = allLegalMoves(
      state.board,
      state.turn,
      parsed.enPassant,
      parsed.castling,
    );
    if (
      !legal.some(
        (candidate) =>
          candidate.from === move.from &&
          candidate.to === move.to &&
          candidate.promotion === move.promotion,
      )
    ) {
      return null;
    }
    return toSan(state.board, move, parsed.enPassant, legal, parsed.castling);
  } catch {
    return null;
  }
}

function pathIsClear(board: BoardState, from: Square, to: Square): boolean {
  const origin = squareToCoords(from);
  const target = squareToCoords(to);
  const df = target.file - origin.file;
  const dr = target.rank - origin.rank;
  const stepFile = Math.sign(df);
  const stepRank = Math.sign(dr);
  let file = origin.file + stepFile;
  let rank = origin.rank + stepRank;

  while (file !== target.file || rank !== target.rank) {
    if (board[coordsToSquare(file, rank)]) return false;
    file += stepFile;
    rank += stepRank;
  }
  return true;
}

function pieceAttacksSquare(
  board: BoardState,
  from: Square,
  target: Square,
): boolean {
  const piece = board[from];
  if (!piece || from === target) return false;
  const origin = squareToCoords(from);
  const destination = squareToCoords(target);
  const df = destination.file - origin.file;
  const dr = destination.rank - origin.rank;
  const absFile = Math.abs(df);
  const absRank = Math.abs(dr);

  switch (piece.type) {
    case "p":
      return absFile === 1 && dr === (piece.color === "white" ? 1 : -1);
    case "n":
      return (
        (absFile === 1 && absRank === 2) || (absFile === 2 && absRank === 1)
      );
    case "b":
      return absFile === absRank && pathIsClear(board, from, target);
    case "r":
      return (df === 0 || dr === 0) && pathIsClear(board, from, target);
    case "q":
      return (
        (df === 0 || dr === 0 || absFile === absRank) &&
        pathIsClear(board, from, target)
      );
    case "k":
      return Math.max(absFile, absRank) === 1;
  }
  return false;
}

function attackersOfSquare(
  board: BoardState,
  square: Square,
  color: Color,
): PieceRef[] {
  return Object.keys(board)
    .filter(
      (from) =>
        board[from]?.color === color && pieceAttacksSquare(board, from, square),
    )
    .map((from) => ({ square: from, piece: board[from] }));
}

function movedPieceExposure(item: AnalyzedMove): {
  piece: PieceType | null;
  attackers: PieceRef[];
  defenders: PieceRef[];
  legalEscapes: number;
} {
  try {
    const after = parseFen(item.afterFen);
    const piece = after.board[item.move.to];
    if (!piece || piece.color !== item.mover || piece.type === "k") {
      return { piece: null, attackers: [], defenders: [], legalEscapes: 0 };
    }
    const attackers = attackersOfSquare(
      after.board,
      item.move.to,
      opposite(item.mover),
    );
    const defenders = attackersOfSquare(after.board, item.move.to, item.mover);
    const legalEscapes = allLegalMoves(
      after.board,
      item.mover,
      after.enPassant,
      after.castling,
    ).filter((move) => move.from === item.move.to).length;
    return { piece: piece.type, attackers, defenders, legalEscapes };
  } catch {
    return { piece: null, attackers: [], defenders: [], legalEscapes: 0 };
  }
}

function lineDirection(
  from: Square,
  to: Square,
): { df: number; dr: number } | null {
  const a = squareToCoords(from);
  const b = squareToCoords(to);
  const rawFile = b.file - a.file;
  const rawRank = b.rank - a.rank;
  if (
    rawFile !== 0 &&
    rawRank !== 0 &&
    Math.abs(rawFile) !== Math.abs(rawRank)
  ) {
    return null;
  }
  return { df: Math.sign(rawFile), dr: Math.sign(rawRank) };
}

function sliderMatchesDirection(
  type: PieceType,
  df: number,
  dr: number,
): boolean {
  if (type === "q") return true;
  if (df === 0 || dr === 0) return type === "r";
  return type === "b";
}

function movedPiecePin(item: AnalyzedMove): PieceRef | null {
  try {
    const after = parseFen(item.afterFen);
    const moved = after.board[item.move.to];
    if (!moved || moved.color !== item.mover || moved.type === "k") return null;
    const king = findPiece(after.board, item.mover, "k");
    if (!king) return null;
    const direction = lineDirection(king, item.move.to);
    if (!direction || !pathIsClear(after.board, king, item.move.to))
      return null;

    const movedCoords = squareToCoords(item.move.to);
    let file = movedCoords.file + direction.df;
    let rank = movedCoords.rank + direction.dr;
    while (file >= 0 && file <= 7 && rank >= 0 && rank <= 7) {
      const square = coordsToSquare(file, rank);
      const piece = after.board[square];
      if (piece) {
        if (
          piece.color === opposite(item.mover) &&
          sliderMatchesDirection(piece.type, direction.df, direction.dr)
        ) {
          return { square, piece };
        }
        return null;
      }
      file += direction.df;
      rank += direction.dr;
    }
    return null;
  } catch {
    return null;
  }
}

function bestMoveCapturesMaterial(item: AnalyzedMove): {
  captures: boolean;
  piece?: PieceType;
  square?: Square;
} {
  try {
    const best = uciToMove(item.beforeEvaluation?.bestMove ?? "");
    if (!best) return { captures: false };
    const before = parseFen(item.beforeFen);
    const target = before.board[best.to];
    if (!target || target.color === item.mover) return { captures: false };
    return {
      captures: PIECE_VALUES[target.type] >= 3,
      piece: target.type,
      square: best.to,
    };
  } catch {
    return { captures: false };
  }
}

function forkCreatedByBestReply(item: AnalyzedMove): {
  moveSan: string | null;
  targets: PieceRef[];
} | null {
  const bestUci = item.afterEvaluation?.bestMove;
  if (!bestUci) return null;
  try {
    const state = createInitialState(item.afterFen);
    const parsed = parseFen(item.afterFen);
    const best = uciToMove(bestUci);
    if (!best) return null;
    const legal = allLegalMoves(
      parsed.board,
      parsed.turn,
      parsed.enPassant,
      parsed.castling,
    );
    if (
      !legal.some(
        (move) =>
          move.from === best.from &&
          move.to === best.to &&
          move.promotion === best.promotion,
      )
    ) {
      return null;
    }
    const next = applyGameMove(state, best);
    const attacker = next.board[best.to];
    if (!attacker || attacker.color === item.mover) return null;
    const targets = Object.keys(next.board)
      .filter((square) => {
        const target = next.board[square];
        return (
          target.color === item.mover &&
          (target.type === "k" || PIECE_VALUES[target.type] >= 3) &&
          pieceAttacksSquare(next.board, best.to, square)
        );
      })
      .map((square) => ({ square, piece: next.board[square] }));
    if (targets.length < 2) return null;
    return { moveSan: bestMoveSan(item.afterFen, bestUci), targets };
  } catch {
    return null;
  }
}

interface OverloadedDefender {
  defender: PieceRef;
  targets: PieceRef[];
}

function overloadedDefenders(
  board: BoardState,
  color: Color,
): OverloadedDefender[] {
  const opponent = opposite(color);
  const friendly = Object.keys(board)
    .filter((square) => board[square]?.color === color)
    .map((square) => ({ square, piece: board[square] }));
  const valuableTargets = friendly.filter(
    ({ piece }) => piece.type !== "k" && PIECE_VALUES[piece.type] >= 3,
  );
  const defendedBy = new Map<string, PieceRef[]>();

  for (const target of valuableTargets) {
    if (attackersOfSquare(board, target.square, opponent).length === 0)
      continue;
    const defenders = attackersOfSquare(board, target.square, color);
    if (defenders.length !== 1) continue;
    const onlyDefender = defenders[0];
    const list = defendedBy.get(onlyDefender.square) ?? [];
    list.push(target);
    defendedBy.set(onlyDefender.square, list);
  }

  return friendly
    .map((defender) => ({
      defender,
      targets: defendedBy.get(defender.square) ?? [],
    }))
    .filter(({ targets }) => targets.length >= 2);
}

function newlyOverloadedDefender(
  item: AnalyzedMove,
): OverloadedDefender | null {
  try {
    const before = overloadedDefenders(
      parseFen(item.beforeFen).board,
      item.mover,
    );
    const after = overloadedDefenders(
      parseFen(item.afterFen).board,
      item.mover,
    );
    const beforeKeys = new Set(
      before.map(
        ({ defender, targets }) =>
          `${defender.square}:${targets
            .map((target) => target.square)
            .sort()
            .join(",")}`,
      ),
    );
    return (
      after.find(
        ({ defender, targets }) =>
          !beforeKeys.has(
            `${defender.square}:${targets
              .map((target) => target.square)
              .sort()
              .join(",")}`,
          ),
      ) ?? null
    );
  } catch {
    return null;
  }
}

function prematureQueenMove(
  item: AnalyzedMove,
): { undeveloped: string[] } | null {
  if (item.ply > 12) return null;
  try {
    const before = parseFen(item.beforeFen);
    const moved = before.board[item.move.from];
    if (!moved || moved.color !== item.mover || moved.type !== "q") return null;
    const homeSquares =
      item.mover === "white"
        ? ["b1", "c1", "f1", "g1"]
        : ["b8", "c8", "f8", "g8"];
    const undeveloped = homeSquares.filter((square) => {
      const piece = before.board[square];
      return (
        piece?.color === item.mover &&
        (piece.type === "n" || piece.type === "b")
      );
    });
    return undeveloped.length >= 2 ? { undeveloped } : null;
  } catch {
    return null;
  }
}

function backRankDanger(item: AnalyzedMove): {
  checkingMove: string | null;
  kingSquare: Square;
} | null {
  const bestUci = item.afterEvaluation?.bestMove;
  if (!bestUci) return null;
  try {
    const state = createInitialState(item.afterFen);
    const parsed = parseFen(item.afterFen);
    const best = uciToMove(bestUci);
    if (!best) return null;
    const legal = allLegalMoves(
      parsed.board,
      parsed.turn,
      parsed.enPassant,
      parsed.castling,
    );
    if (
      !legal.some(
        (move) =>
          move.from === best.from &&
          move.to === best.to &&
          move.promotion === best.promotion,
      )
    ) {
      return null;
    }
    const next = applyGameMove(state, best);
    if (!inCheck(next.board, item.mover)) return null;
    const king = findPiece(next.board, item.mover, "k");
    if (!king) return null;
    const homeRank = item.mover === "white" ? "1" : "8";
    if (!king.endsWith(homeRank)) return null;
    const nextParsed = parseFen(next.fen);
    const kingEscapes = allLegalMoves(
      next.board,
      item.mover,
      nextParsed.enPassant,
      nextParsed.castling,
    ).filter((move) => move.from === king);
    if (kingEscapes.length > 0) return null;
    return {
      checkingMove: bestMoveSan(item.afterFen, bestUci),
      kingSquare: king,
    };
  } catch {
    return null;
  }
}

function engineEvidence(item: AnalyzedMove, bestSan: string | null): string[] {
  const evidence = [
    `Evaluation loss: ${Math.max(0, Math.round(item.lossCp))}cp (${item.quality}).`,
  ];
  if (bestSan || item.beforeEvaluation?.bestMove) {
    evidence.push(
      `Stockfish preferred ${bestSan ?? item.beforeEvaluation?.bestMove} at depth ${item.beforeEvaluation?.depth ?? "unknown"}.`,
    );
  }
  return evidence;
}

export function insightForMove(item: AnalyzedMove): MoveReviewInsight {
  const phase = reviewPhaseFor(item.ply, item.beforeFen);
  const beforeMate =
    item.beforeEvaluation?.score?.kind === "mate"
      ? item.beforeEvaluation.score.mateIn
      : (item.beforeEvaluation?.mateIn ?? null);
  const afterMate =
    item.afterEvaluation?.score?.kind === "mate"
      ? item.afterEvaluation.score.mateIn
      : (item.afterEvaluation?.mateIn ?? null);
  // Engine mate scores are side-to-move relative. A negative mate score before
  // the player's move means the mover was already in a forced mating net.
  const forcedLossAlreadyPresent = beforeMate !== null && beforeMate < 0;
  const exposure = movedPieceExposure(item);
  const pin = movedPiecePin(item);
  const fork = forkCreatedByBestReply(item);
  const overloaded = newlyOverloadedDefender(item);
  const missedCapture = bestMoveCapturesMaterial(item);
  const earlyQueen = prematureQueenMove(item);
  const backRank = backRankDanger(item);
  const bestUci =
    item.beforeEvaluation?.bestMove ?? item.beforeEvaluation?.pv[0] ?? null;
  const bestSan = bestMoveSan(item.beforeFen, bestUci);
  const loss = `${Math.max(0, Math.round(item.lossCp))} centipawns`;
  const alternative =
    bestSan ?? bestUci ?? "the engine's preferred continuation";

  let pattern: ReviewPattern = "calculation";
  let reason = "";
  let coachCue =
    "Compare your candidate move with the engine line before revealing the continuation.";
  let confidence: ReviewConfidence = "engine-supported";
  const evidence = engineEvidence(item, bestSan);

  if (
    beforeMate !== null &&
    beforeMate > 0 &&
    !(afterMate !== null && afterMate < 0)
  ) {
    pattern = "missed-mate";
    confidence = "confirmed";
    reason = `The position contained a forced mate before ${item.san}, but the move let that forced sequence go.`;
    evidence.push(
      `Before the move, Stockfish reported mate in ${beforeMate} for the moving side.`,
    );
    coachCue =
      "When the opponent king is exposed, calculate checks first until every forcing line is exhausted.";
  } else if (afterMate !== null && afterMate > 0 && forcedLossAlreadyPresent) {
    pattern = "calculation";
    confidence = "confirmed";
    reason = `${item.san} did not create the forced mate: the moving side was already in a forced mating sequence before the move.`;
    evidence.push(
      `Before the move, Stockfish already reported mate in ${Math.abs(beforeMate ?? 0)} against the moving side; after the move the opponent still had a forced mate.`,
    );
    coachCue =
      item.lossCp < 60
        ? "Treat this as an already-forced defensive position, not as a new mistake caused by the move."
        : "Compare defensive resources, but do not attribute the existence of the forced mate to this move alone.";
  } else if (afterMate !== null && afterMate > 0) {
    pattern = "mate-threat";
    confidence = "confirmed";
    reason = `${item.san} allowed the opponent a forced mating sequence that was not already forced before the move.`;
    evidence.push(
      `After the move, Stockfish reported mate in ${afterMate} for the opponent.`,
    );
    coachCue =
      "Before committing, scan every opponent check and mating threat.";
  } else if (backRank && item.lossCp >= 60) {
    pattern = "back-rank-danger";
    confidence = "confirmed";
    reason = `${item.san} allowed ${backRank.checkingMove ?? "the engine's best reply"} to check the king on ${backRank.kingSquare} with no legal king escape square.`;
    evidence.push(
      "The engine's best reply gives check on the back rank; the king has zero legal king moves in the resulting position.",
    );
    coachCue =
      "Create luft or remove the checking lane before the back rank becomes tactically binding.";
  } else if (fork && item.lossCp >= 60) {
    pattern = "fork-threat";
    confidence = "confirmed";
    const targets = fork.targets
      .slice(0, 3)
      .map(pieceDescription)
      .join(" and ");
    reason = `${item.san} allowed ${fork.moveSan ?? "the engine's best reply"} to attack multiple valuable targets at once: ${targets}.`;
    evidence.push(
      `After the engine's best reply, one piece attacks ${fork.targets.length} valuable targets simultaneously.`,
    );
    coachCue =
      "Before moving, inspect forcing replies that attack two pieces—or your king and a piece—at the same time.";
  } else if (pin && item.lossCp >= 60) {
    pattern = "pinned-piece";
    confidence = "confirmed";
    reason = `After ${item.san}, the ${exposure.piece ? pieceName(exposure.piece) : "moved piece"} on ${item.move.to} is pinned to its king by the ${pieceDescription(pin)}.`;
    evidence.push(
      `The moved piece lies on an unobstructed line between its king and the enemy ${pieceDescription(pin)}.`,
    );
    coachCue =
      "Treat a pinned defender as restricted: calculate what becomes loose when it cannot move freely.";
  } else if (
    exposure.piece &&
    PIECE_VALUES[exposure.piece] >= 3 &&
    exposure.attackers.length > 0 &&
    exposure.legalEscapes === 0 &&
    item.lossCp >= 60
  ) {
    pattern = "trapped-piece";
    confidence = "confirmed";
    reason = `After ${item.san}, the ${pieceName(exposure.piece)} on ${item.move.to} is attacked and has no legal move available from that square.`;
    evidence.push(
      `${exposure.attackers.length} opposing piece${exposure.attackers.length === 1 ? " attacks" : "s attack"} ${item.move.to}; the moved piece has zero legal escape moves.`,
    );
    coachCue =
      "Before placing a piece on an advanced square, count both its escape squares and the opponent's forcing attacks.";
  } else if (
    exposure.piece &&
    PIECE_VALUES[exposure.piece] >= 3 &&
    exposure.attackers.length > 0 &&
    exposure.defenders.length === 0 &&
    item.lossCp >= 60
  ) {
    pattern = "loose-piece";
    confidence = "confirmed";
    reason = `After ${item.san}, the ${pieceName(exposure.piece)} on ${item.move.to} is attacked and has no defender. This is a concrete hanging-piece problem.`;
    evidence.push(
      `${exposure.attackers.length} opposing attacker${exposure.attackers.length === 1 ? "" : "s"} can attack ${item.move.to}; zero friendly pieces defend that square.`,
    );
    coachCue =
      "Before releasing a piece, count attackers and defenders on its destination square.";
  } else if (overloaded && item.lossCp >= 60) {
    pattern = "overloaded-defender";
    confidence = "confirmed";
    const targets = overloaded.targets
      .slice(0, 3)
      .map(pieceDescription)
      .join(" and ");
    reason = `After ${item.san}, the ${pieceDescription(overloaded.defender)} becomes the only defender of multiple attacked pieces: ${targets}.`;
    evidence.push(
      `One defender is solely responsible for ${overloaded.targets.length} valuable pieces that are already under attack.`,
    );
    coachCue =
      "When one piece is defending several threats, look for a move that adds a second defender or removes one attack.";
  } else if (missedCapture.captures && item.lossCp >= 60) {
    pattern = "missed-capture";
    confidence = "confirmed";
    reason = `The engine preferred ${alternative}, which immediately captures a ${missedCapture.piece ? pieceName(missedCapture.piece) : "valuable piece"}${missedCapture.square ? ` on ${missedCapture.square}` : ""}.`;
    evidence.push(
      "The engine's preferred move is a legal capture of material worth at least a minor piece.",
    );
    coachCue =
      "Run a forcing-move scan in order: checks, captures, then direct threats.";
  } else if (earlyQueen && item.lossCp >= 60) {
    pattern = "premature-queen";
    confidence = "confirmed";
    reason = `${item.san} moves the queen while ${earlyQueen.undeveloped.length} minor pieces are still on their original squares (${earlyQueen.undeveloped.join(", ")}).`;
    evidence.push(
      `The queen moved by ply ${item.ply} while at least two bishops/knights remained undeveloped on home squares.`,
    );
    coachCue =
      "Finish basic development and king safety before spending extra tempi on the queen unless tactics justify it.";
  } else if (phase === "opening" && item.lossCp >= 60) {
    pattern = "opening-decision";
    reason = `${item.san} caused a ${loss} drop during the opening, but no narrower tactical motif was confirmed. Compare it with ${alternative} and the position's development priorities.`;
    evidence.push(
      "The loss occurred within the first 16 plies; no stronger board-level tactical detector was triggered.",
    );
    coachCue =
      "Prioritize development, central control and king safety, then verify tactics before departing from the position's main demands.";
  } else if (phase === "endgame" && item.lossCp >= 60) {
    pattern = "endgame-technique";
    reason = `This reduced-material position required more precision. ${item.san} lost ${loss}; ${alternative} stayed closer to the engine's preferred path.`;
    evidence.push(
      "The position contained 10 or fewer pieces and no narrower tactical motif was confirmed.",
    );
    coachCue =
      "In reduced material, calculate forcing pawn races, king activity and exchanges all the way to a stable endpoint.";
  } else {
    reason =
      item.lossCp <= 15
        ? `${item.san} stayed within ${loss} of Stockfish's preferred continuation. No concrete mistake motif was confirmed.`
        : `${item.san} lost ${loss}. Stockfish preferred ${alternative}, but the board detectors did not confirm a narrower tactical or structural cause.`;
    evidence.push(
      "ChessMettle did not promote a motif unless the current board state supplied concrete supporting evidence.",
    );
  }

  return {
    ply: item.ply,
    san: item.san,
    mover: item.mover,
    beforeFen: item.beforeFen,
    afterFen: item.afterFen,
    quality: item.quality,
    lossCp: item.lossCp,
    phase,
    pattern,
    patternLabel: PATTERN_LABELS[pattern],
    bestMoveUci: bestUci,
    bestMoveSan: bestSan,
    explanation: reason,
    evidence,
    coachCue,
    confidence,
    engineLine: (item.beforeEvaluation?.pv ?? []).slice(0, 8),
  };
}

export function buildGameReview(
  moves: AnalyzedMove[],
  playerColor?: Color,
): GameReviewSummary {
  const scopedMoves = playerColor
    ? moves.filter((move) => move.mover === playerColor)
    : moves;
  const insights = scopedMoves.map(insightForMove);
  const averageLossCp = scopedMoves.length
    ? scopedMoves.reduce((sum, move) => sum + Math.max(0, move.lossCp), 0) /
      scopedMoves.length
    : 0;
  const qualityCounts: Record<MoveQuality, number> = {
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
  for (const move of scopedMoves) qualityCounts[move.quality] += 1;

  const phases: ReviewPhase[] = ["opening", "middlegame", "endgame"];
  const phaseReviews = phases.map((phase) => {
    const phaseMoves = insights.filter((move) => move.phase === phase);
    const average = phaseMoves.length
      ? phaseMoves.reduce((sum, move) => sum + move.lossCp, 0) /
        phaseMoves.length
      : 0;
    return {
      phase,
      moves: phaseMoves.length,
      averageLossCp: Math.round(average),
      score: phaseMoves.length ? scoreFromAverageLoss(average) : 100,
    };
  });

  const critical =
    insights.reduce<MoveReviewInsight | null>(
      (worst, move) => (!worst || move.lossCp > worst.lossCp ? move : worst),
      null,
    ) ?? null;

  return {
    reviewScore: scoreFromAverageLoss(averageLossCp),
    averageLossCp: Math.round(averageLossCp),
    qualityCounts,
    phaseReviews,
    critical,
    insights,
  };
}
