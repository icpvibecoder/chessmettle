import {
  engineScoreToCp,
  isComparableEngineEvaluation,
} from "@/lib/chess/engine-semantics";
import { parseFen } from "@/lib/chess/fen";
import {
  assessStandardGameReachability,
  requireStrictFen,
} from "@/lib/chess/fen-validation";
import {
  allLegalMoves,
  applyGameMove,
  createInitialState,
  moveToUci,
  toSan,
} from "@/lib/chess/game-controller";
import { parsePgn } from "@/lib/chess/pgn";
import type {
  Color,
  EngineEvaluation,
  GameState,
  Move,
} from "@/lib/chess/types";

export type MoveQuality =
  | "best"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export interface ReplayedMove {
  ply: number;
  san: string;
  /** Exact UCI move used to reconstruct rule-aware engine history. */
  uci: string;
  move: Move;
  beforeFen: string;
  afterFen: string;
  mover: Color;
}

export interface AnalyzedMove extends ReplayedMove {
  beforeEvaluation: EngineEvaluation | null;
  afterEvaluation: EngineEvaluation | null;
  lossCp: number;
  quality: MoveQuality;
}

export const MOVE_QUALITY_THRESHOLDS = {
  inaccuracy: 60,
  mistake: 140,
  blunder: 280,
} as const;

