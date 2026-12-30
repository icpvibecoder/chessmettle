import { buildPlayerIntelligence } from "@/lib/player/player-intelligence";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import { EMPTY_TRAINING_PROGRESS } from "@/lib/training/progress";
import { describe, expect, it } from "vitest";

const record: ReviewLedgerRecord = {
  id: "r1",
  reviewedAt: "2026-10-01T00:00:00.000Z",
  source: "manual",
  playerColor: "white",
  playerResult: "loss",
  whiteName: "Player",
  blackName: "Opponent",
  openingSlug: null,
  openingName: null,
  repertoireStatus: null,
  reviewScore: 62,
  averageLossCp: 96,
  phaseScores: { opening: 82, middlegame: 58, endgame: 66 },
  qualityCounts: { best: 5, good: 8, inaccuracy: 2, mistake: 2, blunder: 1 },
  criticalMoments: [
    {
      ply: 24,
      phase: "middlegame",
      pattern: "calculation",
      patternLabel: "Calculation",
      lossCp: 180,
      beforeFen: "8/8/8/8/8/8/4K3/7k w - - 0 1",
      bestMove: "e2e3",
    },
  ],
  firstCriticalPly: 24,
  conversionFailures: 1,
  defensiveMisses: 0,
  defensiveResourcesFound: 1,
  clock: {
    samples: 0,
    averageMoveSeconds: null,
    openingAverageSeconds: null,
    middlegameAverageSeconds: null,
    endgameAverageSeconds: null,
    criticalAverageSeconds: null,
    nonCriticalAverageSeconds: null,
  },
  plies: 36,
};

describe("Phase 8A Player Intelligence", () => {
  it("builds a bounded evidence-based skill graph and error fingerprint", () => {
    const model = buildPlayerIntelligence({
      records: [record],
      mistakes: [],
      progress: EMPTY_TRAINING_PROGRESS,
      history: [],
      now: "2026-10-01T00:00:00.000Z",
    });
    expect(model.skills).toHaveLength(10);
    expect(model.mastery).toBeGreaterThanOrEqual(1);
    expect(model.mastery).toBeLessThanOrEqual(100);
    expect(model.fingerprint.dangerPhase).toBe("middlegame");
    expect(model.fingerprint.typicalFirstCriticalPly).toBe(24);
  });
});
