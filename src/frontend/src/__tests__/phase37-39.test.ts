import {
  coachCanAccess,
  createCoachShareGrant,
  revokeCoachShareGrant,
} from "@/lib/ecosystem/coach-marketplace";
import {
  CHESSANVIL_PROTOCOL_VERSION,
  sanitizeModuleOutcome,
  validateTrainingModuleManifest,
} from "@/lib/ecosystem/training-module-protocol";
import { buildUnifiedChessIdentity } from "@/lib/identity/unified-chess-identity";
import {
  buildIntegratedChessDigitalTwin,
  predictTwinDecision,
  recordTwinOutcome,
  twinCalibrationFromEvents,
} from "@/lib/intelligence/chess-digital-twin";
import {
  type BenchmarkAttempt,
  type IndependentBenchmarkItem,
  benchmarkIsolationIsValid,
  buildGeneralizationReports,
  buildIndependentBenchmarkReports,
  deriveBenchmarkTransferObservations,
} from "@/lib/intelligence/generalization";
import {
  masterLibraryIsRightsSafe,
  matchMasterPositions,
} from "@/lib/intelligence/master-game-matching";
import { buildPredictiveWeaknesses } from "@/lib/intelligence/predictive-weakness";
import {
  SUBJECTIVE_EVIDENCE_KEY,
  buildConfidenceCalibration,
  captureConfidenceDecision,
  captureCriticalMomentMemory,
  captureRecallBeforeReveal,
  readSubjectiveEvidence,
} from "@/lib/intelligence/subjective-evidence";
import {
  buildChessSkillPassport,
  passportCanShare,
} from "@/lib/player/skill-passport";
import {
  createOtbGame,
  otbWorkflowStatus,
} from "@/lib/preparation/otb-companion";
import {
  compareWithCohort,
  defaultResearchConsent,
  prepareResearchContribution,
} from "@/lib/research/network-learning";
import { describe, expect, it } from "vitest";

const now = Date.parse("2026-10-01T20:00:00Z");

const playerOS = {
  generatedAt: new Date(now).toISOString(),
  dimensions: [
    {
      id: "calculation",
      label: "Calculation",
      score: 58,
      evidence: 12,
      confidence: "high",
      detail: "",
    },
    {
      id: "defense",
      label: "Defense",
      score: 61,
      evidence: 10,
      confidence: "moderate",
      detail: "",
    },
  ],
  decisionLatency: {
    criticalSeconds: 18,
    ordinarySeconds: 24,
    criticalToOrdinaryRatio: 0.75,
    evidence: 10,
  },
  confidenceCalibration: 57,
  calculationCollapseRisk: 67,
  riskTolerance: 52,
  clockManagement: 55,
  conversionResilience: 62,
  defensiveResilience: 58,
  memoryStability: 64,
  adaptationReadiness: 70,
  recurringFailureSignature: "candidate omission under clock pressure",
  summary: "fixture",
} as any;

const omega = {
  digitalTwin: {
    generatedAt: new Date(now).toISOString(),
    uncertaintyBurden: 38,
  },
  predictionErrors: [{ absoluteError: 18 }],
} as any;

const capability = {
  groups: [
    {
      id: "opening",
      label: "Opening ability",
      score: 63,
      children: [
        {
          id: "opening-recall",
          label: "Opening recall",
          score: 61,
          evidence: 8,
          confidence: "moderate",
        },
      ],
    },
    {
      id: "practical",
      label: "Practical chess",
      score: 60,
      children: [
        {
          id: "defense",
          label: "Defense",
          score: 58,
          evidence: 8,
          confidence: "moderate",
        },
        {
          id: "conversion",
          label: "Conversion",
          score: 62,
          evidence: 8,
          confidence: "moderate",
        },
      ],
    },
  ],
  curriculum: [],
  summary: "fixture",
} as any;

const calculation = {
  candidateGeneration: 54,
  forcingMoveDetection: 62,
  opponentResourceDetection: 49,
  visualization: 61,
  calculationDepth: 56,
  evaluationAccuracy: 64,
  searchDiscipline: 53,
  searchEfficiency: 57,
  confidenceCalibration: 55,
  primaryFailure: "candidate omission",
  evidence: 14,
} as any;

