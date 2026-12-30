import { buildCalculationFingerprint } from "@/lib/training/calculation-profiler";
import { summarizeEvidence } from "@/lib/training/evidence-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";
import { buildRetentionModel } from "@/lib/training/retention-engine";
import { describe, expect, it } from "vitest";

describe("Phase 17-18 deterministic learning evidence", () => {
  it("weights recent evidence and exposes confidence", () => {
    const now = Date.now();
    const summary = summarizeEvidence(
      [
        {
          id: "a",
          occurredAt: new Date(now - 2 * 86_400_000).toISOString(),
          weight: 2,
          success: false,
          source: "training",
          label: "Lucena",
        },
        {
          id: "b",
          occurredAt: new Date(now - 1 * 86_400_000).toISOString(),
          weight: 2,
          success: true,
          source: "training",
          label: "Lucena",
        },
      ],
      now,
    );
    expect(summary.evidence).toBe(2);
    expect(summary.weightedEvidence).toBeGreaterThan(2);
  });

  it("distinguishes calculation-process weaknesses", () => {
    const fp = buildCalculationFingerprint([
      {
        id: "x",
        fen: "8/8/8/8/8/8/8/K6k w - - 0 1",
        occurredAt: new Date().toISOString(),
        candidates: ["a1a2"],
        expectedReply: "h1h2",
        intendedLine: ["a1a2"],
        evaluation: 0,
        engineEvaluationCp: 0,
        confidence: 95,
        thinkingSeconds: 80,
        solution: ["a1a2", "h1h2", "a2a3"],
        score: 33,
      },
    ]);
    expect(fp.candidateGeneration).toBeNull();
    expect(fp.evidence).toBe(0);
    expect(fp.measured).toBe(false);
  });

  it("returns relapsing/retraining retention state from failed review history", () => {
    const mistake = {
      id: "m",
      fingerprint: "m",
      createdAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
      fen: "8/8/8/8/8/8/8/K6k w - - 0 1",
      playedMove: "Ka2",
      bestMove: "a1b1",
      bestMoveSan: null,
      quality: "mistake",
      lossCp: 120,
      pattern: "endgame-technique",
      patternLabel: "Opposition",
      explanation: "",
      openingSlug: null,
      openingName: null,
      occurrences: 4,
      attempts: 5,
      successes: 1,
      streak: 0,
      intervalDays: 1,
      nextReviewAt: new Date().toISOString(),
      lastAttemptAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
    } as StoredMistake;
    const result = buildRetentionModel([mistake]);
    expect(["relapsing", "retraining"]).toContain(result[0]?.state);
  });
});
