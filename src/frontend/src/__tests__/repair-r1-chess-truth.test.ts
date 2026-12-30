import { ENDGAMES } from "@/data/endgames";
import { PUZZLES } from "@/data/puzzles";
import { TACTICS } from "@/data/tactics";
import {
  type AnalyzedMove,
  centipawnLoss,
  classifyLoss,
  replayPgn,
  whitePerspective,
} from "@/lib/chess/analysis";
import { getEngineLevel } from "@/lib/chess/engine-levels";
import { parseFen } from "@/lib/chess/fen";
import {
  applyGameMove,
  createInitialState,
  inCheck,
  repetitionKey,
  uciToMove,
} from "@/lib/chess/game-controller";
import { buildGameReview, insightForMove } from "@/lib/chess/game-review";
import { recognizeOpening } from "@/lib/chess/opening-recognition";
import {
  STOCKFISH_WORKER_URL,
  StockfishAdapter,
} from "@/lib/chess/stockfish-adapter";
import type { EngineEvaluation } from "@/lib/chess/types";
import { buildPlayerIntelligence } from "@/lib/player/player-intelligence";
import {
  REVIEW_LEDGER_KEY,
  buildReviewLedgerRecord,
} from "@/lib/player/review-ledger";
import { MISTAKE_LIBRARY_KEY } from "@/lib/training/mistake-library";
import { EMPTY_TRAINING_PROGRESS } from "@/lib/training/progress";
import { describe, expect, it } from "vitest";

function unavailableAdapter(): StockfishAdapter {
  return new StockfishAdapter(STOCKFISH_WORKER_URL, () => {
    throw new Error("worker unavailable");
  });
}

function playUciSequence(fen: string, moves: string[]) {
  let state = createInitialState(fen);
  for (const uci of moves) {
    const move = uciToMove(uci);
    if (!move) throw new Error(`Invalid UCI ${uci}`);
    const next = applyGameMove(state, move);
    if (next === state)
      throw new Error(`Illegal move ${uci} from ${state.fen}`);
    state = next;
  }
  return state;
}

function evaluation(scoreCp: number): EngineEvaluation {
  return {
    scoreCp,
    mateIn: null,
    depth: 12,
    bestMove: null,
    pv: [],
  };
}

function analyzedTwoPly(): AnalyzedMove[] {
  const replayed = replayPgn("1. e4 e5 *");
  if (replayed.error) throw new Error(replayed.error);
  return replayed.moves.map((move, index) => ({
    ...move,
    beforeEvaluation: evaluation(0),
    afterEvaluation: evaluation(0),
    lossCp: index === 0 ? 10 : 500,
    quality: index === 0 ? "best" : "blunder",
  }));
}

function expectLegalTeachingPosition(fen: string, solution: string[] = []) {
  const parsed = parseFen(fen);
  const sideNotToMove = parsed.turn === "white" ? "black" : "white";
  expect(inCheck(parsed.board, sideNotToMove)).toBe(false);
  let state = createInitialState(fen);
  for (const uci of solution) {
    const move = uciToMove(uci);
    expect(move).not.toBeNull();
    if (!move) continue;
    const next = applyGameMove(state, move);
    expect(next).not.toBe(state);
    state = next;
  }
}

