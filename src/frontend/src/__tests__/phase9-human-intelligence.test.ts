import {
  buildHumanAnalysis,
  explainBlunderCausality,
} from "@/lib/chess/human-intelligence";
import type { CandidateLine } from "@/lib/chess/multipv";
import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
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
      pv: [move, "e7e5", "g1f3", "b8c6"],
    },
  };
}

const player: PlayerIntelligenceModel = {
  generatedAt: "2026-10-01T00:00:00.000Z",
  mastery: 62,
  reviewedGames: 8,
  trainingEvents: 12,
  skills: [
    {
      id: "tactical-vision",
      label: "Tactical vision",
      score: 44,
      evidence: 12,
      confidence: "medium",
      trend: "stable",
      detail: "test",
    },
    {
      id: "piece-safety",
      label: "Piece safety",
      score: 52,
      evidence: 9,
      confidence: "medium",
      trend: "stable",
      detail: "test",
    },
    {
      id: "calculation",
      label: "Calculation",
      score: 60,
      evidence: 7,
      confidence: "medium",
      trend: "stable",
      detail: "test",
    },
  ],
  strongest: null,
  priorities: [],
  fingerprint: {
    primaryPattern: "Fork allowed",
    dangerPhase: "middlegame",
    typicalFirstCriticalPly: 24,
    conversionRisk: 20,
    defensiveRisk: 35,
    timeSignal: null,
    summary: "test",
  },
};

describe("Phase 9C human intelligence", () => {
  it("keeps objective engine rank separate from practical pressure", () => {
    const report = buildHumanAnalysis({
      lines: [line(1, "e2e4", 40), line(2, "d2d4", 33)],
      confidence: [
        {
          move: "e2e4",
          confidence: 88,
          separationCp: 7,
          depth: 18,
          pvLength: 4,
          label: "high",
        },
        {
          move: "d2d4",
          confidence: 80,
          separationCp: null,
          depth: 18,
          pvLength: 4,
          label: "high",
        },
      ],
      motifs: [
        {
          motif: "fork-pressure",
          move: "d2d4",
          evidence: "The move creates two attacked valuable targets.",
        },
      ],
      complexity: 70,
      opponentBand: "club",
      player,
    });

    expect(report.objectivelyLeadingMove).toBe("e2e4");
    expect(report.candidates[0].engineRank).toBe(1);
    expect(report.candidates[1].personalRisk).not.toBeNull();
    expect(report.personalizationEvidence).toBeGreaterThan(0);
  });

  it("builds transparent blunder causality without claiming intent", () => {
    const cause = explainBlunderCausality({
      playedMove: "Nf7?",
      bestMove: "Qd2",
      lossCp: 230,
      patternLabel: "Fork allowed",
      player,
    });
    expect(cause.severity).toBe("blunder");
    expect(cause.immediateCause).toContain("230cp");
    expect(cause.trainingTarget.toLowerCase()).toContain("tactical");
    expect(cause.likelyHumanFactor).toContain("correlation");
  });
});
