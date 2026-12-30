import {
  buildCompetitiveIntelligence,
  buildMatchupPlan,
  buildOpponentDNA,
} from "@/lib/preparation/competitive-intelligence";
import { buildPersonalChessResearchLab } from "@/lib/training/causal-learning";
import {
  buildErrorGenome,
  buildMistakePrecursors,
  buildPlayerOS,
  buildPositionGenome,
} from "@/lib/training/player-os";
import { describe, expect, it } from "vitest";

const now = Date.parse("2026-10-01T12:00:00Z");

const mistake = {
  id: "m1",
  fingerprint: "x",
  createdAt: "2026-09-01T00:00:00Z",
  lastSeenAt: "2026-09-30T00:00:00Z",
  fen: "r1bq1rk1/ppp2ppp/2np1n2/8/2B1P3/2N2N2/PPP2PPP/R1BQ1RK1 w - - 0 8",
  playedMove: "h3",
  bestMove: "e4e5",
  bestMoveSan: "e5",
  quality: "mistake",
  lossCp: 180,
  pattern: "calculation",
  patternLabel: "Calculation",
  explanation: "Stopped before the opponent resource.",
  openingSlug: "italian-game",
  openingName: "Italian Game",
  occurrences: 4,
  attempts: 6,
  successes: 2,
  streak: 0,
  intervalDays: 2,
  nextReviewAt: "2026-10-02T00:00:00Z",
  lastAttemptAt: "2026-09-30T00:00:00Z",
} as const;

const player = {
  generatedAt: "2026-10-01T00:00:00Z",
  mastery: 64,
  reviewedGames: 8,
  trainingEvents: 20,
  skills: [
    {
      id: "calculation",
      label: "Calculation",
      score: 55,
      evidence: 12,
      confidence: "medium",
      trend: "stable",
      detail: "x",
    },
    {
      id: "time-management",
      label: "Time management",
      score: 58,
      evidence: 8,
      confidence: "medium",
      trend: "stable",
      detail: "x",
    },
    {
      id: "conversion",
      label: "Conversion",
      score: 66,
      evidence: 8,
      confidence: "medium",
      trend: "up",
      detail: "x",
    },
    {
      id: "defense",
      label: "Defence",
      score: 61,
      evidence: 8,
      confidence: "medium",
      trend: "stable",
      detail: "x",
    },
  ],
  strongest: null,
  priorities: [],
  fingerprint: {
    primaryPattern: "Calculation",
    dangerPhase: "middlegame",
    typicalFirstCriticalPly: 18,
    conversionRisk: 40,
    defensiveRisk: 45,
    timeSignal: "rushed",
    summary: "x",
  },
} as unknown as Parameters<typeof buildPlayerOS>[0]["player"];

const calculation = {
  candidateGeneration: 58,
  forcingMoveDetection: 60,
  opponentResourceDetection: 48,
  visualization: 62,
  calculationDepth: 55,
  evaluationAccuracy: 64,
  searchDiscipline: 52,
  searchEfficiency: 57,
  confidenceCalibration: 54,
  primaryFailure: "opponent-resource blindness",
  evidence: 12,
};

const records = Array.from({ length: 8 }, (_, index) => ({
  id: `r${index}`,
  reviewedAt: new Date(now - (8 - index) * 86_400_000).toISOString(),
  source: "manual",
  playerColor: "white",
  playerResult: index >= 4 ? "win" : index % 2 ? "loss" : "draw",
  whiteName: "Me",
  blackName: "Opponent",
  openingSlug: "italian-game",
  openingName: "Italian Game",
  repertoireStatus: index < 3 ? "player-deviation" : "on-line",
  reviewScore: 58 + index * 3,
  averageLossCp: 90 - index * 4,
  phaseScores: { opening: 60, middlegame: 55 + index * 2, endgame: 62 },
  qualityCounts: {
    best: 10,
    excellent: 5,
    good: 5,
    inaccuracy: 2,
    mistake: 1,
    blunder: index < 2 ? 1 : 0,
  },
  criticalMoments: [],
  firstCriticalPly: index < 3 ? 18 : 30,
  conversionFailures: index < 3 ? 1 : 0,
  defensiveMisses: index < 2 ? 1 : 0,
  defensiveResourcesFound: index >= 4 ? 1 : 0,
  clock: {
    samples: 20,
    averageMoveSeconds: 20,
    openingAverageSeconds: 12,
    middlegameAverageSeconds: 24,
    endgameAverageSeconds: 18,
    criticalAverageSeconds: 14,
    nonCriticalAverageSeconds: 22,
  },
  plies: 80,
})) as unknown as Parameters<typeof buildPlayerOS>[0]["records"];

