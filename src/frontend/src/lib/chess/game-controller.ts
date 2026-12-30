/**
 * Game controller — a self-contained chess rules engine. It owns legal move
 * generation, check/checkmate/stalemate detection, castling, en passant,
 * promotion, and SAN rendering. The UI never mutates a board directly; it asks
 * the controller for legal moves and applies the resulting `GameState`.
 *
 * Kept dependency-free so it can run on the main thread for the human's moves
 * and inside the engine worker for search.
 */

import {
  PIECE_NAMES,
  START_FEN,
  coordsToSquare,
  findPiece,
  isLightSquare,
  parseFen,
  serializeFen,
  squareToCoords,
} from "@/lib/chess/fen";
import type {
  BoardState,
  Color,
  DrawClaimReason,
  GameState,
  GameStatus,
  Move,
  MoveRecord,
  Piece,
  PieceType,
  Square,
} from "@/lib/chess/types";

const KNIGHT_DELTAS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;

const KING_DELTAS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
] as const;

const BISHOP_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

const ROOK_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

function inBounds(file: number, rank: number): boolean {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8;
}

function opposite(color: Color): Color {
  return color === "white" ? "black" : "white";
}

/** Deep-copy a board so move generation never mutates the caller's state. */
function cloneBoard(board: BoardState): BoardState {
  const next: BoardState = {};
  for (const square of Object.keys(board)) {
    next[square] = { ...board[square] };
  }
  return next;
}

/** Pseudo-legal moves for the piece on `from`, ignoring king safety. */
function pseudoMoves(
  board: BoardState,
  from: Square,
  enPassant: string,
  castling = "-",
): Move[] {
  const piece = board[from];
  if (!piece) return [];
  const { file, rank } = squareToCoords(from);
  const moves: Move[] = [];

  const push = (toFile: number, toRank: number, promotion?: PieceType) => {
    if (!inBounds(toFile, toRank)) return;
    const to = coordsToSquare(toFile, toRank);
    const target = board[to];
    if (target && target.color === piece.color) return;
    moves.push(promotion ? { from, to, promotion } : { from, to });
  };

  const slide = (dirs: readonly (readonly [number, number])[]) => {
    for (const [df, dr] of dirs) {
      let f = file + df;
      let r = rank + dr;
      while (inBounds(f, r)) {
        const to = coordsToSquare(f, r);
        const target = board[to];
        if (target) {
          if (target.color !== piece.color) moves.push({ from, to });
          break;
        }
        moves.push({ from, to });
        f += df;
        r += dr;
      }
    }
  };

  switch (piece.type) {
    case "p": {
      const dir = piece.color === "white" ? 1 : -1;
      const startRank = piece.color === "white" ? 1 : 6;
      const promoRank = piece.color === "white" ? 7 : 0;
      const oneRank = rank + dir;
      if (inBounds(file, oneRank) && !board[coordsToSquare(file, oneRank)]) {
        const to = coordsToSquare(file, oneRank);
        if (oneRank === promoRank) {
          for (const promo of ["q", "r", "b", "n"] as PieceType[]) {
            moves.push({ from, to, promotion: promo });
          }
        } else {
          moves.push({ from, to });
        }
        if (rank === startRank) {
          const twoRank = rank + dir * 2;
          if (!board[coordsToSquare(file, twoRank)]) {
            moves.push({ from, to: coordsToSquare(file, twoRank) });
          }
        }
      }
      for (const df of [-1, 1]) {
        const cf = file + df;
        const cr = rank + dir;
        if (!inBounds(cf, cr)) continue;
        const to = coordsToSquare(cf, cr);
        const target = board[to];
        if (target && target.color !== piece.color) {
          if (cr === promoRank) {
            for (const promo of ["q", "r", "b", "n"] as PieceType[]) {
              moves.push({ from, to, promotion: promo });
            }
          } else {
            moves.push({ from, to });
          }
        } else if (!target && to === enPassant) {
          moves.push({ from, to });
        }
      }
      break;
    }
    case "n":
      for (const [df, dr] of KNIGHT_DELTAS) push(file + df, rank + dr);
      break;
    case "b":
      slide(BISHOP_DIRS);
      break;
    case "r":
      slide(ROOK_DIRS);
      break;
    case "q":
      slide([...BISHOP_DIRS, ...ROOK_DIRS]);
      break;
    case "k": {
      for (const [df, dr] of KING_DELTAS) push(file + df, rank + dr);
      addCastlingMoves(board, from, piece.color, castling, moves);
      break;
    }
  }

  return moves;
}