describe("Repair R1 — chess truth and personal evidence", () => {
  it("preserves terminal checkmate utility instead of returning a neutral score", async () => {
    const fen = "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1";
    const response = await unavailableAdapter().findBestMove({
      fen,
      level: getEngineLevel("apprentice"),
    });
    expect(response.bestMove).toBeNull();
    expect(response.evaluation.scoreCp).toBeLessThan(-90_000);
    expect(response.evaluation.mateIn).toBeLessThan(0);
    const afterWhiteCp = whitePerspective(fen, response.evaluation);
    expect(afterWhiteCp).toBeGreaterThan(90_000);
    expect(centipawnLoss("white", 100_000, afterWhiteCp)).toBe(0);
  });

  it("keeps terminal stalemate neutral", async () => {
    const fen = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
    const response = await unavailableAdapter().findBestMove({
      fen,
      level: getEngineLevel("apprentice"),
    });
    expect(response.bestMove).toBeNull();
    expect(response.evaluation.scoreCp).toBe(0);
    expect(response.evaluation.mateIn).toBeNull();
  });

  it("does not classify Fool's Mate Qh4# as a blunder or missed mate", async () => {
    const replayed = replayPgn("1. f3 e5 2. g4 Qh4# 0-1");
    if (replayed.error) throw new Error(replayed.error);
    const final = replayed.moves.at(-1);
    if (!final) throw new Error("Fool's Mate did not produce a final move");

    const beforeEvaluation: EngineEvaluation = {
      scoreCp: 100_000,
      mateIn: 1,
      depth: 12,
      bestMove: final.uci,
      pv: [final.uci],
    };
    const afterEvaluation = await unavailableAdapter().evaluate(
      final.afterFen,
      getEngineLevel("apprentice"),
    );
    const lossCp = centipawnLoss(
      final.mover,
      whitePerspective(final.beforeFen, beforeEvaluation),
      whitePerspective(final.afterFen, afterEvaluation),
    );
    const quality = classifyLoss(lossCp);
    const insight = insightForMove({
      ...final,
      beforeEvaluation,
      afterEvaluation,
      lossCp,
      quality,
    });

    expect(final.san).toBe("Qh4#");
    expect(lossCp).toBe(0);
    expect(quality).toBe("best");
    expect(insight.pattern).not.toBe("missed-mate");
  });

  it("keeps only legally capturable en-passant targets in repetition identity", () => {
    const pinned = "4r1k1/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
    const pinnedWithoutEp = "4r1k1/8/8/3pP3/8/8/8/4K3 w - - 0 1";
    expect(repetitionKey(pinned)).toBe(repetitionKey(pinnedWithoutEp));

    const capturable = "6k1/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
    const capturableWithoutEp = "6k1/8/8/3pP3/8/8/8/4K3 w - - 0 1";
    expect(repetitionKey(capturable)).not.toBe(
      repetitionKey(capturableWithoutEp),
    );
  });

  it("normalizes uncapturable en-passant targets for threefold repetition", () => {
    const state = playUciSequence(createInitialState().fen, [
      "e2e4",
      "g8f6",
      "g1f3",
      "f6g8",
      "f3g1",
      "g8f6",
      "g1f3",
      "f6g8",
      "f3g1",
    ]);
    expect(state.result).toBe("ongoing");
    expect(state.drawClaims).toContain("threefold-repetition");
  });

  it("makes the 50-move draw claim available even when the threshold move gives check", () => {
    const state = playUciSequence("7k/8/8/8/8/8/8/K6R w - - 99 1", ["h1h7"]);
    expect(state.result).toBe("ongoing");
    expect(state.drawClaims).toContain("fifty-move");
  });

  it("covers the automatic 75-move rule", () => {
    const state = playUciSequence("7k/8/8/8/8/8/8/K6R w - - 149 1", ["h1h7"]);
    expect(state.status).toBe("draw");
    expect(state.drawReason).toBe("seventy-five-move");
  });

  it("adjudicates loaded insufficient-material positions immediately", () => {
    const state = createInitialState("8/8/8/8/8/8/4K3/7k w - - 0 1");
    expect(state.status).toBe("draw");
    expect(state.result).toBe("draw");
  });

  it("does not label ambiguous opening prefixes prematurely", () => {
    expect(recognizeOpening([{ from: "e2", to: "e4" }])).toBeNull();
    expect(
      recognizeOpening([
        { from: "e2", to: "e4" },
        { from: "e7", to: "e5" },
      ]),
    ).toBeNull();
    expect(
      recognizeOpening([
        { from: "e2", to: "e4" },
        { from: "e7", to: "e5" },
        { from: "g1", to: "f3" },
        { from: "b8", to: "c6" },
        { from: "f1", to: "b5" },
      ])?.slug,
    ).toBe("ruy-lopez");
  });

  it("builds personal summaries and ledger evidence from the selected side only", () => {
    const moves = analyzedTwoPly();
    const full = buildGameReview(moves);
    const white = buildGameReview(moves, "white");
    expect(full.qualityCounts.blunder).toBe(1);
    expect(white.qualityCounts.blunder).toBe(0);
    expect(white.insights.every((item) => item.mover === "white")).toBe(true);

    const record = buildReviewLedgerRecord({
      analysis: moves,
      summary: full,
      pgn: "1. e4 e5 *",
      playerColor: "white",
    });
    expect(record.qualityCounts.blunder).toBe(0);
    expect(record.criticalMoments).toHaveLength(0);
  });

  it("invalidates pre-repair coaching evidence by moving active stores to v2", () => {
    expect(MISTAKE_LIBRARY_KEY).toBe("chessanvil.mistakes.v2");
    expect(REVIEW_LEDGER_KEY).toBe("chessanvil.review-ledger.v2");
  });

  it("shows no measured mastery or skill score when there is no evidence", () => {
    const model = buildPlayerIntelligence({
      records: [],
      mistakes: [],
      progress: EMPTY_TRAINING_PROGRESS,
      history: [],
      now: "2026-10-05T00:00:00.000Z",
    });
    expect(model.mastery).toBeNull();
    expect(model.skills.every((skill) => skill.score === null)).toBe(true);
    expect(model.priorities).toHaveLength(0);
  });

  it("removes the three audited unsound seed exercises from rotation", () => {
    const ids = new Set(PUZZLES.map((item) => item.id));
    expect(ids.has("center-fork-01")).toBe(false);
    expect(ids.has("pin-the-knight-01")).toBe(false);
    expect(ids.has("rook-file-01")).toBe(false);
    expect(PUZZLES.length).toBeGreaterThanOrEqual(3);
  });

  it("keeps corrected teaching diagrams legal for the side to move", () => {
    const queenEndgame = ENDGAMES.find((item) => item.slug === "queen-vs-king");
    const forks = TACTICS.find((item) => item.slug === "forks");
    expect(queenEndgame).toBeDefined();
    expect(forks).toBeDefined();
    if (!queenEndgame || !forks) return;
    expectLegalTeachingPosition(queenEndgame.fen, queenEndgame.solution);
    expectLegalTeachingPosition(forks.exampleFen);
  });

  it("keeps every active puzzle/endgame/tactic start legal and every stored solution playable", () => {
    for (const item of PUZZLES)
      expectLegalTeachingPosition(item.fen, item.solution);
    for (const item of ENDGAMES)
      expectLegalTeachingPosition(item.fen, item.solution);
    for (const item of TACTICS) expectLegalTeachingPosition(item.exampleFen);
  });
});