const retention = [
  {
    id: "m1",
    label: "Calculation",
    probability: 58,
    level: 3,
    state: "retraining",
    nextReviewAt: "2026-10-03T00:00:00Z",
    reason: "x",
  },
] as unknown as Parameters<typeof buildPlayerOS>[0]["retention"];

const meta = {
  generatedAt: "2026-10-01T00:00:00Z",
  summary: "x",
  skillSignals: [
    {
      id: "calculation",
      label: "Calculation",
      score: 55,
      evidence: 12,
      uncertainty: 35,
      confidence: "high",
      trend: "stable",
      retention: 58,
      persistence: 70,
      learningDebt: 68,
      mastery: "developing",
      halfLifeDays: 20,
      generalization: 52,
      opportunityCost: 30,
      bottleneck: 82,
      expectedCascade: 78,
      rootCauseCandidates: [
        { id: "c", label: "Opponent resources", probability: 72, reason: "x" },
      ],
    },
  ],
  uncertaintyMap: [],
  diagnostics: [
    {
      id: "diag:calculation",
      targetSkillId: "calculation",
      title: "Diagnostic contrast · Calculation",
      rationale: "x",
      informationValue: 80,
      contrast: ["Opponent resources", "Visualization"],
      difficulty: 60,
      contexts: ["familiar"],
    },
  ],
  hypotheses: [
    {
      id: "h1",
      skillId: "calculation",
      cause: "Opponent resources",
      outcome: "Calculation errors",
      probability: 72,
      evidenceFor: [],
      evidenceAgainst: [],
      falsifier: "Novel test",
      status: "untested",
    },
  ],
  contradictions: [],
  scenarios: [
    {
      id: "focused",
      title: "Focused bottleneck",
      items: [
        {
          id: "t1",
          skillId: "calculation",
          label: "Calculation",
          minutes: 18,
          method: "diagnostic",
          expectedGain: 72,
          evidence: 12,
          confidence: "high",
          reason: "x",
        },
      ],
      expectedGain: 72,
      retentionGain: 65,
      transferGain: 61,
      fatigueRisk: 30,
      opportunityCost: 20,
      roi: 74,
    },
  ],
  selectedScenario: null,
  today: [
    {
      id: "t1",
      skillId: "calculation",
      label: "Calculation",
      minutes: 18,
      method: "diagnostic",
      expectedGain: 72,
      evidence: 12,
      confidence: "high",
      reason: "x",
    },
  ],
  policy: {
    version: 1,
    createdAt: "2026-10-01T00:00:00Z",
    reason: "x",
    rules: [],
    score: 70,
    previousScore: null,
  },
  effects: [
    {
      skillId: "calculation",
      baseline: 48,
      immediate: 62,
      transfer: 66,
      delayed: 63,
      verdict: "working",
    },
  ],
  selfAudit: [],
  learningDebt: [],
  maintenance: [],
  ceiling: null,
  strategySwitches: [],
  confidenceChallenges: [],
  escalation: [
    { skillId: "calculation", level: 4, method: "counterfactual", reason: "x" },
  ],
  sessionDesign: {
    warmUp: "x",
    sequence: [],
    ending: "x",
    explanationDosage: "concept-hint",
    autonomyLevel: 3,
    rationale: "x",
  },
  goalOptimization: {
    goals: [],
    conflicts: [],
    weighting: {},
    recommendation: "x",
  },
  antiOvertraining: [],
  diversityFloor: [],
  pathAdjustments: [],
  conceptDifficulty: [],
  failureConditions: [],
  compoundWeaknesses: [],
  habits: [],
  regressionWarnings: [],
  robustnessTests: [],
} as unknown as Parameters<typeof buildPersonalChessResearchLab>[0]["meta"];