/**
 * Append legal castling destinations for the king on `from`. A castle is
 * offered only when the matching right is present, the king and rook are on
 * their home squares, the squares between them are empty, and the king is not
 * in check, does not pass through an attacked square, and does not land on one.
 */
function addCastlingMoves(
  board: BoardState,
  from: Square,
  color: Color,
  castling: string,
  moves: Move[],
): void {
  const homeRank = color === "white" ? 0 : 7;
  const kingHome = coordsToSquare(4, homeRank);
  if (from !== kingHome) return;

  const rights = castling === "-" ? "" : castling;
  const kingSide = color === "white" ? "K" : "k";
  const queenSide = color === "white" ? "Q" : "q";
  const enemy = opposite(color);

  const canCastle = (
    right: string,
    rookFile: number,
    emptyFiles: number[],
    safeFiles: number[],
  ) => {
    if (!rights.includes(right)) return;
    const rookSquare = coordsToSquare(rookFile, homeRank);
    const rook = board[rookSquare];
    if (!rook || rook.type !== "r" || rook.color !== color) return;
    if (emptyFiles.some((f) => board[coordsToSquare(f, homeRank)])) return;
    if (
      safeFiles.some((f) =>
        isAttacked(board, coordsToSquare(f, homeRank), enemy),
      )
    )
      return;
    moves.push({
      from,
      to: coordsToSquare(safeFiles[safeFiles.length - 1], homeRank),
    });
  };

  // Kingside: f and g empty; e, f, g not attacked.
  canCastle(kingSide, 7, [5, 6], [4, 5, 6]);
  // Queenside: b, c, d empty; e, d, c not attacked (b may be attacked).
  canCastle(queenSide, 0, [1, 2, 3], [4, 3, 2]);
}

/** Apply a move to a board, returning the new board and metadata. */
function applyMove(
  board: BoardState,
  move: Move,
  enPassant: string,
): { board: BoardState; captured: Piece | null; castleRook: Move | null } {
  const next = cloneBoard(board);
  const piece = next[move.from];
  const captured = next[move.to] ?? null;
  let castleRook: Move | null = null;

  delete next[move.from];

  // En passant capture removes the pawn behind the destination square.
  if (piece.type === "p" && move.to === enPassant && !captured) {
    const { file, rank } = squareToCoords(move.to);
    const capturedRank = piece.color === "white" ? rank - 1 : rank + 1;
    const capturedSquare = coordsToSquare(file, capturedRank);
    delete next[capturedSquare];
  }

  next[move.to] = move.promotion
    ? { color: piece.color, type: move.promotion }
    : { ...piece };

  // Castling moves the rook alongside the king.
  if (piece.type === "k") {
    const { file } = squareToCoords(move.from);
    const { file: toFile } = squareToCoords(move.to);
    if (Math.abs(toFile - file) === 2) {
      const rank = squareToCoords(move.from).rank;
      const rookFrom = coordsToSquare(toFile > file ? 7 : 0, rank);
      const rookTo = coordsToSquare(toFile > file ? 5 : 3, rank);
      const rook = next[rookFrom];
      if (rook) {
        delete next[rookFrom];
        next[rookTo] = rook;
        castleRook = { from: rookFrom, to: rookTo };
      }
    }
  }

  return { board: next, captured, castleRook };
}

/**
 * Is `square` attacked by any piece of `byColor`?
 *
 * Pawns are handled directly rather than through `pseudoMoves`: a pawn attacks
 * its two forward diagonals whether or not a piece occupies them, and
 * `pseudoMoves` only emits a diagonal when there is a target. Castling safety
 * checks probe empty squares (f/g/d/c), so relying on `pseudoMoves` would treat
 * a square covered only by an enemy pawn as safe.
 */
function isAttacked(
  board: BoardState,
  square: Square,
  byColor: Color,
): boolean {
  const target = squareToCoords(square);
  for (const from of Object.keys(board)) {
    const piece = board[from];
    if (piece.color !== byColor) continue;

    if (piece.type === "p") {
      const origin = squareToCoords(from);
      const dir = piece.color === "white" ? 1 : -1;
      if (
        target.rank === origin.rank + dir &&
        Math.abs(target.file - origin.file) === 1
      ) {
        return true;
      }
      continue;
    }

    const moves = pseudoMoves(board, from, "-");
    if (moves.some((move) => move.to === square)) return true;
  }
  return false;
}

function kingSquare(board: BoardState, color: Color): Square | null {
  return findPiece(board, color, "k");
}

