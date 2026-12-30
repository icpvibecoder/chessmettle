import { buildChessUnderstanding } from "@/lib/chess/chess-understanding";
import { START_FEN } from "@/lib/chess/fen";
import type { CandidateLine } from "@/lib/chess/multipv";
import { describe, expect, it } from "vitest";

function line(rank: number, move: string, scoreCp: number): CandidateLine {
  return {
    rank,
    rootMove: move,
    source: "stockfish",
    evaluation: {
      scoreCp,
      mateIn: null,
      depth: 18,
      bestMove: move,
      pv: [move, "e7e5", "g1f3"],
    },
  };
}

describe("Phase 9F deterministic chess understanding", () => {
  it("derives strategic signals only from board and engine evidence", () => {
    const report = buildChessUnderstanding(START_FEN, [
      line(1, "e2e4", 35),
      line(2, "d2d4", 25),
    ]);
    expect(report.signals.length).toBeGreaterThan(0);
    expect(report.candidateExplanations).toHaveLength(2);
    expect(report.summary.length).toBeGreaterThan(0);
  });

  it("detects a strong only-move candidate from verified score separation", () => {
    const report = buildChessUnderstanding(START_FEN, [
      line(1, "e2e4", 220),
      line(2, "d2d4", 20),
    ]);
    expect(report.onlyMoveCandidate).toBe("e2e4");
  });

  it("identifies board-provable passed-pawn themes", () => {
    const fen = "k7/8/4P3/8/8/8/4K3/8 w - - 0 1";
    const report = buildChessUnderstanding(fen, []);
    expect(
      report.signals.some((signal) => signal.theme === "passed-pawn"),
    ).toBe(true);
  });

  it("creates defensive-resource evidence when the side to move is losing", () => {
    const report = buildChessUnderstanding(START_FEN, [
      line(1, "e2e4", -180),
      line(2, "d2d4", -340),
    ]);
    expect(report.defensiveResources.length).toBeGreaterThan(0);
  });
});