const positions = [
  {
    id: "position:1",
    fen: "8/8/8/8/8/8/8/K6k w - - 0 1",
    phase: "middlegame",
    structure: "closed locked center",
    tacticalDensity: 48,
    candidateEntropy: 72,
    strategicHorizon: 70,
    transformationProbability: 76,
    evaluationFragility: 52,
    errorSensitivity: 66,
    personalDifficulty: 74,
    practicalDifficulty: 70,
    evidence: 5,
    signature: "fixture",
  },
] as any;

const records = [
  {
    repertoireStatus: "player-deviation",
    defensiveMisses: 1,
    conversionFailures: 1,
    phaseScores: { opening: 60, middlegame: 52, endgame: 48 },
    clock: { samples: 8 },
  },
] as any;

const graph = { totalEvidence: 32 } as any;

const twin = buildIntegratedChessDigitalTwin({
  omega,
  playerOS,
  capability,
  calculation,
  graph,
  positions,
  records,
  now,
});

describe("Phase 37 core moat", () => {
  it("builds and calibrates the integrated Chess Digital Twin deterministically", () => {
    const second = buildIntegratedChessDigitalTwin({
      omega,
      playerOS,
      capability,
      calculation,
      graph,
      positions,
      records,
      now,
    });
    expect(second).toEqual(twin);
    expect(twin.tendencies.length).toBeGreaterThan(0);
    const prediction = predictTwinDecision(
      twin,
      {
        phase: "middlegame",
        structure: "closed center",
        tacticalDensity: 55,
        candidateEntropy: 78,
        transformationProbability: 75,
        kingExposure: 65,
        pawnBreakPressure: 72,
        clockPressure: 80,
        repertoireFamiliarity: 25,
        materialSimplificationAvailable: true,
      },
      now,
    );
    expect(prediction.state).toBe("predicted");
    expect(prediction.supportingEvidence.length).toBeGreaterThan(0);
    const event = {
      id: "e1",
      predictedRisk: prediction.risk,
      outcomeOccurred: true,
      observedAt: new Date(now).toISOString(),
      contextSignature: prediction.contextSignature,
    };
    expect(twinCalibrationFromEvents([event])).toBeGreaterThanOrEqual(0);
    expect(recordTwinOutcome(prediction, true, now)[0]?.contextSignature).toBe(
      prediction.contextSignature,
    );
  });

  it("predicts weaknesses with evidence and proactive actions", () => {
    const predictions = buildPredictiveWeaknesses({
      twin,
      playerOS,
      calculation,
      positions,
      records,
    });
    expect(predictions.length).toBeGreaterThan(0);
    expect(
      predictions.every(
        (item) =>
          item.state === "predicted" &&
          item.evidenceSummary.length > 0 &&
          item.proactiveTraining.length > 0,
      ),
    ).toBe(true);
  });

  it("separates training from near/far/novel transfer and benchmark contamination", () => {
    const observations = [
      {
        id: "t",
        skillId: "calculation",
        level: "training",
        score: 88,
        occurredAt: new Date(now).toISOString(),
        positionId: "trained",
        source: "exercise",
      },
      {
        id: "n1",
        skillId: "calculation",
        level: "near",
        score: 82,
        occurredAt: new Date(now).toISOString(),
        positionId: "near",
        source: "benchmark",
      },
      {
        id: "f1",
        skillId: "calculation",
        level: "far",
        score: 71,
        occurredAt: new Date(now).toISOString(),
        positionId: "far",
        source: "benchmark",
      },
      {
        id: "v1",
        skillId: "calculation",
        level: "novel",
        score: 68,
        occurredAt: new Date(now).toISOString(),
        positionId: "novel",
        source: "benchmark",
      },
    ] as any;
    const report = buildGeneralizationReports(observations)[0];
    expect(report.verdict).not.toBe("memorized");

    const item: IndependentBenchmarkItem = {
      id: "b1",
      skillId: "calculation",
      positionId: "novel",
      hiddenFromTraining: true,
      difficulty: 70,
      version: 1,
    };
    const attempts: BenchmarkAttempt[] = [
      {
        id: "a1",
        benchmarkId: "b1",
        skillId: "calculation",
        score: 80,
        attemptedAt: "2026-09-01T00:00:00Z",
        revealedToTrainingAt: null,
      },
      {
        id: "a2",
        benchmarkId: "b1",
        skillId: "calculation",
        score: 70,
        attemptedAt: "2026-09-02T00:00:00Z",
        revealedToTrainingAt: null,
      },
      {
        id: "a3",
        benchmarkId: "b1",
        skillId: "calculation",
        score: 75,
        attemptedAt: "2026-09-03T00:00:00Z",
        revealedToTrainingAt: null,
      },
    ];
    expect(benchmarkIsolationIsValid(item, ["trained"])).toBe(true);
    expect(
      buildIndependentBenchmarkReports([item], attempts)[0]?.trustworthy,
    ).toBe(false);
    expect(deriveBenchmarkTransferObservations([item], attempts)).toHaveLength(
      1,
    );
  });

  it("keeps recall/confidence subjective evidence pre-feedback and measurable", () => {
    window.localStorage.removeItem(SUBJECTIVE_EVIDENCE_KEY);
    const recall = captureRecallBeforeReveal({
      gameKey: "g1",
      whereGameChanged: "move 22",
      worriedMove: "...f5",
      now,
    });
    captureCriticalMomentMemory({
      gameKey: "g1",
      tags: ["unsure", "time-pressure"],
      captureOrder: "before-engine",
      now: now + 1,
    });
    captureConfidenceDecision({
      positionId: "p1",
      confidence: "certain",
      quality: 30,
      engineRevealed: false,
      now: now + 2,
    });
    captureConfidenceDecision({
      positionId: "p2",
      confidence: "unsure",
      quality: 90,
      engineRevealed: false,
      now: now + 3,
    });
    expect(recall.captureOrder).toBe("before-engine");
    expect(recall.immutableAfterEngine).toBe(true);
    const file = readSubjectiveEvidence();
    const calibration = buildConfidenceCalibration(file.confidence);
    expect(calibration.incorrectButCertain).toBe(1);
    expect(calibration.correctButDistrusted).toBe(1);
  });
});