export function inCheck(board: BoardState, color: Color): boolean {
  const king = kingSquare(board, color);
  if (!king) return false;
  return isAttacked(board, king, opposite(color));
}

/**
 * Repetition key for a position. FIDE position identity includes an en-passant
 * target only when the side to move can actually make a legal en-passant
 * capture. A merely serialized target (including a pinned pawn that cannot
 * legally capture) must not split otherwise identical positions.
 */
export function repetitionKey(fen: string): string {
  const parsed = parseFen(fen);
  let effectiveEnPassant = "-";
  if (parsed.enPassant !== "-") {
    const hasLegalEnPassant = allLegalMoves(
      parsed.board,
      parsed.turn,
      parsed.enPassant,
      parsed.castling,
    ).some(
      (move) =>
        move.to === parsed.enPassant &&
        parsed.board[move.from]?.type === "p" &&
        !parsed.board[move.to],
    );
    if (hasLegalEnPassant) effectiveEnPassant = parsed.enPassant;
  }
  const [placement, turn, castling] = fen.trim().split(/\s+/);
  return `${placement} ${turn} ${castling} ${effectiveEnPassant}`;
}

/**
 * Dead-position detection: neither side has enough material to deliver mate.
 * Covers king vs king, king + minor vs king, and king + bishop vs king +
 * bishop with both bishops on the same colour complex.
 */
export function isDeadPosition(board: BoardState): boolean {
  const nonKings: { square: Square; piece: Piece }[] = [];
  for (const square of Object.keys(board)) {
    const piece = board[square];
    if (piece.type !== "k") nonKings.push({ square, piece });
  }

  if (nonKings.length === 0) return true;
  if (nonKings.length === 1) {
    const type = nonKings[0].piece.type;
    return type === "b" || type === "n";
  }
  // Any number of bishops confined to one colour complex cannot ever mate.
  if (nonKings.every(({ piece }) => piece.type === "b")) {
    return nonKings.every(
      ({ square }) =>
        isLightSquare(square) === isLightSquare(nonKings[0].square),
    );
  }
  return false;
}

/** Legal moves for the piece on `from`, filtered for king safety. */
export function legalMovesFrom(
  board: BoardState,
  from: Square,
  enPassant = "-",
  castling = "-",
): Move[] {
  const piece = board[from];
  if (!piece) return [];
  return pseudoMoves(board, from, enPassant, castling).filter((move) => {
    // Kings are attacked/checkmated, never captured. Keep pseudoMoves suitable
    // for attack-map calculation but remove king captures from legal play.
    if (board[move.to]?.type === "k") return false;
    const { board: next } = applyMove(board, move, enPassant);
    return !inCheck(next, piece.color);
  });
}

/** All legal moves for the side to move. */
export function allLegalMoves(
  board: BoardState,
  color: Color,
  enPassant = "-",
  castling = "-",
): Move[] {
  const moves: Move[] = [];
  for (const from of Object.keys(board)) {
    if (board[from].color !== color) continue;
    moves.push(...legalMovesFrom(board, from, enPassant, castling));
  }
  return moves;
}

/** Castling rights string after a move touches a king or rook. */
function updateCastling(
  castling: string,
  move: Move,
  piece: Piece,
  captured: Piece | null,
): string {
  let rights = castling === "-" ? "" : castling;
  const strip = (chars: string) => {
    for (const char of chars) rights = rights.replace(char, "");
  };

  if (piece.type === "k") {
    strip(piece.color === "white" ? "KQ" : "kq");
  }
  if (piece.type === "r") {
    if (move.from === "a1") strip("Q");
    if (move.from === "h1") strip("K");
    if (move.from === "a8") strip("q");
    if (move.from === "h8") strip("k");
  }
  if (captured?.type === "r") {
    if (move.to === "a1") strip("Q");
    if (move.to === "h1") strip("K");
    if (move.to === "a8") strip("q");
    if (move.to === "h8") strip("k");
  }
  return rights || "-";
}