const omega = {
  generatedAt: "2026-10-01T00:00:00Z",
  digitalTwin: {
    generatedAt: "2026-10-01T00:00:00Z",
    skills: [
      {
        skillId: "calculation",
        label: "Calculation",
        latentAbility: 58,
        floor: 45,
        ceiling: 78,
        volatility: 40,
        robustness: 62,
        retentionHalfLifeDays: 20,
        responseSensitivity: 72,
        contextSensitivity: 48,
        confidence: "high",
        evidence: 12,
      },
    ],
    learningVelocity: 70,
    adaptationReadiness: 68,
    uncertaintyBurden: 35,
    resilience: 60,
    summary: "x",
  },
  shadowCurricula: [
    {
      id: "shadow:focused",
      title: "Shadow · Focused bottleneck",
      sourceScenarioId: "focused",
      tasks: meta.today,
      replayScore: 72,
      robustScore: 68,
      expectedRegret: 28,
      worstCase: 60,
      bestCase: 80,
      explorationValue: 40,
      dominated: false,
      reason: "x",
    },
  ],
  champion: {
    id: "champion:focused",
    role: "champion",
    title: "Focused bottleneck",
    score: 68,
    regret: 28,
    evidence: 12,
    promote: false,
    reason: "x",
  },
  challenger: null,
  explorationRate: 28,
  falsification: [
    {
      hypothesisId: "h1",
      claim: "Opponent-resource blindness causes calculation misses",
      alternative: "Visualization is primary",
      decisiveEvidence: "Novel positions with forced opponent replies",
      status: "untested",
      confidence: 70,
    },
  ],
  drift: [],
  pareto: [
    {
      scenarioId: "focused",
      title: "Focused bottleneck",
      gain: 72,
      retention: 65,
      transfer: 61,
      inverseRisk: 75,
      onFrontier: true,
    },
  ],
  predictionErrors: [],
  dosage: [
    {
      skillId: "calculation",
      label: "Calculation",
      minimumEffectiveMinutes: 12,
      maximumUsefulMinutes: 28,
      marginalReturn: 70,
      stopRule: "Stop after two low-quality repetitions.",
    },
  ],
  interference: [],
  safeMode: { state: "off", reason: "x", rollbackRecommended: false },
  transparency: {
    what: "x",
    why: "x",
    alternatives: [],
    confidence: "high",
    whatChangesDecision: "x",
  },
  selfCorrections: [],
  masterActions: [],
  summary: "x",
} as unknown as Parameters<typeof buildPlayerOS>[0]["omega"];

it("Phase 34 builds a deterministic PlayerOS, position genome and error genome", () => {
  const first = buildPlayerOS({
    player,
    calculation,
    retention,
    omega,
    records,
    mistakes: [mistake],
    now,
  });
  const second = buildPlayerOS({
    player,
    calculation,
    retention,
    omega,
    records,
    mistakes: [mistake],
    now,
  });
  expect(first).toEqual(second);
  expect(first.calculationCollapseRisk).toBeGreaterThan(0);
  const position = buildPositionGenome(
    mistake as unknown as Parameters<typeof buildPositionGenome>[0],
  );
  const error = buildErrorGenome(
    mistake as unknown as Parameters<typeof buildErrorGenome>[0],
    position,
  );
  expect(position.practicalDifficulty).toBeGreaterThan(0);
  expect(error.recurrenceProbability).toBeGreaterThan(0);
});

it("Phase 34 research lab keeps causal claims falsifiable and forecasts forgetting", () => {
  const playerOS = buildPlayerOS({
    player,
    calculation,
    retention,
    omega,
    records,
    mistakes: [mistake],
    now,
  });
  const position = buildPositionGenome(
    mistake as unknown as Parameters<typeof buildPositionGenome>[0],
  );
  const error = buildErrorGenome(
    mistake as unknown as Parameters<typeof buildErrorGenome>[0],
    position,
  );
  const precursors = buildMistakePrecursors({
    playerOS,
    records,
    errors: [error],
  });
  const graph = {
    nodes: [],
    edges: [],
    trails: [],
    totalEvidence: 20,
    summary: "x",
  } as unknown as Parameters<typeof buildPersonalChessResearchLab>[0]["graph"];
  const mri = {
    findings: [],
    effects: [],
    highestReturn: null,
    summary: "x",
  } as unknown as Parameters<typeof buildPersonalChessResearchLab>[0]["mri"];
  const lab = buildPersonalChessResearchLab({
    playerOS,
    meta,
    omega,
    mri,
    graph,
    history: [],
    retention,
    positionGenomes: [position],
    errorGenomes: [error],
    precursors,
    now,
  });
  expect(lab.experiments[0]?.falsifier.length).toBeGreaterThan(0);
  expect(lab.forgettingForecasts).toHaveLength(1);
  expect(lab.counterfactualPaths.some((path) => path.horizonDays === 90)).toBe(
    true,
  );
});

