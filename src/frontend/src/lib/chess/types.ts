/**
 * Core chess domain types shared by the board, the engine adapter, the game
 * controller, and the persistence layer. Deliberately dependency-free so the
 * same shapes can back future analysis and puzzle surfaces.
 */

export type Color = "white" | "black";

/** A player's color preference: a concrete side or a random assignment. */
export type ColorChoice = Color | "random";

export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

/** A piece as it appears on a square, e.g. `{ color: "white", type: "n" }`. */
export interface Piece {
  color: Color;
  type: PieceType;
}

/** A square in algebraic form, e.g. `"e4"`. */
export type Square = string;

/** Board state keyed by algebraic square. */
export type BoardState = Record<Square, Piece>;

export interface Move {
  /** Origin square. */
  from: Square;
  /** Destination square. */
  to: Square;
  /** Promotion piece when a pawn reaches the last rank. */
  promotion?: PieceType;
}

/** A move with its resolved SAN and the position it produced. */
export interface MoveRecord {
  /** 1-based full-move number. */
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  promotion?: PieceType;
  /** Piece type captured by this move, when it was a capture. */
  captured?: PieceType;
  /** FEN after the move was played. */
  fen: string;
}

export type GameResult = "white" | "black" | "draw" | "ongoing";

export type DrawClaimReason = "threefold-repetition" | "fifty-move";

export type DrawReason =
  | "stalemate"
  | "dead-position"
  | "fivefold-repetition"
  | "seventy-five-move"
  | "claimed-threefold"
  | "claimed-fifty-move";

export type GameStatus =
  | "idle"
  | "playing"
  | "check"
  | "checkmate"
  | "stalemate"
  | "draw"
  | "resigned";

export interface GameState {
  fen: string;
  board: BoardState;
  turn: Color;
  status: GameStatus;
  result: GameResult;
  /** Terminal draw reason, when the game has ended in a draw. */
  drawReason?: DrawReason | null;
  /** Claimable FIDE draw conditions currently available to the player to move. */
  drawClaims?: DrawClaimReason[];
  /** SAN history in play order. */
  history: MoveRecord[];
  /** Half-move clock for the fifty-move rule. */
  halfmoveClock: number;
  /** Full-move number. */
  fullmoveNumber: number;
  /** Square of the king currently in check, when applicable. */
  checkSquare: Square | null;
  /** Last move played, used to highlight from/to squares. */
  lastMove: Move | null;
  /**
   * Occurrence count per repetition key (placement + turn + castling + en
   * passant), including the starting position. Drives threefold detection.
   */
  positionCounts: Record<string, number>;
}

export interface EngineLevel {
  id: string;
  /** Display name, e.g. "Apprentice". */
  name: string;
  /** Short editorial description of the level's character. */
  description: string;
  /** Target Elo used for display and strength tuning. */
  elo: number;
  /** Search depth passed to the engine. */
  depth: number;
  /** Approximate thinking time in milliseconds. */
  moveTimeMs: number;
  /** Randomness in centipawns used only by the deterministic local fallback. */
  randomness: number;
  /** Native Stockfish Skill Level for ratings below the UCI_Elo floor. */
  skillLevel?: number;
  /** Disable strength limiting and use the engine at full available strength. */
  fullStrength?: boolean;
}

export interface EngineEvaluation {
  /** Canonical typed score semantics. Engine-produced evaluations populate this. */
  score?: import("@/lib/chess/engine-semantics").EngineScore;
  /** UCI WDL from the same score perspective when the provider exposes it. */
  wdl?: import("@/lib/chess/engine-semantics").EngineWdl | null;
  /** Provider/runtime provenance. Objective consumers must not infer this from labels. */
  provenance?: import("@/lib/chess/engine-semantics").EngineResultProvenance;
  /** Score in centipawns from the side-to-move perspective. */
  scoreCp: number;
  /** Mate distance in moves when a forced mate is found. */
  mateIn: number | null;
  /** Search depth reached. */
  depth: number;
  /** Best line in UCI notation. */
  bestMove: string | null;
  /** Principal variation in SAN, when available. */
  pv: string[];
}

export interface PromotionChoice {
  from: Square;
  to: Square;
  color: Color;
}
