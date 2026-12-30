import { buildPositionExplanation } from "@/lib/chess/position-explanation";
import { analyzePosition } from "@/lib/chess/position-intelligence";
import { describe, expect, it } from "vitest";

describe("Phase 7I deterministic position explanation", () => {
  const fen = "4k3/8/8/8/8/8/4q3/4R1K1 w - - 0 1";

  it("stays board-derived until Stockfish evidence is supplied", () => {
    const explanation = buildPositionExplanation(analyzePosition(fen), []);
    expect(explanation.confidence).toBe("board-derived");
    expect(explanation.summary).toContain("White is to move");
    expect(
      explanation.sections.some(
        (section) => section.title === "Tactical reality",
      ),
    ).toBe(true);
  });

  it("upgrades confidence only when a scored Stockfish line exists", () => {
    const explanation = buildPositionExplanation(analyzePosition(fen), [
      {
        rank: 1,
        rootMove: "e1e2",
        source: "stockfish",
        evaluation: {
          scoreCp: 650,
          mateIn: null,
          depth: 12,
          bestMove: "e1e2",
          pv: ["e1e2", "e8f7"],
        },
      },
    ]);
    expect(explanation.confidence).toBe("engine-backed");
    expect(explanation.summary).toContain("Stockfish's leading candidate");
  });
});