it("Phase 35 builds competition intelligence without inventing opponent evidence", () => {
  const playerOS = buildPlayerOS({
    player,
    calculation,
    retention,
    omega,
    records,
    mistakes: [mistake],
    now,
  });
  const position = buildPositionGenome(
    mistake as unknown as Parameters<typeof buildPositionGenome>[0],
  );
  const error = buildErrorGenome(
    mistake as unknown as Parameters<typeof buildErrorGenome>[0],
    position,
  );
  const graph = {
    nodes: [],
    edges: [],
    trails: [],
    totalEvidence: 20,
    summary: "x",
  } as unknown as Parameters<typeof buildPersonalChessResearchLab>[0]["graph"];
  const mri = {
    findings: [],
    effects: [],
    highestReturn: null,
    summary: "x",
  } as unknown as Parameters<typeof buildPersonalChessResearchLab>[0]["mri"];
  const research = buildPersonalChessResearchLab({
    playerOS,
    meta,
    omega,
    mri,
    graph,
    history: [],
    retention,
    positionGenomes: [position],
    errorGenomes: [error],
    precursors: [],
    now,
  });
  const capability = {
    groups: [
      { id: "calculation", label: "Calculation", score: 58, children: [] },
    ],
    curriculum: [],
    summary: "x",
  } as unknown as Parameters<
    typeof buildCompetitiveIntelligence
  >[0]["capability"];
  const competitive = buildCompetitiveIntelligence({
    playerOS,
    capability,
    calculation,
    records,
    mistakes: [mistake] as unknown as Parameters<
      typeof buildCompetitiveIntelligence
    >[0]["mistakes"],
    positionGenomes: [position],
    errorGenomes: [error],
    meta,
    omega,
    research,
    now,
  });
  expect(competitive.performanceTwin.evidence).toBe(8);
  expect(competitive.sparringArchetypes.length).toBeGreaterThan(0);
});

describe("Opponent DNA and matchup engine", () => {
  it("labels unsupported opponent traits as unknown instead of hallucinating them", () => {
    const report = {
      opponent: "Opponent",
      games: 10,
      recognized: 8,
      whiteGames: 6,
      blackGames: 4,
      tendencies: [
        {
          slug: "sicilian",
          name: "Sicilian Defence",
          eco: "B20",
          games: 5,
          asWhite: 0,
          asBlack: 5,
          scorePercent: 60,
          sampleLine: ["e2e4", "c7c5"],
        },
      ],
      repertoireGaps: [
        {
          openingSlug: "sicilian",
          openingName: "Sicilian Defence",
          opponentGames: 5,
          covered: false,
          colorNeeded: "white",
          note: "gap",
        },
      ],
      likelyWhite: [],
      likelyBlack: [
        {
          slug: "sicilian",
          name: "Sicilian Defence",
          eco: "B20",
          games: 5,
          asWhite: 0,
          asBlack: 5,
          scorePercent: 60,
          sampleLine: ["e2e4", "c7c5"],
        },
      ],
      summary: "x",
    } as unknown as Parameters<typeof buildOpponentDNA>[0];
    const dna = buildOpponentDNA(report);
    expect(dna.predictability).toBeGreaterThan(0);
    expect(
      dna.unknowns.some((item) => item.includes("Tactical susceptibility")),
    ).toBe(true);
  });

  it("intersects opponent evidence with PlayerOS instead of returning a generic game plan", () => {
    const report = {
      opponent: "Opponent",
      games: 10,
      recognized: 8,
      whiteGames: 6,
      blackGames: 4,
      tendencies: [
        {
          slug: "sicilian",
          name: "Sicilian Defence",
          eco: "B20",
          games: 5,
          asWhite: 0,
          asBlack: 5,
          scorePercent: 60,
          sampleLine: ["e2e4", "c7c5"],
        },
      ],
      repertoireGaps: [
        {
          openingSlug: "sicilian",
          openingName: "Sicilian Defence",
          opponentGames: 5,
          covered: false,
          colorNeeded: "white",
          note: "gap",
        },
      ],
      likelyWhite: [],
      likelyBlack: [
        {
          slug: "sicilian",
          name: "Sicilian Defence",
          eco: "B20",
          games: 5,
          asWhite: 0,
          asBlack: 5,
          scorePercent: 60,
          sampleLine: ["e2e4", "c7c5"],
        },
      ],
      summary: "x",
    } as unknown as Parameters<typeof buildOpponentDNA>[0];
    const playerOS = buildPlayerOS({
      player,
      calculation,
      retention,
      omega,
      records,
      mistakes: [mistake],
      now,
    });
    const competitive = {
      performanceTwin: {
        strongestCompetitiveContext: "conversion",
        weakestCompetitiveContext: "critical calculation",
        pressureStability: 52,
        lateGameResilience: 66,
      },
    } as unknown as Parameters<typeof buildMatchupPlan>[0]["competitive"];
    const plan = buildMatchupPlan({
      opponent: buildOpponentDNA(report),
      prep: report,
      playerOS,
      competitive,
    });
    expect(plan.openingPriority).toContain("Sicilian Defence");
    expect(plan.rationale).toContain("PlayerOS");
  });
});
