import { START_FEN } from "@/lib/chess/fen";
import type { CandidateLine } from "@/lib/chess/multipv";
import {
  assessPracticalPosition,
  legalMoveChoices,
} from "@/lib/chess/practical-intelligence";
import { describe, expect, it } from "vitest";

function line(rank: number, rootMove: string, scoreCp: number): CandidateLine {
  return {
    rank,
    rootMove,
    source: "stockfish",
    evaluation: {
      scoreCp,
      mateIn: null,
      depth: 12,
      bestMove: rootMove,
      pv: [rootMove],
    },
  };
}

describe("Phase 8B practical intelligence", () => {
  it("derives legal SAN/UCI move choices without remote data", () => {
    const choices = legalMoveChoices(START_FEN);
    expect(choices.length).toBe(20);
    expect(
      choices.some((move) => move.uci === "e2e4" && move.san === "e4"),
    ).toBe(true);
  });

  it("detects a narrow sampled engine position as fragile", () => {
    const report = assessPracticalPosition(START_FEN, [
      line(1, "e2e4", 80),
      line(2, "d2d4", -70),
      line(3, "g1f3", -130),
    ]);
    expect(report.confidence).toBe("engine-sampled");
    expect(report.onlyMoveSignal).toBe(true);
    expect(report.nearBestMoves).toBe(1);
    expect(report.fragility).toBeGreaterThan(50);
  });
});
