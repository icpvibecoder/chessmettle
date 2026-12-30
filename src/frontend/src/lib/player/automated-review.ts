import {
  type AnalyzedMove,
  centipawnLoss,
  classifyLoss,
  qualifiedWhitePerspective,
  requireReplayEvidenceEligible,
} from "@/lib/chess/analysis";
import { createInitialState } from "@/lib/chess/game-controller";
import { buildGameReview } from "@/lib/chess/game-review";
import type { EngineEvaluation, EngineLevel } from "@/lib/chess/types";
import type {
  Phase45EngineMode,
  Phase45PositionContext,
} from "@/lib/phase45/types";

export const AUTO_REVIEW_LEVEL: EngineLevel = {
  id: "auto-review",
  name: "Auto review",
  description: "Bounded local review for imported games.",
  elo: 2200,
  depth: 8,
  moveTimeMs: 180,
  randomness: 0,
};

export const AUTO_REVIEW_MAX_PLIES = 40;

export type EvaluateFn = (
  fen: string,
  level: EngineLevel,
  options?: {
    mode?: Phase45EngineMode;
    context?: Phase45PositionContext;
  },
) => Promise<EngineEvaluation | null>;

export async function automatedReviewPgn(
  pgn: string,
  evaluate: EvaluateFn,
  maxPlies = AUTO_REVIEW_MAX_PLIES,
) {
  const replayed = requireReplayEvidenceEligible(pgn);
  const limited = replayed.moves.slice(
    0,
    Math.max(1, Math.min(AUTO_REVIEW_MAX_PLIES, maxPlies)),
  );
  if (!limited.length)
    throw new Error("No legal moves were found in the imported PGN.");
  const initial = createInitialState(limited[0].beforeFen);
  const baseContext: Phase45PositionContext = {
    fen: initial.fen,
    origin: replayed.origin,
    baseFen: replayed.origin === "fen" ? replayed.baseFen : undefined,
    movesUci: [],
    historyComplete: replayed.historyComplete,
  };
  const firstEval = await evaluate(initial.fen, AUTO_REVIEW_LEVEL, {
    mode: "deep",
    context: baseContext,
  });
  if (
    !firstEval ||
    qualifiedWhitePerspective(initial.fen, firstEval) === null
  ) {
    throw new Error(
      "Objective engine analysis is unavailable or unqualified. No review score or learning update was saved.",
    );
  }
  let previousEval = firstEval;
  const analysis: AnalyzedMove[] = [];
  for (let index = 0; index < limited.length; index += 1) {
    const item = limited[index];
    const afterEval = await evaluate(item.afterFen, AUTO_REVIEW_LEVEL, {
      mode: "deep",
      context: {
        ...baseContext,
        fen: item.afterFen,
        movesUci: limited.slice(0, index + 1).map((move) => move.uci),
      },
    });
    const beforeCp = qualifiedWhitePerspective(item.beforeFen, previousEval);
    const afterCp = qualifiedWhitePerspective(item.afterFen, afterEval);
    if (!afterEval || beforeCp === null || afterCp === null) {
      throw new Error(
        `Objective engine analysis became unavailable or unqualified at ply ${item.ply}. No partial review score or learning update was saved.`,
      );
    }
    const lossCp = centipawnLoss(item.mover, beforeCp, afterCp);
    analysis.push({
      ...item,
      beforeEvaluation: previousEval,
      afterEvaluation: afterEval,
      lossCp,
      quality: classifyLoss(lossCp),
    });
    previousEval = afterEval;
  }
  return {
    analysis,
    summary: buildGameReview(analysis),
    baseEvaluation: firstEval,
  };
}