function normalizeSan(value: string): string {
  return value
    .trim()
    .replace(/[!?]+/g, "")
    .replace(/0-0-0/g, "O-O-O")
    .replace(/0-0/g, "O-O")
    .replace(/[+#]$/g, "");
}

export function sanToMove(state: GameState, san: string): Move | null {
  const parsed = parseFen(state.fen);
  const legal = allLegalMoves(
    parsed.board,
    parsed.turn,
    parsed.enPassant,
    parsed.castling,
  );
  const wanted = normalizeSan(san);
  return (
    legal.find(
      (move) =>
        normalizeSan(
          toSan(parsed.board, move, parsed.enPassant, legal, parsed.castling),
        ) === wanted,
    ) ?? null
  );
}

export function replayPgn(pgn: string): {
  state: GameState;
  moves: ReplayedMove[];
  /** Exact legal base position for engine history reconstruction. */
  baseFen: string;
  /** Standard PGN starts can be fully reconstructed from startpos. */
  origin: "startpos" | "fen";
  /**
   * False for arbitrary FEN imports because repetition before that FEN is
   * unknowable unless the caller supplies earlier history.
   */
  historyComplete: boolean;
  /** False only when a SetUp/FEN position is composed or materially unreachable from the standard start. */
  evidenceEligible: boolean;
  reachabilityReasons: string[];
  error?: string | null;
} {
  let parsedPgn: ReturnType<typeof parsePgn>;
  try {
    parsedPgn = parsePgn(pgn);
  } catch (error) {
    const fallback = createInitialState();
    return {
      state: fallback,
      moves: [],
      baseFen: fallback.fen,
      origin: "startpos",
      historyComplete: true,
      evidenceEligible: true,
      reachabilityReasons: [],
      error:
        error instanceof Error ? error.message : "PGN could not be parsed.",
    };
  }
  const startingFen = parsedPgn.headers.FEN;
  const setUp = parsedPgn.headers.SetUp;
  if ((setUp === "1" && !startingFen) || (startingFen && setUp !== "1")) {
    const fallback = createInitialState();
    return {
      state: fallback,
      moves: [],
      baseFen: fallback.fen,
      origin: "startpos",
      historyComplete: true,
      evidenceEligible: false,
      reachabilityReasons: ["PGN SetUp/FEN headers are inconsistent."],
      error: startingFen
        ? 'A PGN FEN header requires SetUp "1".'
        : 'PGN SetUp "1" requires a FEN header.',
    };
  }
  let state: GameState;
  try {
    state = createInitialState(
      startingFen ? requireStrictFen(startingFen) : undefined,
    );
  } catch {
    const fallback = createInitialState();
    return {
      state: fallback,
      moves: [],
      baseFen: fallback.fen,
      origin: "startpos",
      historyComplete: true,
      evidenceEligible: false,
      reachabilityReasons: ["The starting FEN is invalid."],
      error: "The starting FEN is invalid.",
    };
  }

  const baseFen = state.fen;
  const origin: "startpos" | "fen" = startingFen ? "fen" : "startpos";
  const historyComplete = !startingFen;
  const reachability = startingFen
    ? assessStandardGameReachability(baseFen)
    : { plausibleStandardGame: true, reasons: [] as string[] };
  const evidenceEligible = reachability.plausibleStandardGame;
  const reachabilityReasons = reachability.reasons;
  const moves: ReplayedMove[] = [];
  for (let index = 0; index < parsedPgn.moves.length; index += 1) {
    if (
      state.status === "checkmate" ||
      state.status === "stalemate" ||
      state.status === "draw" ||
      state.status === "resigned"
    ) {
      return {
        state,
        moves,
        baseFen,
        origin,
        historyComplete,
        evidenceEligible,
        reachabilityReasons,
        error: `PGN continues after a terminal position at move ${index + 1}.`,
      };
    }
    const san = parsedPgn.moves[index];
    const move = sanToMove(state, san);
    if (!move) {
      return {
        state,
        moves,
        baseFen,
        origin,
        historyComplete,
        evidenceEligible,
        reachabilityReasons,
        error: `Could not resolve move ${index + 1}: ${san}`,
      };
    }
    const beforeFen = state.fen;
    const mover = state.turn;
    const next = applyGameMove(state, move);
    moves.push({
      ply: index + 1,
      san,
      uci: moveToUci(move),
      move,
      beforeFen,
      afterFen: next.fen,
      mover,
    });
    state = next;
  }
  return {
    state,
    moves,
    baseFen,
    origin,
    historyComplete,
    evidenceEligible,
    reachabilityReasons,
    error: null,
  };
}

/**
 * Shared gate for any persistence path that wants to treat a PGN as observed
 * real-game evidence. Board exploration may still use composed positions, but
 * player-model, mistake-library and review-ledger writes must pass this gate.
 */
export function requireReplayEvidenceEligible(
  pgn: string,
): ReturnType<typeof replayPgn> {
  const replayed = replayPgn(pgn);
  if (replayed.error) throw new Error(replayed.error);
  if (!replayed.evidenceEligible) {
    throw new Error(
      `This game starts from a composed or materially unreachable position and cannot be saved as real-game learning evidence. ${replayed.reachabilityReasons.join(" ")}`.trim(),
    );
  }
  return replayed;
}

/** Convert an engine score from side-to-move perspective into White's perspective. */
export function whitePerspective(
  fen: string,
  evaluation: EngineEvaluation,
): number {
  return parseFen(fen).turn === "white"
    ? evaluation.scoreCp
    : -evaluation.scoreCp;
}

/** Return a White-perspective score only when the objective result is semantically comparable. */
export function qualifiedWhitePerspective(
  fen: string,
  evaluation: EngineEvaluation | null | undefined,
): number | null {
  if (!isComparableEngineEvaluation(evaluation) || !evaluation) return null;
  if (evaluation.score?.kind === "terminal") {
    const outcome = evaluation.score.outcome;
    if (outcome.kind === "checkmate")
      return outcome.winner === "white" ? 100_000 : -100_000;
    return 0;
  }
  const sideToMoveCp = evaluation.score
    ? engineScoreToCp(evaluation.score)
    : Number.isFinite(evaluation.scoreCp)
      ? evaluation.scoreCp
      : null;
  if (sideToMoveCp === null) return null;
  return parseFen(fen).turn === "white" ? sideToMoveCp : -sideToMoveCp;
}

export function isObjectiveReviewQualified(
  moves: readonly AnalyzedMove[],
): boolean {
  return (
    moves.length > 0 &&
    moves.every(
      (move) =>
        qualifiedWhitePerspective(move.beforeFen, move.beforeEvaluation) !==
          null &&
        qualifiedWhitePerspective(move.afterFen, move.afterEvaluation) !== null,
    )
  );
}

export function classifyLoss(lossCp: number): MoveQuality {
  if (lossCp >= MOVE_QUALITY_THRESHOLDS.blunder) return "blunder";
  if (lossCp >= MOVE_QUALITY_THRESHOLDS.mistake) return "mistake";
  if (lossCp >= MOVE_QUALITY_THRESHOLDS.inaccuracy) return "inaccuracy";
  if (lossCp <= 15) return "best";
  return "good";
}

export function centipawnLoss(
  mover: Color,
  beforeWhiteCp: number,
  afterWhiteCp: number,
): number {
  const raw =
    mover === "white"
      ? beforeWhiteCp - afterWhiteCp
      : afterWhiteCp - beforeWhiteCp;
  return Math.max(0, Math.round(raw));
}
