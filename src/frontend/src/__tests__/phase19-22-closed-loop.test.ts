import { buildCapabilityModel } from "@/lib/player/capability-model-v2";
import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import { buildRepertoireIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import type { TrainingProgress } from "@/lib/training/progress";
import { describe, expect, it } from "vitest";

describe("Phase 19-22 closed-loop models", () => {
  it("separates recall, understanding and position handling", () => {
    const entry = {
      id: "w:test:main",
      openingSlug: "test",
      openingName: "Test Opening",
      eco: "A00",
      color: "white",
      lineName: "Main",
      moves: ["e2e4"],
      note: "",
      source: "main",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as RepertoireEntry;
    const progress = {
      puzzleAttempts: 0,
      puzzleSolved: 0,
      puzzleThemeMisses: {},
      openingAttempts: { test: 10 },
      openingSuccesses: { test: 5 },
      endgameAttempts: {},
      endgameSuccesses: {},
      analysisMistakes: 0,
    } as TrainingProgress;
    const result = buildRepertoireIntelligence({
      entries: [entry],
      records: [],
      progress,
    });
    expect(result[0]?.recall).toBe(50);
    expect(result[0]?.understanding).toBeNull();
    expect(result[0]?.handling).toBeNull();
  });

  it("builds a hierarchical capability model and a prioritized curriculum", () => {
    const model = {
      generatedAt: new Date().toISOString(),
      mastery: 60,
      reviewedGames: 0,
      trainingEvents: 0,
      skills: [
        {
          id: "tactical-vision",
          label: "Tactical vision",
          score: 70,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "calculation",
          label: "Calculation",
          score: 60,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "opening-recall",
          label: "Opening recall",
          score: 65,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "middlegame",
          label: "Middlegame",
          score: 62,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "endgame",
          label: "Endgame",
          score: 58,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "conversion",
          label: "Conversion",
          score: 55,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "defense",
          label: "Defence",
          score: 50,
          evidence: 5,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
        {
          id: "time-management",
          label: "Time management",
          score: 67,
          evidence: 2,
          confidence: "low",
          trend: "stable",
          detail: "",
        },
      ],
      strongest: null,
      priorities: [],
      fingerprint: {
        primaryPattern: null,
        dangerPhase: null,
        typicalFirstCriticalPly: null,
        conversionRisk: 0,
        defensiveRisk: 0,
        timeSignal: null,
        summary: "",
      },
    } as PlayerIntelligenceModel;
    const capability = buildCapabilityModel({
      model,
      calculation: {
        candidateGeneration: 50,
        forcingMoveDetection: 55,
        opponentResourceDetection: 35,
        visualization: 60,
        calculationDepth: 55,
        evaluationAccuracy: 60,
        searchDiscipline: 47,
        searchEfficiency: 58,
        confidenceCalibration: 50,
        primaryFailure: "opponent-resource blindness",
        evidence: 5,
      },
      endgames: [],
      repertoire: [],
      retention: [],
    });
    expect(capability.groups.length).toBe(6);
    expect(capability.curriculum[0]?.priority).toBeGreaterThanOrEqual(
      capability.curriculum.at(-1)?.priority ?? 0,
    );
  });
});
