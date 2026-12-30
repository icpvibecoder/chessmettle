import type { CandidateLine } from "@/lib/chess/multipv";
import {
  calculationSolution,
  gradeCalculationLine,
} from "@/lib/training/calculation-training";
import { describe, expect, it } from "vitest";

const lines: CandidateLine[] = [
  {
    rank: 1,
    rootMove: "e2e4",
    source: "stockfish",
    evaluation: {
      scoreCp: 30,
      mateIn: null,
      depth: 12,
      bestMove: "e2e4",
      pv: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "b5a4"],
    },
  },
];

describe("Phase 8C calculation training", () => {
  it("builds a bounded principal-variation drill", () => {
    expect(calculationSolution(lines, 6)).toEqual([
      "e2e4",
      "e7e5",
      "g1f3",
      "b8c6",
      "f1b5",
      "a7a6",
    ]);
  });

  it("grades the correct prefix rather than pretending a partial line was solved", () => {
    const solution = calculationSolution(lines, 6);
    const grade = gradeCalculationLine(solution, [
      "e2e4",
      "e7e5",
      "g1f3",
      "g8f6",
    ]);
    expect(grade.correctPrefix).toBe(3);
    expect(grade.firstErrorAt).toBe(4);
    expect(grade.solved).toBe(false);
    expect(grade.score).toBe(50);
  });
});
