import { runAdvancedAnalysis } from "@/lib/chess/analysis-orchestrator";
import { parseFen } from "@/lib/chess/fen";
import {
  allLegalMoves,
  applyGameMove,
  createInitialState,
  moveToUci,
  toSan,
  uciToMove,
} from "@/lib/chess/game-controller";
import { analyzeStructuralPosition } from "@/lib/chess/structural-position-engine";
import type { Move } from "@/lib/chess/types";

export interface LegalMoveOption {
  uci: string;
  san: string;
}

export interface MoveLabResult {
  move: LegalMoveOption;
  bestMove: string | null;
  bestMoveSan: string | null;
  bestScoreCp: number | null;
  proposedScoreCp: number | null;
  estimatedLossCp: number | null;
  verdict: "best" | "competitive" | "inferior" | "unknown";
  refutation: string[];
  beforeStructure: ReturnType<typeof analyzeStructuralPosition>;
  afterStructure: ReturnType<typeof analyzeStructuralPosition>;
  structuralChanges: string[];
  cacheHit: boolean;
}

export function legalMoveOptions(fen: string): LegalMoveOption[] {
  const state = createInitialState(fen);
  const parsed = parseFen(fen);
  const legal = allLegalMoves(
    state.board,
    state.turn,
    parsed.enPassant,
    parsed.castling,
  );
  return legal.map((move) => ({
    uci: moveToUci(move),
    san: toSan(state.board, move, parsed.enPassant, legal, parsed.castling),
  }));
}

function resolveLegalMove(fen: string, uci: string): Move | null {
  const target = uciToMove(uci);
  if (!target) return null;
  const state = createInitialState(fen);
  const parsed = parseFen(fen);
  const legal = allLegalMoves(
    state.board,
    state.turn,
    parsed.enPassant,
    parsed.castling,
  );
  return legal.find((move) => moveToUci(move) === moveToUci(target)) ?? null;
}

function structureChanges(
  before: ReturnType<typeof analyzeStructuralPosition>,
  after: ReturnType<typeof analyzeStructuralPosition>,
): string[] {
  const changes: string[] = [];
  if (before.family !== after.family)
    changes.push(`structure: ${before.familyLabel} → ${after.familyLabel}`);
  if (before.openFiles.join("") !== after.openFiles.join("")) {
    changes.push(`open files: ${after.openFiles.join(", ") || "none"}`);
  }
  if (
    before.passedPawns.white.length !== after.passedPawns.white.length ||
    before.passedPawns.black.length !== after.passedPawns.black.length
  ) {
    changes.push("passed-pawn count changed");
  }
  if (
    before.kingShelter.white !== after.kingShelter.white ||
    before.kingShelter.black !== after.kingShelter.black
  ) {
    changes.push("king shelter changed");
  }
  return changes.slice(0, 6);
}

/**
 * Phase 15 "Why Not?" laboratory. It compares a legal user-selected move with
 * local verified Stockfish analysis. The second search evaluates the resulting
 * position, then converts the score back to the original mover's perspective.
 */
export async function analyzeProposedMove(
  fen: string,
  uci: string,
): Promise<MoveLabResult> {
  const move = resolveLegalMove(fen, uci);
  if (!move) throw new Error("Choose a legal move from the current position.");
  const options = legalMoveOptions(fen);
  const selected = options.find((item) => item.uci === moveToUci(move));
  if (!selected) throw new Error("The selected move could not be normalized.");

  const state = createInitialState(fen);
  const after = applyGameMove(state, move);
  const root = await runAdvancedAnalysis(fen);
  const terminalProposedScore =
    after.status === "checkmate"
      ? after.result === state.turn
        ? 100_000
        : -100_000
      : after.status === "stalemate" || after.status === "draw"
        ? 0
        : null;
  const reply =
    terminalProposedScore === null
      ? await runAdvancedAnalysis(after.fen)
      : null;
  const best = root.lines[0];
  const replyBest = reply?.lines[0];
  const bestScoreCp = best?.evaluation?.scoreCp ?? null;
  const proposedScoreCp =
    terminalProposedScore ??
    (replyBest?.evaluation ? -replyBest.evaluation.scoreCp : null);
  const estimatedLossCp =
    bestScoreCp == null || proposedScoreCp == null
      ? null
      : Math.max(0, Math.round(bestScoreCp - proposedScoreCp));
  const verdict: MoveLabResult["verdict"] =
    estimatedLossCp == null
      ? "unknown"
      : estimatedLossCp <= 20
        ? "best"
        : estimatedLossCp <= 80
          ? "competitive"
          : "inferior";
  const bestMove = best?.rootMove ?? null;
  const bestMoveSan = bestMove
    ? (options.find((item) => item.uci === bestMove)?.san ?? null)
    : null;
  const beforeStructure = analyzeStructuralPosition(fen);
  const afterStructure = analyzeStructuralPosition(after.fen);
  return {
    move: selected,
    bestMove,
    bestMoveSan,
    bestScoreCp,
    proposedScoreCp,
    estimatedLossCp,
    verdict,
    refutation: replyBest?.evaluation?.pv.slice(0, 10) ?? [],
    beforeStructure,
    afterStructure,
    structuralChanges: structureChanges(beforeStructure, afterStructure),
    cacheHit: root.cacheHit && (reply?.cacheHit ?? true),
  };
}
