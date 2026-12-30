import {
  buildPositionDNA,
  positionDnaSimilarity,
} from "@/lib/chess/position-dna";
import { buildUniversalEvidenceGraph } from "@/lib/player/universal-evidence-graph";
import { buildPracticalChessLab } from "@/lib/training/practical-chess-lab";
import { describe, expect, it } from "vitest";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const ENDGAME = "8/8/8/3k4/8/3K4/4P3/8 w - - 0 1";

describe("Phase 23-27 product moat", () => {
  it("builds deterministic position DNA", () => {
    const first = buildPositionDNA(START);
    const second = buildPositionDNA(START);
    expect(first.signature).toBe(second.signature);
    expect(first.phase).toBe("opening");
  });

  it("distinguishes structurally different positions", () => {
    const score = positionDnaSimilarity(
      buildPositionDNA(START),
      buildPositionDNA(ENDGAME),
    );
    expect(score.score).toBeLessThan(80);
  });

  it("builds an empty universal evidence graph safely", () => {
    const graph = buildUniversalEvidenceGraph({
      mistakes: [],
      records: [],
      history: [],
      retention: [],
      endgames: [],
      repertoire: [],
    });
    expect(graph.totalEvidence).toBe(0);
    expect(graph.trails).toEqual([]);
  });

  it("builds an empty practical lab safely", () => {
    const lab = buildPracticalChessLab([]);
    expect(lab.report).toBeNull();
    expect(lab.time.signal).toBe("no-data");
  });
});
