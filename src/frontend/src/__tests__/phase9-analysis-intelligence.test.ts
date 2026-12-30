import {
  buildCandidateTree,
  candidateConfidence,
  compareAnalysisPasses,
  detectTacticalMotifs,
  evaluateStability,
} from "@/lib/chess/analysis-intelligence";
import type { CandidateLine } from "@/lib/chess/multipv";
import { describe, expect, it } from "vitest";

function line(
  rank: number,
  move: string,
  scoreCp: number,
  depth: number,
  pv: string[],
): CandidateLine {
  return {
    rank,
    rootMove: move,
    source: "stockfish",
    evaluation: {
      scoreCp,
      mateIn: null,
      depth,
      bestMove: move,
      pv,
    },
  };
}

describe("Phase 9B analysis intelligence", () => {
  const shallow = [
    line(1, "e2e4", 28, 10, ["e2e4", "e7e5", "g1f3"]),
    line(2, "d2d4", 20, 10, ["d2d4", "d7d5"]),
  ];
  const deep = [
    line(1, "e2e4", 31, 17, ["e2e4", "e7e5", "g1f3", "b8c6"]),
    line(2, "d2d4", 18, 17, ["d2d4", "d7d5", "c2c4"]),
  ];

  it("reports stable agreement when deeper search preserves the top move", () => {
    const stability = evaluateStability(shallow, deep);
    expect(stability.bestMoveAgreement).toBe(true);
    expect(stability.label).toBe("stable");
    expect(stability.depthGain).toBe(7);

    const disagreement = compareAnalysisPasses(shallow, deep);
    expect(disagreement.disagree).toBe(false);
    expect(disagreement.scoreDeltaCp).toBe(3);
  });

  it("flags best-move changes as search-sensitive", () => {
    const changed = [line(1, "d2d4", 145, 18, ["d2d4", "d7d5"])];
    const disagreement = compareAnalysisPasses(shallow, changed);
    expect(disagreement.disagree).toBe(true);
    expect(disagreement.bestMoveChanged).toBe(true);
  });

  it("builds candidate confidence and a merged PV tree", () => {
    const confidence = candidateConfidence(deep);
    expect(confidence).toHaveLength(2);
    expect(confidence[0].confidence).toBeGreaterThan(0);
    const tree = buildCandidateTree(deep, 6);
    expect(tree.roots.map((node) => node.move)).toEqual(["e2e4", "d2d4"]);
    expect(tree.roots[0].children[0].move).toBe("e7e5");
  });

  it("emits only board-provable tactical signals", () => {
    const fen = "4k3/8/8/8/8/8/4R3/4K3 w - - 0 1";
    const motifs = detectTacticalMotifs(fen, "e2e7");
    expect(motifs.some((signal) => signal.motif === "check")).toBe(true);
  });
});