describe("Phase 38 advanced player value", () => {
  const pgn = `[Event "OTB"]\n[Date "2026.10.01"]\n[White "Me"]\n[Black "Opponent"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *`;

  it("normalizes sources, deduplicates PGNs and keeps provenance", () => {
    const imported = {
      id: "import-1",
      source: "paste",
      pgn,
      white: "Me",
      black: "Opponent",
      result: "*",
      date: "2026.10.01",
      plies: 4,
      playerColor: "white",
      importedAt: new Date(now).toISOString(),
      reviewState: "queued",
      reviewError: null,
    } as any;
    const identity = buildUnifiedChessIdentity({
      imported: [imported, { ...imported, id: "import-2", source: "lichess" }],
      localGames: [],
      otbGames: [
        {
          id: "otb-1",
          pgn,
          playedAt: "2026.10.01",
          playerColor: "white",
          opponent: "Opponent",
          enteredAt: new Date(now).toISOString(),
        },
      ],
      reviews: [],
      now,
    });
    expect(identity.games).toHaveLength(1);
    expect(identity.deduplicatedCount).toBe(2);
    expect(identity.games[0]?.sources.length).toBeGreaterThanOrEqual(2);
    expect(identity.provenanceComplete).toBe(true);
  });

  it("ingests legal OTB games and exposes workflow state", () => {
    const game = createOtbGame({
      pgn,
      opponent: "Opponent",
      preGamePriorities: ["manage clock"],
      criticalTags: ["unsure"],
      now,
    });
    expect(game.plies).toBe(4);
    expect(otbWorkflowStatus(game).recallBeforeReveal).toBe("missing");
  });

  it("accepts master-game matching only from rights-safe libraries", () => {
    const safe = [
      {
        id: "m1",
        gameId: "g1",
        title: "Licensed example",
        fen: "8/8/8/8/8/8/8/K6k w - - 0 1",
        phase: "middlegame",
        structure: "closed locked center",
        tacticalDensity: 50,
        transformationProbability: 72,
        strategicHorizon: 68,
        lesson: "Compare defensive resources before simplifying.",
        rights: "licensed",
        sourceLabel: "licensed fixture",
        sourceUrl: undefined,
      },
    ] as any;
    const weakness = { ...positions[0], id: "weakness:1" } as any;
    expect(masterLibraryIsRightsSafe(safe)).toBe(true);
    expect(matchMasterPositions(weakness, safe)).toHaveLength(1);
    expect(
      masterLibraryIsRightsSafe([{ ...safe[0], rights: "unknown" }] as any),
    ).toBe(false);
  });

  it("keeps Skill Passport private by default and multi-dimensional", () => {
    const identity = {
      games: Array.from({ length: 30 }, (_, index) => ({ id: String(index) })),
      sourceCounts: {
        chesscom: 20,
        lichess: 10,
        "imported-pgn": 0,
        otb: 0,
        manual: 0,
        chessanvil: 0,
        "review-ledger": 0,
      },
      rawEvidenceCount: 30,
    } as any;
    const passport = buildChessSkillPassport({
      capability,
      playerOS,
      repertoire: [],
      generalization: [],
      identity,
      now,
    });
    expect(passport.visibility).toBe("private");
    expect(passport.singleRating).toBeNull();
    expect(passportCanShare(passport)).toBe(false);
  });
});

