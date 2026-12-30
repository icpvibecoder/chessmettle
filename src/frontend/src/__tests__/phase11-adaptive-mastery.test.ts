import type { MistakeDnaCluster } from "@/lib/player/personal-chess-brain";
import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import { buildAdaptiveMasteryPlan } from "@/lib/training/adaptive-mastery";
import type { StoredMistake } from "@/lib/training/mistake-library";
import { describe, expect, it } from "vitest";

const model: PlayerIntelligenceModel = {
  generatedAt: "2026-01-01T00:00:00.000Z",
  mastery: 60,
  reviewedGames: 4,
  trainingEvents: 5,
  skills: [
    {
      id: "tactical-vision",
      label: "Tactical vision",
      score: 42,
      evidence: 12,
      confidence: "medium",
      trend: "stable",
      detail: "test",
    },
    {
      id: "opening-recall",
      label: "Opening recall",
      score: 78,
      evidence: 12,
      confidence: "medium",
      trend: "up",
      detail: "test",
    },
  ],
  strongest: null,
  priorities: [],
  fingerprint: {
    primaryPattern: "fork-threat",
    dangerPhase: "middlegame",
    typicalFirstCriticalPly: 20,
    conversionRisk: 20,
    defensiveRisk: 30,
    timeSignal: null,
    summary: "test",
  },
};

const mistake: StoredMistake = {
  id: "m1",
  fingerprint: "fp",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastSeenAt: "2026-01-01T00:00:00.000Z",
  fen: "8/8/8/8/8/8/4K3/7k w - - 0 1",
  playedMove: "Ke3",
  bestMove: "e2f2",
  bestMoveSan: "Kf2",
  quality: "blunder",
  lossCp: 300,
  pattern: "fork-threat",
  patternLabel: "Fork threat",
  explanation: "test",
  openingSlug: null,
  openingName: null,
  occurrences: 4,
  attempts: 1,
  successes: 0,
  streak: 0,
  intervalDays: 1,
  nextReviewAt: "2025-01-01T00:00:00.000Z",
  lastAttemptAt: null,
};

const dna: MistakeDnaCluster[] = [
  {
    key: "fork-threat",
    pattern: "fork-threat",
    label: "Fork threat",
    occurrences: 5,
    severe: 3,
    phases: { middlegame: 4 },
    openings: [],
    latestSeenAt: "2026-01-01T00:00:00.000Z",
    summary: "test",
  },
];

describe("Phase 11 adaptive mastery", () => {
  it("raises priority for weak skills with recurring due mistakes", () => {
    const plan = buildAdaptiveMasteryPlan({
      model,
      mistakes: [mistake],
      dna,
      now: new Date("2026-01-02T00:00:00.000Z"),
    });
    expect(plan.weakest?.id).toBe("tactical-vision");
    expect(plan.weakest?.priority).toBeGreaterThan(50);
    expect(plan.session[0]?.kind).toBe("mistake");
  });
});
