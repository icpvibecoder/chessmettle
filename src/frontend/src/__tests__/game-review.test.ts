import type { AnalyzedMove } from "@/lib/chess/analysis";
import {
  applyGameMove,
  createInitialState,
  moveToUci,
} from "@/lib/chess/game-controller";
import {
  buildGameReview,
  insightForMove,
  reviewPhaseFor,
} from "@/lib/chess/game-review";
import type { EngineEvaluation, Move } from "@/lib/chess/types";
import { describe, expect, it } from "vitest";

function evaluation(
  scoreCp: number,
  bestMove: string | null = null,
  mateIn: number | null = null,
): EngineEvaluation {
  return {
    scoreCp,
    mateIn,
    depth: 12,
    bestMove,
    pv: bestMove ? [bestMove] : [],
  };
}

function analyzedFromFen(args: {
  beforeFen: string;
  move: Move;
  san: string;
  lossCp?: number;
  beforeBest?: string | null;
  afterBest?: string | null;
  ply?: number;
}): AnalyzedMove {
  const before = createInitialState(args.beforeFen);
  const after = applyGameMove(before, args.move);
  return {
    ply: args.ply ?? 20,
    san: args.san,
    uci: moveToUci(args.move),
    move: args.move,
    beforeFen: before.fen,
    afterFen: after.fen,
    mover: before.turn,
    beforeEvaluation: evaluation(20, args.beforeBest ?? null),
    afterEvaluation: evaluation(180, args.afterBest ?? null),
    lossCp: args.lossCp ?? 160,
    quality: "mistake",
  };
}

function openingMistake(): AnalyzedMove {
  const before = createInitialState();
  const move = { from: "e2", to: "e4" };
  const after = applyGameMove(before, move);
  return {
    ply: 1,
    san: "e4",
    uci: moveToUci(move),
    move,
    beforeFen: before.fen,
    afterFen: after.fen,
    mover: "white",
    beforeEvaluation: evaluation(20, "g1f3"),
    afterEvaluation: evaluation(180, null),
    lossCp: 160,
    quality: "mistake",
  };
}

describe("Phase 7A engine-native game review", () => {
  it("classifies an early evaluation drop as an opening decision when no narrower motif is proven", () => {
    const insight = insightForMove(openingMistake());
    expect(insight.phase).toBe("opening");
    expect(insight.pattern).toBe("opening-decision");
    expect(insight.explanation).toMatch(/no narrower tactical motif/i);
    expect(insight.bestMoveUci).toBe("g1f3");
    expect(insight.confidence).toBe("engine-supported");
    expect(insight.evidence.length).toBeGreaterThan(1);
  });

  it("detects a concrete absolute pin created by the played move", () => {
    const item = analyzedFromFen({
      beforeFen: "4r3/8/8/8/8/2N5/8/4K3 w - - 0 1",
      move: { from: "c3", to: "e2" },
      san: "Ne2?",
      beforeBest: "c3b5",
    });
    const insight = insightForMove(item);
    expect(insight.pattern).toBe("pinned-piece");
    expect(insight.confidence).toBe("confirmed");
    expect(insight.explanation).toMatch(/pinned to its king/i);
    expect(insight.evidence.join(" ")).toMatch(/unobstructed line/i);
  });

  it("detects a Stockfish-best-response fork of king and queen", () => {
    const item = analyzedFromFen({
      beforeFen: "k7/8/8/8/4K3/2Q4n/8/8 w - - 0 1",
      move: { from: "c3", to: "d3" },
      san: "Qd3?",
      beforeBest: "c3c7",
      afterBest: "h3f2",
    });
    const insight = insightForMove(item);
    expect(insight.pattern).toBe("fork-threat");
    expect(insight.confidence).toBe("confirmed");
    expect(insight.explanation).toMatch(/multiple valuable targets/i);
    expect(insight.evidence.join(" ")).toMatch(/simultaneously/i);
  });

  it("flags premature queen movement only when the board confirms undeveloped minors", () => {
    const item = analyzedFromFen({
      beforeFen:
        "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2",
      move: { from: "d1", to: "h5" },
      san: "Qh5?",
      beforeBest: "g1f3",
      ply: 3,
    });
    const insight = insightForMove(item);
    expect(insight.pattern).toBe("premature-queen");
    expect(insight.confidence).toBe("confirmed");
    expect(insight.explanation).toMatch(
      /minor pieces are still on their original squares/i,
    );
  });

  it("does not invent a narrow motif when only the engine swing is known", () => {
    const item = openingMistake();
    item.ply = 22;
    const insight = insightForMove(item);
    expect(insight.pattern).toBe("calculation");
    expect(insight.confidence).toBe("engine-supported");
    expect(insight.explanation).toMatch(/did not confirm a narrower/i);
  });

  it("builds a transparent bounded review summary", () => {
    const summary = buildGameReview([openingMistake()]);
    expect(summary.reviewScore).toBeGreaterThanOrEqual(1);
    expect(summary.reviewScore).toBeLessThanOrEqual(100);
    expect(summary.averageLossCp).toBe(160);
    expect(summary.qualityCounts.mistake).toBe(1);
    expect(summary.critical?.san).toBe("e4");
  });

  it("uses material count to identify late endgames", () => {
    expect(reviewPhaseFor(24, "8/8/8/8/8/4k3/4P3/4K3 w - - 0 1")).toBe(
      "endgame",
    );
  });
});