/** Render a move as SAN against the position before it was played. */
export function toSan(
  board: BoardState,
  move: Move,
  enPassant: string,
  legal: Move[],
  castling = "-",
): string {
  const piece = board[move.from];
  if (!piece) return "";

  const isCastle =
    piece.type === "k" &&
    Math.abs(squareToCoords(move.to).file - squareToCoords(move.from).file) ===
      2;
  if (isCastle) {
    const san = squareToCoords(move.to).file === 6 ? "O-O" : "O-O-O";
    return san + checkSuffix(board, move, enPassant, castling);
  }

  const target = board[move.to];
  const isCapture =
    Boolean(target) || (piece.type === "p" && move.to === enPassant);
  let san = "";

  if (piece.type === "p") {
    if (isCapture) san += `${move.from[0]}x`;
    san += move.to;
    if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
  } else {
    san += piece.type.toUpperCase();
    // Disambiguate when another identical piece can reach the same square.
    const rivals = legal.filter(
      (candidate) =>
        candidate.to === move.to &&
        candidate.from !== move.from &&
        board[candidate.from]?.type === piece.type &&
        board[candidate.from]?.color === piece.color,
    );
    if (rivals.length > 0) {
      const sameFile = rivals.some((rival) => rival.from[0] === move.from[0]);
      const sameRank = rivals.some((rival) => rival.from[1] === move.from[1]);
      if (!sameFile) san += move.from[0];
      else if (!sameRank) san += move.from[1];
      else san += move.from;
    }
    if (isCapture) san += "x";
    san += move.to;
  }

  return san + checkSuffix(board, move, enPassant, castling);
}

function checkSuffix(
  board: BoardState,
  move: Move,
  enPassant: string,
  castling = "-",
): string {
  const piece = board[move.from];
  if (!piece) return "";
  const { board: next, captured } = applyMove(board, move, enPassant);
  const opponent = opposite(piece.color);
  if (!inCheck(next, opponent)) return "";
  const nextCastling = updateCastling(castling, move, piece, captured);
  const replies = allLegalMoves(next, opponent, "-", nextCastling);
  return replies.length === 0 ? "#" : "+";
}

/** Build the initial game state from the standard starting position. */
export function createInitialState(fen: string = START_FEN): GameState {
  const parsed = parseFen(fen);
  const legal = allLegalMoves(
    parsed.board,
    parsed.turn,
    parsed.enPassant,
    parsed.castling,
  );
  const checked = inCheck(parsed.board, parsed.turn);
  const king = checked ? kingSquare(parsed.board, parsed.turn) : null;
  const serialized = serializeFen(parsed);

  let status: GameStatus = "idle";
  let result: GameState["result"] = "ongoing";
  let drawReason: GameState["drawReason"] = null;
  let drawClaims: DrawClaimReason[] =
    parsed.halfmoveClock >= 100 ? ["fifty-move"] : [];
  if (legal.length === 0) {
    if (checked) {
      status = "checkmate";
      result = opposite(parsed.turn);
      drawClaims = [];
    } else {
      status = "stalemate";
      result = "draw";
      drawReason = "stalemate";
      drawClaims = [];
    }
  } else if (isDeadPosition(parsed.board)) {
    status = "draw";
    result = "draw";
    drawReason = "dead-position";
    drawClaims = [];
  } else if (parsed.halfmoveClock >= 150) {
    status = "draw";
    result = "draw";
    drawReason = "seventy-five-move";
    drawClaims = [];
  } else if (checked) {
    status = "check";
  }

  return {
    fen: serialized,
    board: parsed.board,
    turn: parsed.turn,
    status,
    result,
    drawReason,
    drawClaims,
    history: [],
    halfmoveClock: parsed.halfmoveClock,
    fullmoveNumber: parsed.fullmoveNumber,
    checkSquare: king,
    lastMove: null,
    positionCounts: { [repetitionKey(serialized)]: 1 },
  };
}

