import {
  PIECE_NAMES,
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
  moveToUci,
  toSan,
} from "@/lib/chess/game-controller";
import type {
  BoardState,
  Color,
  Piece,
  PieceType,
  Square,
} from "@/lib/chess/types";

export interface PiecePressure {
  square: Square;
  piece: Piece;
  attackers: Square[];
  defenders: Square[];
  status: "loose" | "under-defended" | "pressured";
}

export interface PawnStructureReport {
  doubledFiles: string[];
  isolatedPawns: Square[];
  passedPawns: Square[];
}

export interface KingSafetyReport {
  kingSquare: Square | null;
  inCheck: boolean;
  attackedRingSquares: number;
  legalKingMoves: number;
  castlingRights: string;
}

export interface ForcingMove {
  uci: string;
  san: string;
  kind: "check" | "capture" | "promotion";
  captured?: PieceType;
  value: number;
}

export interface PositionIntelligence {
  fen: string;
  turn: Color;
  pieceCount: number;
  material: {
    white: number;
    black: number;
    balance: number;
  };
  centerControl: {
    white: number;
    black: number;
  };
  bishopPair: {
    white: boolean;
    black: boolean;
  };
  openFiles: string[];
  semiOpenFiles: {
    white: string[];
    black: string[];
  };
  loosePieces: PiecePressure[];
  pawnStructure: {
    white: PawnStructureReport;
    black: PawnStructureReport;
  };
  kingSafety: {
    white: KingSafetyReport;
    black: KingSafetyReport;
  };
  forcingMoves: ForcingMove[];
  plans: string[];
  evidence: string[];
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const CENTER: Square[] = ["d4", "e4", "d5", "e5"];

function opposite(color: Color): Color {
  return color === "white" ? "black" : "white";
}

function pathIsClear(board: BoardState, from: Square, to: Square): boolean {
  const start = squareToCoords(from);
  const end = squareToCoords(to);
  const df = Math.sign(end.file - start.file);
  const dr = Math.sign(end.rank - start.rank);
  let file = start.file + df;
  let rank = start.rank + dr;
  while (file !== end.file || rank !== end.rank) {
    if (board[coordsToSquare(file, rank)]) return false;
    file += df;
    rank += dr;
  }
  return true;
}

export function pieceAttacksSquare(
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
  const af = Math.abs(df);
  const ar = Math.abs(dr);
  switch (piece.type) {
    case "p":
      return af === 1 && dr === (piece.color === "white" ? 1 : -1);
    case "n":
      return (af === 1 && ar === 2) || (af === 2 && ar === 1);
    case "b":
      return af === ar && af > 0 && pathIsClear(board, from, target);
    case "r":
      return (
        (df === 0 || dr === 0) &&
        (df !== 0 || dr !== 0) &&
        pathIsClear(board, from, target)
      );
    case "q":
      return (
        (df === 0 || dr === 0 || af === ar) &&
        (df !== 0 || dr !== 0) &&
        pathIsClear(board, from, target)
      );
    case "k":
      return Math.max(af, ar) === 1;
  }
}

export function attackersOfSquare(
  board: BoardState,
  square: Square,
  color: Color,
): Square[] {
  return Object.keys(board).filter(
    (from) =>
      board[from]?.color === color && pieceAttacksSquare(board, from, square),
  );
}

function materialFor(board: BoardState, color: Color): number {
  return Object.values(board)
    .filter((piece) => piece.color === color)
    .reduce((total, piece) => total + PIECE_VALUES[piece.type], 0);
}

function pawnSquares(board: BoardState, color: Color): Square[] {
  return Object.keys(board).filter(
    (square) => board[square]?.color === color && board[square]?.type === "p",
  );
}

function pawnStructure(board: BoardState, color: Color): PawnStructureReport {
  const pawns = pawnSquares(board, color);
  const byFile = new Map<number, Square[]>();
  for (const square of pawns) {
    const { file } = squareToCoords(square);
    const existing = byFile.get(file) ?? [];
    existing.push(square);
    byFile.set(file, existing);
  }
  const doubledFiles = [...byFile.entries()]
    .filter(([, squares]) => squares.length > 1)
    .map(([file]) => FILES[file]);
  const isolatedPawns = pawns.filter((square) => {
    const { file } = squareToCoords(square);
    return !(byFile.get(file - 1)?.length || byFile.get(file + 1)?.length);
  });
  const enemyPawns = pawnSquares(board, opposite(color));
  const passedPawns = pawns.filter((square) => {
    const origin = squareToCoords(square);
    return !enemyPawns.some((enemy) => {
      const target = squareToCoords(enemy);
      if (Math.abs(target.file - origin.file) > 1) return false;
      return color === "white"
        ? target.rank > origin.rank
        : target.rank < origin.rank;
    });
  });
  return { doubledFiles, isolatedPawns, passedPawns };
}

function centerControl(board: BoardState, color: Color): number {
  return CENTER.reduce(
    (total, square) => total + attackersOfSquare(board, square, color).length,
    0,
  );
}

function bishopPair(board: BoardState, color: Color): boolean {
  return (
    Object.values(board).filter(
      (piece) => piece.color === color && piece.type === "b",
    ).length >= 2
  );
}

function fileReport(board: BoardState): {
  openFiles: string[];
  semiOpenFiles: { white: string[]; black: string[] };
} {
  const whitePawns = new Set(
    pawnSquares(board, "white").map((square) => squareToCoords(square).file),
  );
  const blackPawns = new Set(
    pawnSquares(board, "black").map((square) => squareToCoords(square).file),
  );
  const openFiles: string[] = [];
  const semiOpenFiles = { white: [] as string[], black: [] as string[] };
  FILES.forEach((fileName, file) => {
    const hasWhite = whitePawns.has(file);
    const hasBlack = blackPawns.has(file);
    if (!hasWhite && !hasBlack) openFiles.push(fileName);
    else {
      if (!hasWhite && hasBlack) semiOpenFiles.white.push(fileName);
      if (!hasBlack && hasWhite) semiOpenFiles.black.push(fileName);
    }
  });
  return { openFiles, semiOpenFiles };
}

function loosePieces(board: BoardState): PiecePressure[] {
  const result: PiecePressure[] = [];
  for (const square of Object.keys(board)) {
    const piece = board[square];
    if (piece.type === "k") continue;
    const attackers = attackersOfSquare(board, square, opposite(piece.color));
    if (!attackers.length) continue;
    const defenders = attackersOfSquare(board, square, piece.color);
    const status: PiecePressure["status"] =
      defenders.length === 0
        ? "loose"
        : attackers.length > defenders.length
          ? "under-defended"
          : "pressured";
    result.push({ square, piece, attackers, defenders, status });
  }
  return result.sort((a, b) => {
    const statusScore = {
      loose: 3,
      "under-defended": 2,
      pressured: 1,
    } as const;
    return (
      statusScore[b.status] - statusScore[a.status] ||
      PIECE_VALUES[b.piece.type] - PIECE_VALUES[a.piece.type]
    );
  });
}

function kingRing(square: Square): Square[] {
  const { file, rank } = squareToCoords(square);
  const result: Square[] = [];
  for (let df = -1; df <= 1; df += 1) {
    for (let dr = -1; dr <= 1; dr += 1) {
      if (df === 0 && dr === 0) continue;
      const f = file + df;
      const r = rank + dr;
      if (f >= 0 && f <= 7 && r >= 0 && r <= 7)
        result.push(coordsToSquare(f, r));
    }
  }
  return result;
}

function kingSafety(
  board: BoardState,
  color: Color,
  enPassant: string,
  castling: string,
): KingSafetyReport {
  const king = findPiece(board, color, "k");
  if (!king) {
    return {
      kingSquare: null,
      inCheck: false,
      attackedRingSquares: 0,
      legalKingMoves: 0,
      castlingRights: "-",
    };
  }
  const enemy = opposite(color);
  const attackedRingSquares = kingRing(king).filter(
    (square) => attackersOfSquare(board, square, enemy).length > 0,
  ).length;
  const legalKingMoves = allLegalMoves(
    board,
    color,
    enPassant,
    castling,
  ).filter((move) => move.from === king).length;
  const inCheck = attackersOfSquare(board, king, enemy).length > 0;
  const rights =
    color === "white"
      ? [...castling].filter((char) => char === "K" || char === "Q").join("") ||
        "-"
      : [...castling].filter((char) => char === "k" || char === "q").join("") ||
        "-";
  return {
    kingSquare: king,
    inCheck,
    attackedRingSquares,
    legalKingMoves,
    castlingRights: rights,
  };
}

function forcingMoves(fen: string): ForcingMove[] {
  const state = createInitialState(fen);
  const parsed = parseFen(fen);
  const legal = allLegalMoves(
    parsed.board,
    parsed.turn,
    parsed.enPassant,
    parsed.castling,
  );
  const result: ForcingMove[] = [];
  for (const move of legal) {
    const target = parsed.board[move.to];
    const isEnPassant =
      parsed.board[move.from]?.type === "p" &&
      move.to === parsed.enPassant &&
      !target;
    const captured = target?.type ?? (isEnPassant ? "p" : undefined);
    const next = applyGameMove(state, move);
    const givesCheck = Boolean(next.checkSquare);
    if (!givesCheck && !captured && !move.promotion) continue;
    const kind: ForcingMove["kind"] = move.promotion
      ? "promotion"
      : givesCheck
        ? "check"
        : "capture";
    const san = toSan(
      parsed.board,
      move,
      parsed.enPassant,
      legal,
      parsed.castling,
    );
    result.push({
      uci: moveToUci(move),
      san,
      kind,
      captured,
      value:
        (captured ? PIECE_VALUES[captured] : 0) +
        (givesCheck ? 2 : 0) +
        (move.promotion ? 8 : 0),
    });
  }
  return result
    .sort((a, b) => b.value - a.value || a.san.localeCompare(b.san))
    .slice(0, 12);
}

function buildPlans(
  report: Omit<PositionIntelligence, "plans" | "evidence">,
): string[] {
  const plans: string[] = [];
  const side = report.turn;
  const enemy = opposite(side);
  const ownKing = report.kingSafety[side];
  const ownPawns = report.pawnStructure[side];
  const enemyPawns = report.pawnStructure[enemy];
  const sideLabel = side === "white" ? "White" : "Black";

  if (ownKing.inCheck)
    plans.push(
      `${sideLabel} must answer the current check before considering slower plans.`,
    );
  if (
    report.loosePieces.some(
      (item) => item.piece.color === side && item.status === "loose",
    )
  ) {
    plans.push(
      `${sideLabel} has an attacked undefended piece; resolve that tactical liability first.`,
    );
  }
  if (ownPawns.passedPawns.length) {
    plans.push(
      `${sideLabel} can build play around the passed pawn${ownPawns.passedPawns.length > 1 ? "s" : ""} on ${ownPawns.passedPawns.join(", ")}.`,
    );
  }
  if (enemyPawns.isolatedPawns.length) {
    plans.push(
      `Pressure the opponent's isolated pawn${enemyPawns.isolatedPawns.length > 1 ? "s" : ""} on ${enemyPawns.isolatedPawns.join(", ")}.`,
    );
  }
  if (report.openFiles.length) {
    plans.push(
      `The ${report.openFiles.join(", ")}-file${report.openFiles.length > 1 ? "s are" : " is"} open; rooks can use ${report.openFiles.length > 1 ? "them" : "it"} as an entry lane.`,
    );
  }
  if (report.bishopPair[side])
    plans.push(
      `${sideLabel} has the bishop pair; preserve open diagonals when it does not conflict with tactical needs.`,
    );
  const centerDelta = report.centerControl[side] - report.centerControl[enemy];
  if (centerDelta < 0)
    plans.push(
      `${sideLabel} currently controls fewer of the four central squares; challenge the center before launching a wing plan.`,
    );
  if (!plans.length)
    plans.push(
      "No forcing structural plan dominates the board; compare concrete candidate moves before committing.",
    );
  return plans.slice(0, 5);
}

function buildEvidence(
  report: Omit<PositionIntelligence, "plans" | "evidence">,
): string[] {
  const evidence: string[] = [];
  const material = report.material.balance;
  if (material !== 0)
    evidence.push(
      `Material balance is ${material > 0 ? "+" : ""}${material} pawn${Math.abs(material) === 1 ? "" : "s"} from White's perspective.`,
    );
  else evidence.push("Material is level by standard piece values.");
  if (report.loosePieces.length) {
    const first = report.loosePieces[0];
    evidence.push(
      `${PIECE_NAMES[first.piece.type]} on ${first.square} is ${first.status.replace("-", " ")} (${first.attackers.length} attacker${first.attackers.length === 1 ? "" : "s"}, ${first.defenders.length} defender${first.defenders.length === 1 ? "" : "s"}).`,
    );
  }
  if (report.forcingMoves.length)
    evidence.push(
      `${report.forcingMoves.length} forcing move${report.forcingMoves.length === 1 ? "" : "s"} (checks, captures or promotions) are available to the side to move.`,
    );
  if (report.openFiles.length)
    evidence.push(
      `Open file${report.openFiles.length === 1 ? "" : "s"}: ${report.openFiles.join(", ")}.`,
    );
  return evidence.slice(0, 6);
}

export function analyzePosition(fen: string): PositionIntelligence {
  const parsed = parseFen(fen);
  const material = {
    white: materialFor(parsed.board, "white"),
    black: materialFor(parsed.board, "black"),
    balance: 0,
  };
  material.balance = material.white - material.black;
  const files = fileReport(parsed.board);
  const base: Omit<PositionIntelligence, "plans" | "evidence"> = {
    fen,
    turn: parsed.turn,
    pieceCount: Object.keys(parsed.board).length,
    material,
    centerControl: {
      white: centerControl(parsed.board, "white"),
      black: centerControl(parsed.board, "black"),
    },
    bishopPair: {
      white: bishopPair(parsed.board, "white"),
      black: bishopPair(parsed.board, "black"),
    },
    openFiles: files.openFiles,
    semiOpenFiles: files.semiOpenFiles,
    loosePieces: loosePieces(parsed.board),
    pawnStructure: {
      white: pawnStructure(parsed.board, "white"),
      black: pawnStructure(parsed.board, "black"),
    },
    kingSafety: {
      white: kingSafety(
        parsed.board,
        "white",
        parsed.enPassant,
        parsed.castling,
      ),
      black: kingSafety(
        parsed.board,
        "black",
        parsed.enPassant,
        parsed.castling,
      ),
    },
    forcingMoves: forcingMoves(fen),
  };
  return {
    ...base,
    plans: buildPlans(base),
    evidence: buildEvidence(base),
  };
}
