import { buildMetaCoach } from "@/lib/training/meta-coach";
import { buildMetaCoachOmega } from "@/lib/training/meta-coach-omega";
import { describe, expect, it } from "vitest";

const capability = {
  groups: [
    {
      id: "calculation",
      label: "Calculation",
      score: 58,
      children: [
        {
          id: "candidates",
          label: "Candidate generation",
          score: 48,
          evidence: 12,
          confidence: "high",
        },
        {
          id: "resources",
          label: "Opponent resources",
          score: 42,
          evidence: 11,
          confidence: "high",
        },
      ],
    },
    {
      id: "endgame",
      label: "Endgames",
      score: 76,
      children: [
        {
          id: "rook",
          label: "Rook endings",
          score: 76,
          evidence: 15,
          confidence: "high",
        },
      ],
    },
    {
      id: "practical",
      label: "Practical chess",
      score: 67,
      children: [
        {
          id: "conversion",
          label: "Conversion",
          score: 61,
          evidence: 8,
          confidence: "moderate",
        },
      ],
    },
  ],
  curriculum: [],
  summary: "fixture",
};
const graph = {
  nodes: [
    {
      id: "pattern:calc",
      kind: "pattern",
      label: "Calculation",
      evidence: 14,
      successes: 3,
      failures: 9,
      lastSeenAt: "2026-09-30T00:00:00.000Z",
    },
  ],
  edges: [],
  trails: [
    {
      id: "trail:calc",
      title: "Calculation",
      evidence: 16,
      confidence: "high",
      trend: "stable",
      nodes: ["pattern:calc", "phase:middlegame"],
      explanation: "fixture",
    },
  ],
  totalEvidence: 20,
  summary: "fixture",
};
const mri = {
  findings: [
    {
      id: "calculation",
      title: "Calculation",
      score: 58,
      severity: 75,
      evidence: 23,
      confidence: "established",
      trend: "stable",
      expectedReturn: 88,
      explanation: "fixture",
    },
    {
      id: "endgame",
      title: "Endgames",
      score: 76,
      severity: 32,
      evidence: 15,
      confidence: "high",
      trend: "improving",
      expectedReturn: 45,
      explanation: "fixture",
    },
    {
      id: "practical",
      title: "Practical chess",
      score: 67,
      severity: 55,
      evidence: 8,
      confidence: "moderate",
      trend: "stable",
      expectedReturn: 68,
      explanation: "fixture",
    },
  ],
  effects: [
    {
      id: "calculation:resource",
      label: "calculation: opponent resources",
      baseline: 52,
      recent: 55,
      change: 3,
      evidence: 8,
      verdict: "flat",
    },
    {
      id: "endgame:rook",
      label: "endgame: rook endings",
      baseline: 60,
      recent: 78,
      change: 18,
      evidence: 10,
      verdict: "improving",
    },
  ],
  highestReturn: null,
  summary: "fixture",
};
const retention = [
  {
    id: "calculation",
    label: "Calculation",
    probability: 56,
    level: 2 as const,
    state: "unstable" as const,
    nextReviewAt: "2026-10-02T00:00:00.000Z",
    reason: "fixture",
  },
  {
    id: "rook",
    label: "Rook endings",
    probability: 89,
    level: 4 as const,
    state: "mastered" as const,
    nextReviewAt: "2026-10-10T00:00:00.000Z",
    reason: "fixture",
  },
];
const calculation = {
  candidateGeneration: 48,
  forcingMoveDetection: 62,
  opponentResourceDetection: 42,
  visualization: 64,
  calculationDepth: 58,
  evaluationAccuracy: 55,
  searchDiscipline: 59,
  searchEfficiency: 52,
  confidenceCalibration: 61,
  evidence: 12,
  primaryFailure: "opponent-resource blindness",
};

function base() {
  return buildMetaCoach({
    capability: capability as never,
    graph: graph as never,
    mri: mri as never,
    retention,
    calculation: calculation as never,
    now: Date.parse("2026-10-01T12:00:00.000Z"),
  });
}

describe("Phase 33 EXTREME Omega", () => {
  it("builds a deterministic digital twin and shadow curricula", () => {
    const omegaA = buildMetaCoachOmega({
      base: base(),
      now: Date.parse("2026-10-01T12:00:00.000Z"),
    });
    const omegaB = buildMetaCoachOmega({
      base: base(),
      now: Date.parse("2026-10-01T12:00:00.000Z"),
    });
    expect(omegaA).toEqual(omegaB);
    expect(omegaA.digitalTwin.skills[0]?.skillId).toBe("calculation");
    expect(omegaA.shadowCurricula.length).toBeGreaterThanOrEqual(3);
    expect(omegaA.shadowCurricula[0]!.robustScore).toBeGreaterThanOrEqual(0);
  });

  it("keeps champion/challenger promotion evidence-gated", () => {
    const omega = buildMetaCoachOmega({
      base: base(),
      now: Date.parse("2026-10-01T12:00:00.000Z"),
    });
    expect(omega.champion).not.toBeNull();
    expect(omega.challenger).not.toBeNull();
    if (omega.challenger?.promote) {
      expect(omega.challenger.evidence).toBeGreaterThanOrEqual(4);
      expect(omega.challenger.regret).toBeLessThanOrEqual(35);
    }
  });

  it("exposes falsifiers, Pareto tradeoffs, prediction errors, dosage and safe-mode logic", () => {
    const omega = buildMetaCoachOmega({
      base: base(),
      now: Date.parse("2026-10-01T12:00:00.000Z"),
    });
    expect(omega.falsification.length).toBeGreaterThan(0);
    expect(omega.pareto.some((point) => point.onFrontier)).toBe(true);
    expect(omega.predictionErrors.length).toBeGreaterThan(0);
    expect(omega.dosage[0]!.minimumEffectiveMinutes).toBeLessThan(
      omega.dosage[0]!.maximumUsefulMinutes,
    );
    expect(["off", "guarded", "active"]).toContain(omega.safeMode.state);
  });
});
