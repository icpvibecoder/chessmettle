import type { AnalyzedMove } from "@/lib/chess/analysis";
import { buildConversionDefenseReport } from "@/lib/chess/conversion-defense-lab";
import { legalMoveOptions } from "@/lib/chess/move-lab";
import { describe, expect, it } from "vitest";

const beforeFen = "4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1";
const afterFen = "4k3/8/8/8/8/4Q3/8/4K3 b - - 1 1";

const analyzed: AnalyzedMove = {
  ply: 1,
  san: "Qe3",
  uci: "e2e3",
  move: { from: "e2", to: "e3" },
  beforeFen,
  afterFen,
  mover: "white",
  beforeEvaluation: {
    scoreCp: 500,
    mateIn: null,
    depth: 20,
    bestMove: "e2e7",
    pv: ["Qe7+"],
  },
  afterEvaluation: {
    scoreCp: -180,
    mateIn: null,
    depth: 20,
    bestMove: "e8f8",
    pv: ["Kf8"],
  },
  lossCp: 320,
  quality: "blunder",
};

describe("Phase 15–16 local chess labs", () => {
  it("enumerates legal Why Not move choices without remote data", () => {
    const options = legalMoveOptions(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    );
    expect(options.length).toBe(20);
    expect(options.some((move) => move.uci === "e2e4")).toBe(true);
  });

  it("detects conversion losses from existing engine evidence", () => {
    const report = buildConversionDefenseReport([analyzed]);
    expect(report.conversion.length).toBe(1);
    expect(report.conversionScore).toBeLessThan(100);
  });
});