describe("Phase 39 network/platform safeguards", () => {
  it("requires research opt-in and prepares aggregate-only contributions", () => {
    const off = defaultResearchConsent(now);
    expect(
      prepareResearchContribution({
        consent: off,
        playerOS,
        generalization: [],
        evidenceCount: 50,
        now,
      }),
    ).toBeNull();
    const on = {
      ...off,
      enabled: true,
      scopes: {
        aggregateTrainingOutcomes: true,
        aggregateRetention: true,
        aggregateTransfer: true,
        aggregateCohorts: true,
      },
    };
    const contribution = prepareResearchContribution({
      consent: on,
      playerOS,
      generalization: [],
      evidenceCount: 50,
      now,
    });
    expect(contribution?.rawGamesIncluded).toBe(false);
    expect(contribution?.rawNotesIncluded).toBe(false);
    expect(contribution?.stableUserIdIncluded).toBe(false);
  });

  it("suppresses undersized cohorts and labels comparisons as diagnostics", () => {
    const criteria = { skillId: "defense", ratingBand: "1600-1799" };
    const hidden = compareWithCohort(
      54,
      [
        {
          id: "c1",
          label: "x",
          sample: 19,
          criteria,
          mean: 71,
          spread: 12,
          uncertainty: 20,
        },
      ],
      criteria,
    );
    expect(hidden.available).toBe(false);
    const shown = compareWithCohort(
      54,
      [
        {
          id: "c2",
          label: "x",
          sample: 25,
          criteria,
          mean: 71,
          spread: 12,
          uncertainty: 18,
        },
      ],
      criteria,
    );
    expect(shown.available).toBe(true);
    expect(shown.message).toContain("not a leaderboard");
  });

  it("makes coach access explicit, scoped and revocable", () => {
    const grant = createCoachShareGrant({
      coachId: "coach-1",
      permissions: ["passport-summary"],
      now,
    });
    expect(coachCanAccess(grant, "passport-summary", now + 1000)).toBe(true);
    expect(coachCanAccess(grant, "raw-pgn", now + 1000)).toBe(false);
    expect(
      coachCanAccess(
        revokeCoachShareGrant(grant, now + 2000),
        "passport-summary",
        now + 3000,
      ),
    ).toBe(false);
  });

  it("keeps creator modules sandboxed and the SDK internal", () => {
    const manifest = {
      protocolVersion: CHESSANVIL_PROTOCOL_VERSION,
      id: "defense-lab",
      title: "Defense Lab",
      creatorLabel: "Approved coach",
      skillsTrained: ["defense"],
      prerequisites: [],
      positionDnaCategories: ["king-safety"],
      difficulty: 3,
      estimatedMinutes: 25,
      evidenceGenerated: ["attempt"],
      learningObjectives: ["Find defensive resources"],
      networkAccess: false,
      backendAccess: false,
      rawAccountAccess: false,
    } as any;
    expect(validateTrainingModuleManifest(manifest).valid).toBe(true);
    expect(
      validateTrainingModuleManifest({
        ...manifest,
        networkAccess: true,
      } as any).valid,
    ).toBe(false);
    const outcome = sanitizeModuleOutcome({
      protocolVersion: CHESSANVIL_PROTOCOL_VERSION,
      moduleId: "defense-lab",
      exerciseId: "x",
      skillId: "defense!!",
      score: 140,
      evidenceKind: "attempt",
      occurredAt: "bad-date",
      source: "sandboxed-module",
    });
    expect(outcome.score).toBe(100);
    expect(outcome.skillId).toBe("defense");
  });
});