/** Apply a legal move and return the next immutable game state. */
export function applyGameMove(state: GameState, move: Move): GameState {
  if (
    state.status === "checkmate" ||
    state.status === "stalemate" ||
    state.status === "draw" ||
    state.status === "resigned"
  )
    return state;
  const parsed = parseFen(state.fen);
  const legal = allLegalMoves(
    parsed.board,
    parsed.turn,
    parsed.enPassant,
    parsed.castling,
  );
  const isLegal = legal.some(
    (candidate) =>
      candidate.from === move.from &&
      candidate.to === move.to &&
      (candidate.promotion ?? null) === (move.promotion ?? null),
  );
  if (!isLegal) return state;

  const piece = parsed.board[move.from];
  const san = toSan(
    parsed.board,
    move,
    parsed.enPassant,
    legal,
    parsed.castling,
  );
  const { board: nextBoard, captured } = applyMove(
    parsed.board,
    move,
    parsed.enPassant,
  );

  const nextTurn = opposite(parsed.turn);
  const castling = updateCastling(parsed.castling, move, piece, captured);

  // En passant target is only set after a two-square pawn advance.
  let enPassant = "-";
  if (piece.type === "p") {
    const fromRank = squareToCoords(move.from).rank;
    const toRank = squareToCoords(move.to).rank;
    if (Math.abs(toRank - fromRank) === 2) {
      const midRank = (fromRank + toRank) / 2;
      enPassant = coordsToSquare(squareToCoords(move.to).file, midRank);
    }
  }

  const halfmoveClock =
    piece.type === "p" || captured ? 0 : parsed.halfmoveClock + 1;
  const fullmoveNumber =
    parsed.turn === "black" ? parsed.fullmoveNumber + 1 : parsed.fullmoveNumber;

  const nextFen = serializeFen({
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassant,
    halfmoveClock,
    fullmoveNumber,
  });

  const key = repetitionKey(nextFen);
  const positionCounts: Record<string, number> = {
    ...(state.positionCounts ?? {}),
    [key]: (state.positionCounts?.[key] ?? 0) + 1,
  };

  const replies = allLegalMoves(nextBoard, nextTurn, enPassant, castling);
  const checked = inCheck(nextBoard, nextTurn);
  const king = checked ? kingSquare(nextBoard, nextTurn) : null;

  let status: GameStatus = "playing";
  let result: GameState["result"] = "ongoing";
  let drawReason: GameState["drawReason"] = null;
  const drawClaims: DrawClaimReason[] = [];
  if (halfmoveClock >= 100) drawClaims.push("fifty-move");
  if (positionCounts[key] >= 3) drawClaims.push("threefold-repetition");
  if (replies.length === 0) {
    if (checked) {
      status = "checkmate";
      result = parsed.turn;
      drawClaims.length = 0;
    } else {
      status = "stalemate";
      result = "draw";
      drawReason = "stalemate";
      drawClaims.length = 0;
    }
  } else if (isDeadPosition(nextBoard)) {
    status = "draw";
    result = "draw";
    drawReason = "dead-position";
    drawClaims.length = 0;
  } else if (positionCounts[key] >= 5) {
    status = "draw";
    result = "draw";
    drawReason = "fivefold-repetition";
    drawClaims.length = 0;
  } else if (halfmoveClock >= 150) {
    status = "draw";
    result = "draw";
    drawReason = "seventy-five-move";
    drawClaims.length = 0;
  } else if (checked) {
    status = "check";
  }

  // The captured piece is recorded directly from the applied move so the
  // material tray never has to infer it from a later position. En passant
  // captures leave the destination square empty, so they are handled here.
  let capturedType: PieceType | undefined;
  if (captured) {
    capturedType = captured.type;
  } else if (piece.type === "p" && move.to === parsed.enPassant) {
    capturedType = "p";
  }

  const record: MoveRecord = {
    moveNumber: parsed.fullmoveNumber,
    color: parsed.turn,
    san,
    from: move.from,
    to: move.to,
    promotion: move.promotion,
    captured: capturedType,
    fen: nextFen,
  };

  return {
    fen: nextFen,
    board: nextBoard,
    turn: nextTurn,
    status,
    result,
    drawReason,
    drawClaims,
    history: [...state.history, record],
    halfmoveClock,
    fullmoveNumber,
    checkSquare: king,
    lastMove: { from: move.from, to: move.to, promotion: move.promotion },
    positionCounts,
  };
}

/** Claim an already-present threefold or fifty-move draw condition. */
export function claimDraw(
  state: GameState,
  reason?: DrawClaimReason,
): GameState {
  const claims = state.drawClaims ?? [];
  if (state.result !== "ongoing" || claims.length === 0) return state;
  const selected = reason ?? claims[0];
  if (!claims.includes(selected)) return state;
  return {
    ...state,
    status: "draw",
    result: "draw",
    drawReason:
      selected === "threefold-repetition"
        ? "claimed-threefold"
        : "claimed-fifty-move",
    drawClaims: [],
  };
}

/** Convert a UCI move string (e.g. `e2e4`, `e7e8q`) into a `Move`. */
export function uciToMove(uci: string): Move | null {
  if (uci.length < 4) return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promo = uci.slice(4, 5);
  const promotion = promo ? (promo.toLowerCase() as PieceType) : undefined;
  return { from, to, promotion };
}

/** Convert a `Move` into UCI notation. */
export function moveToUci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

/** Human-readable description of a square, e.g. "e4". */
export function describeSquare(square: Square): string {
  return square;
}

/** Human-readable piece name for announcements. */
export function describePiece(piece: Piece): string {
  return `${piece.color === "white" ? "White" : "Black"} ${PIECE_NAMES[piece.type]}`;
}

export { isLightSquare, opposite };
