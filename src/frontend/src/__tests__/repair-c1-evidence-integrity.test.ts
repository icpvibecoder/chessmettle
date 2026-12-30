import { INDEPENDENT_BENCHMARKS } from "@/data/independent-benchmarks";
import { buildConversionDefenseReport } from "@/lib/chess/conversion-defense-lab";
import {
  createInitialState,
  inCheck,
  opposite,
} from "@/lib/chess/game-controller";
import {
  type BenchmarkAttempt,
  buildIndependentBenchmarkReports,
  deriveBenchmarkTransferObservations,
  deriveTransferObservations,
} from "@/lib/intelligence/generalization";
import { automatedReviewPgn } from "@/lib/player/automated-review";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import { buildRepertoireIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import { buildCalculationFingerprint } from "@/lib/training/calculation-profiler";
import { buildEndgameMastery } from "@/lib/training/endgame-mastery";
import type { StoredMistake } from "@/lib/training/mistake-library";
import { EMPTY_TRAINING_PROGRESS } from "@/lib/training/progress";
import { buildRetentionModel } from "@/lib/training/retention-engine";
import { validateTrainingLine } from "@/lib/training/trainer-integrity";
import { describe, expect, it } from "vitest";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Repair C1 evidence integrity", () => {
  it("rejects empty and illegal trainer solutions before evidence can be created", () => {
    expect(validateTrainingLine(START, []).valid).toBe(false);
    expect(validateTrainingLine(START, ["e2e5"]).valid).toBe(false);
    expect(validateTrainingLine(START, ["e2e4", "e7e5"]).valid).toBe(true);
  });

  it("fails closed when objective engine review is unavailable", async () => {
    await expect(
      automatedReviewPgn("1. f3 e5 2. g4 Qh4# 0-1", async () => null),
    ).rejects.toThrow(/unavailable/i);
  });

  it("does not infer observations from predicted transfer effects", () => {
    expect(
      deriveTransferObservations({
        effects: [
          { skillId: "calculation", immediate: 80, transfer: 70, delayed: 65 },
        ],
      }),
    ).toEqual([]);
  });

  it("requires distinct first-blind benchmark items for trustworthy transfer", () => {
    const item = INDEPENDENT_BENCHMARKS[0];
    const attempts: BenchmarkAttempt[] = [1, 2, 3].map((n) => ({
      id: `repeat-${n}`,
      benchmarkId: item.id,
      skillId: item.skillId,
      score: 100,
      attemptedAt: `2026-10-0${n}T00:00:00Z`,
      revealedToTrainingAt: null,
      firstAttempt: n === 1,
    }));
    const report = buildIndependentBenchmarkReports(
      [...INDEPENDENT_BENCHMARKS],
      attempts,
    ).find((row) => row.skillId === item.skillId);
    expect(report?.trustworthy).toBe(false);
    expect(report?.distinctBlindItems).toBe(1);
    expect(
      deriveBenchmarkTransferObservations(
        [...INDEPENDENT_BENCHMARKS],
        attempts,
      ),
    ).toHaveLength(1);
  });

  it("keeps all benchmark starting positions legal for the side not moving", () => {
    for (const item of INDEPENDENT_BENCHMARKS) {
      const state = createInitialState(item.positionId);
      expect(inCheck(state.board, opposite(state.turn)), item.id).toBe(false);
    }
  });

  it("keeps unmeasured coaching values unknown instead of assigning midpoint scores", () => {
    const endgames = buildEndgameMastery({
      mistakes: [],
      records: [],
      progress: EMPTY_TRAINING_PROGRESS,
    });
    expect(endgames.every((item) => item.mastery === null)).toBe(true);
    const genericEndgameEvidence = buildEndgameMastery({
      mistakes: [
        {
          pattern: "endgame-technique",
          patternLabel: "Endgame technique",
        } as any,
      ],
      records: [{ phaseScores: { endgame: 95 } } as any],
      progress: EMPTY_TRAINING_PROGRESS,
    });
    expect(genericEndgameEvidence.every((item) => item.mastery === null)).toBe(
      true,
    );
    const calculation = buildCalculationFingerprint([]);
    expect(calculation.evidence).toBe(0);
    expect(calculation.primaryFailure).toBe("insufficient evidence");
    const entry = {
      id: "empty",
      openingSlug: "empty",
      openingName: "Empty",
      eco: "A00",
      color: "white",
      lineName: "Main",
      moves: ["e2e4"],
      note: "",
      source: "main",
      createdAt: "2026-10-01T00:00:00Z",
      updatedAt: "2026-10-01T00:00:00Z",
    } as RepertoireEntry;
    const repertoire = buildRepertoireIntelligence({
      entries: [entry],
      records: [],
      progress: EMPTY_TRAINING_PROGRESS,
    });
    expect(repertoire[0]?.recall).toBeNull();
    expect(repertoire[0]?.understanding).toBeNull();
    expect(repertoire[0]?.handling).toBeNull();
    expect(repertoire[0]?.risk).toBeNull();
    const conversion = buildConversionDefenseReport([]);
    expect(conversion.conversionScore).toBeNull();
    expect(conversion.defenseScore).toBeNull();
  });

  it("keeps retention due dates fixed when no new practice event occurs", () => {
    const mistake = {
      id: "m1",
      fingerprint: "m1",
      createdAt: "2026-01-01T00:00:00Z",
      lastSeenAt: "2026-01-01T00:00:00Z",
      fen: START,
      playedMove: "e2e4",
      bestMove: "d2d4",
      bestMoveSan: "d4",
      quality: "mistake",
      lossCp: 150,
      pattern: "calculation",
      patternLabel: "Calculation",
      explanation: "",
      openingSlug: null,
      openingName: null,
      occurrences: 1,
      attempts: 3,
      successes: 2,
      streak: 2,
      intervalDays: 7,
      nextReviewAt: "2026-01-08T00:00:00Z",
      lastAttemptAt: "2026-01-01T00:00:00Z",
    } satisfies StoredMistake;
    const day1 = buildRetentionModel(
      [mistake],
      Date.parse("2026-10-06T00:00:00Z"),
    )[0];
    const day2 = buildRetentionModel(
      [mistake],
      Date.parse("2026-10-07T00:00:00Z"),
    )[0];
    expect(day1.nextReviewAt).toBe("2026-01-08T00:00:00Z");
    expect(day2.nextReviewAt).toBe(day1.nextReviewAt);
  });
});
