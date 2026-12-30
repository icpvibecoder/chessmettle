import type {
  CoachConfidence,
  CurriculumScenario,
  LearningPolicyVersion,
  MetaCoachModel,
  MetaCoachTask,
} from "@/lib/training/meta-coach";

export type DriftState = "stable" | "watch" | "drifting" | "regime-shift";
export type SafeModeState = "off" | "guarded" | "active";

export interface DigitalTwinSkill {
  skillId: string;
  label: string;
  latentAbility: number;
  floor: number;
  ceiling: number;
  volatility: number;
  robustness: number;
  retentionHalfLifeDays: number;
  responseSensitivity: number;
  contextSensitivity: number;
  confidence: CoachConfidence;
  evidence: number;
}

export interface DigitalTwin {
  generatedAt: string;
  skills: DigitalTwinSkill[];
  learningVelocity: number;
  adaptationReadiness: number;
  uncertaintyBurden: number;
  resilience: number;
  summary: string;
}

export interface ShadowCurriculum {
  id: string;
  title: string;
  sourceScenarioId: string;
  tasks: MetaCoachTask[];
  replayScore: number;
  robustScore: number;
  expectedRegret: number;
  worstCase: number;
  bestCase: number;
  explorationValue: number;
  dominated: boolean;
  reason: string;
}

export interface PolicyCandidate {
  id: string;
  role: "champion" | "challenger";
  title: string;
  score: number;
  regret: number;
  evidence: number;
  promote: boolean;
  reason: string;
}

export interface FalsificationTest {
  hypothesisId: string;
  claim: string;
  alternative: string;
  decisiveEvidence: string;
  status: "untested" | "supported" | "challenged";
  confidence: number;
}

export interface DriftSignal {
  id: string;
  label: string;
  state: DriftState;
  magnitude: number;
  reason: string;
  response: string;
}

export interface PredictionErrorEntry {
  id: string;
  skillId: string;
  predicted: number | null;
  observed: number | null;
  absoluteError: number | null;
  direction: "over" | "under" | "matched" | "unknown";
  correction: string;
}

export interface ParetoPoint {
  scenarioId: string;
  title: string;
  gain: number | null;
  retention: number | null;
  transfer: number | null;
  inverseRisk: number;
  onFrontier: boolean;
}

export interface DosageDecision {
  skillId: string;
  label: string;
  minimumEffectiveMinutes: number;
  maximumUsefulMinutes: number;
  marginalReturn: number;
  stopRule: string;
}

export interface InterferenceEdge {
  from: string;
  to: string;
  effect: "positive-transfer" | "neutral" | "interference";
  strength: number;
  reason: string;
}

export interface OmegaTransparency {
  what: string;
  why: string;
  alternatives: string[];
  confidence: CoachConfidence;
  whatChangesDecision: string;
}

export interface MetaCoachOmegaModel {
  generatedAt: string;
  digitalTwin: DigitalTwin;
  shadowCurricula: ShadowCurriculum[];
  champion: PolicyCandidate | null;
  challenger: PolicyCandidate | null;
  explorationRate: number;
  falsification: FalsificationTest[];
  drift: DriftSignal[];
  pareto: ParetoPoint[];
  predictionErrors: PredictionErrorEntry[];
  dosage: DosageDecision[];
  interference: InterferenceEdge[];
  safeMode: {
    state: SafeModeState;
    reason: string;
    rollbackRecommended: boolean;
  };
  transparency: OmegaTransparency;
  selfCorrections: string[];
  masterActions: {
    id: "train" | "explain" | "test" | "alternatives";
    label: string;
    detail: string;
  }[];
  summary: string;
}

const clamp = (n: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, n));
const mean = (xs: number[]) =>
  xs.length ? xs.reduce((sum, x) => sum + x, 0) / xs.length : 50;

function confidenceRank(confidence: CoachConfidence): number {
  return {
    insufficient: 0,
    emerging: 1,
    low: 2,
    moderate: 3,
    high: 4,
    established: 5,
  }[confidence];
}

function digitalTwin(base: MetaCoachModel, now: number): DigitalTwin {
  const skills = base.skillSignals.map((signal): DigitalTwinSkill => {
    const trendShift =
      signal.trend === "improving" ? 5 : signal.trend === "worsening" ? -7 : 0;
    const latentAbility = signal.generalizationQualified
      ? clamp(
          Math.round(
            signal.score * 0.72 +
              signal.generalization * 0.18 +
              signal.retention * 0.1 +
              trendShift,
          ),
        )
      : clamp(
          Math.round(
            signal.score * 0.84 + signal.retention * 0.16 + trendShift,
          ),
        );
    const volatility = clamp(
      Math.round(
        signal.uncertainty * 0.45 +
          signal.persistence * 0.25 +
          (100 - signal.retention) * 0.3,
      ),
    );
    const robustness = signal.generalizationQualified
      ? clamp(
          Math.round(
            signal.generalization * 0.42 +
              signal.retention * 0.28 +
              (100 - signal.uncertainty) * 0.2 +
              Math.min(100, signal.evidence * 4) * 0.1,
          ),
        )
      : clamp(
          Math.round(
            signal.retention * 0.35 +
              (100 - signal.uncertainty) * 0.35 +
              Math.min(100, signal.evidence * 4) * 0.3,
          ),
        );
    const floor = clamp(Math.round(latentAbility - volatility * 0.28));
    const ceiling = clamp(
      Math.round(
        latentAbility +
          (100 - latentAbility) * 0.48 +
          signal.expectedCascade * 0.08,
      ),
    );
    const responseSensitivity = clamp(
      Math.round(
        signal.expectedCascade * 0.45 +
          signal.bottleneck * 0.25 +
          (100 - signal.opportunityCost) * 0.15 +
          (100 - signal.persistence) * 0.15,
      ),
    );
    const contextSensitivity = signal.generalizationQualified
      ? clamp(Math.round(100 - signal.generalization))
      : 100;
    return {
      skillId: signal.id,
      label: signal.label,
      latentAbility,
      floor,
      ceiling,
      volatility,
      robustness,
      retentionHalfLifeDays: signal.halfLifeDays,
      responseSensitivity,
      contextSensitivity,
      confidence: signal.confidence,
      evidence: signal.evidence,
    };
  });
  const learningVelocity = clamp(
    Math.round(mean(skills.map((skill) => skill.responseSensitivity))),
  );
  const adaptationReadiness = clamp(
    Math.round(
      mean(
        skills.map(
          (skill) => (skill.robustness + skill.responseSensitivity) / 2,
        ),
      ),
    ),
  );
  const uncertaintyBurden = clamp(
    Math.round(mean(base.skillSignals.map((signal) => signal.uncertainty))),
  );
  const resilience = clamp(
    Math.round(
      mean(skills.map((skill) => (skill.floor + skill.robustness) / 2)),
    ),
  );
  return {
    generatedAt: new Date(now).toISOString(),
    skills,
    learningVelocity,
    adaptationReadiness,
    uncertaintyBurden,
    resilience,
    summary: skills[0]
      ? `${skills[0].label} is currently the highest-leverage twin dimension; model confidence remains ${skills[0].confidence}.`
      : "The digital twin is collecting enough evidence to model learning response.",
  };
}

function observedEffectFor(
  base: MetaCoachModel,
  task: MetaCoachTask,
): number | null {
  const effect = base.effects.find((item) => item.skillId === task.skillId);
  if (!effect) return null;
  if (effect.transfer !== null) return effect.transfer;
  if (effect.immediate !== null) return effect.immediate;
  return null;
}

function replayScenario(
  base: MetaCoachModel,
  scenario: CurriculumScenario,
  explorationRate: number,
): ShadowCurriculum {
  const taskScores = scenario.items.map((task) => {
    const observed = observedEffectFor(base, task);
    const observedWeight = observed === null ? 0 : 0.34;
    const predictedWeight = 1 - observedWeight;
    if (task.expectedGain === null && observed === null) return 0;
    const predicted = task.expectedGain ?? observed ?? 0;
    return (
      predicted * predictedWeight + (observed ?? predicted) * observedWeight
    );
  });
  const replayScore =
    scenario.roi === null ||
    scenario.retentionGain === null ||
    scenario.transferGain === null
      ? 0
      : clamp(
          Math.round(
            mean(taskScores) * 0.38 +
              scenario.retentionGain * 0.2 +
              scenario.transferGain * 0.24 +
              scenario.roi * 0.18,
          ),
        );
  const worstCase = clamp(
    Math.round(
      replayScore -
        scenario.fatigueRisk * 0.34 -
        scenario.opportunityCost * 0.24,
    ),
  );
  const bestCase =
    scenario.transferGain === null
      ? replayScore
      : clamp(
          Math.round(
            replayScore + scenario.transferGain * 0.15 + explorationRate * 0.08,
          ),
        );
  const robustScore = clamp(
    Math.round(worstCase * 0.56 + replayScore * 0.3 + bestCase * 0.14),
  );
  const expectedRegret = clamp(
    Math.round(
      100 -
        robustScore +
        scenario.fatigueRisk * 0.16 +
        scenario.opportunityCost * 0.1,
    ),
  );
  const explorationValue = clamp(
    Math.round(
      mean(
        scenario.items.map(
          (task) =>
            100 -
            (base.skillSignals.find((s) => s.id === task.skillId)
              ?.uncertainty ?? 50),
        ),
      ) *
        0.25 +
        explorationRate * 0.75,
    ),
  );
  return {
    id: `shadow:${scenario.id}`,
    title: `Shadow · ${scenario.title}`,
    sourceScenarioId: scenario.id,
    tasks: scenario.items,
    replayScore,
    robustScore,
    expectedRegret,
    worstCase,
    bestCase,
    explorationValue,
    dominated: false,
    reason:
      "Offline replay blends predicted gain with any observed immediate/transfer effects, then penalizes fatigue and opportunity cost.",
  };
}

function paretoFrontier(scenarios: CurriculumScenario[]): ParetoPoint[] {
  const points = scenarios.map((scenario) => ({
    scenarioId: scenario.id,
    title: scenario.title,
    gain: scenario.expectedGain,
    retention: scenario.retentionGain,
    transfer: scenario.transferGain,
    inverseRisk: clamp(
      100 - Math.round((scenario.fatigueRisk + scenario.opportunityCost) / 2),
    ),
    onFrontier: true,
  }));
  return points.map((point) => {
    const dominated = points.some(
      (other) =>
        other.scenarioId !== point.scenarioId &&
        (other.gain ?? -1) >= (point.gain ?? -1) &&
        (other.retention ?? -1) >= (point.retention ?? -1) &&
        (other.transfer ?? -1) >= (point.transfer ?? -1) &&
        other.inverseRisk >= point.inverseRisk &&
        ((other.gain ?? -1) > (point.gain ?? -1) ||
          (other.retention ?? -1) > (point.retention ?? -1) ||
          (other.transfer ?? -1) > (point.transfer ?? -1) ||
          other.inverseRisk > point.inverseRisk),
    );
    return { ...point, onFrontier: !dominated };
  });
}

function buildPredictionErrors(base: MetaCoachModel): PredictionErrorEntry[] {
  return base.today.map((task) => {
    const effect = base.effects.find((item) => item.skillId === task.skillId);
    const observed = effect?.transfer ?? effect?.immediate ?? null;
    const absoluteError =
      observed === null || task.expectedGain === null
        ? null
        : Math.abs(task.expectedGain - observed);
    const direction: PredictionErrorEntry["direction"] =
      observed === null
        ? "unknown"
        : task.expectedGain !== null &&
            Math.abs(task.expectedGain - observed) <= 8
          ? "matched"
          : task.expectedGain !== null && task.expectedGain > observed
            ? "over"
            : "under";
    return {
      id: `prediction:${task.id}`,
      skillId: task.skillId,
      predicted: task.expectedGain,
      observed,
      absoluteError,
      direction,
      correction:
        observed === null
          ? "Collect an independent outcome before changing the policy."
          : direction === "over"
            ? "Reduce expected response and prefer a falsifying or transfer-heavy intervention."
            : direction === "under"
              ? "Increase confidence cautiously; verify on delayed transfer before promotion."
              : "Keep the current response prior and continue delayed validation.",
    };
  });
}

function falsificationTests(base: MetaCoachModel): FalsificationTest[] {
  return base.hypotheses.slice(0, 8).map((hypothesis) => {
    const related = base.effects.find(
      (effect) =>
        effect.skillId ===
        base.skillSignals.find((signal) => signal.label === hypothesis.symptom)
          ?.id,
    );
    const status: FalsificationTest["status"] =
      !related || related.verdict === "insufficient"
        ? "untested"
        : related.verdict === "regressing"
          ? "challenged"
          : "supported";
    const alternatives = base.hypotheses.filter(
      (candidate) =>
        candidate.symptom === hypothesis.symptom &&
        candidate.id !== hypothesis.id,
    );
    return {
      hypothesisId: hypothesis.id,
      claim: `${hypothesis.rootCause} is materially contributing to ${hypothesis.symptom}.`,
      alternative: alternatives[0]
        ? `${alternatives[0].rootCause} may explain the same symptom better.`
        : "The symptom may be context-specific rather than a stable root cause.",
      decisiveEvidence: hypothesis.falsifier,
      status,
      confidence: hypothesis.confidence,
    };
  });
}

function detectDrift(base: MetaCoachModel): DriftSignal[] {
  return base.skillSignals.slice(0, 8).map((signal) => {
    const regression = base.regressionWarnings.find(
      (warning) => warning.skillId === signal.id,
    );
    const contradiction = base.contradictions.find(
      (item) => item.skillId === signal.id,
    );
    const magnitude = clamp(
      Math.round(
        (signal.trend === "worsening" ? 36 : 0) +
          signal.uncertainty * 0.3 +
          (regression?.severity ?? 0) * 0.34 +
          (contradiction?.severity ?? 0) * 0.25,
      ),
    );
    const state: DriftState =
      magnitude >= 72
        ? "regime-shift"
        : magnitude >= 52
          ? "drifting"
          : magnitude >= 32
            ? "watch"
            : "stable";
    return {
      id: `drift:${signal.id}`,
      label: signal.label,
      state,
      magnitude,
      reason: `${signal.trend} trend, ${signal.uncertainty}% uncertainty${regression ? `, regression severity ${regression.severity}` : ""}${contradiction ? `, contradiction severity ${contradiction.severity}` : ""}.`,
      response:
        state === "regime-shift"
          ? "Freeze automatic policy promotion, re-diagnose, and compare against the previous stable policy."
          : state === "drifting"
            ? "Increase diagnostic share and shorten the validation window."
            : state === "watch"
              ? "Keep a challenger active and require delayed transfer evidence."
              : "No policy reset needed.",
    };
  });
}

function dosage(base: MetaCoachModel): DosageDecision[] {
  return base.skillSignals.slice(0, 6).map((signal) => {
    const task = base.today.find((item) => item.skillId === signal.id);
    const baseMinutes = task?.minutes ?? 8;
    const minimumEffectiveMinutes = Math.max(
      4,
      Math.round(baseMinutes * (signal.score < 55 ? 0.7 : 0.55)),
    );
    const maximumUsefulMinutes = Math.max(
      minimumEffectiveMinutes + 4,
      Math.round(baseMinutes * (signal.persistence > 75 ? 1.25 : 1.55)),
    );
    const marginalReturn = clamp(
      Math.round(
        signal.expectedCascade * 0.45 +
          signal.bottleneck * 0.35 -
          signal.opportunityCost * 0.2,
      ),
    );
    return {
      skillId: signal.id,
      label: signal.label,
      minimumEffectiveMinutes,
      maximumUsefulMinutes,
      marginalReturn,
      stopRule: `Stop or switch context after ${maximumUsefulMinutes} min without a clean independent transfer success; do not reward volume alone.`,
    };
  });
}

function interference(base: MetaCoachModel): InterferenceEdge[] {
  const signals = base.skillSignals.slice(0, 5);
  const edges: InterferenceEdge[] = [];
  for (let i = 0; i < signals.length; i += 1) {
    for (let j = i + 1; j < signals.length; j += 1) {
      const a = signals[i]!;
      const b = signals[j]!;
      const sharedCause = a.rootCauseCandidates.some((cause) =>
        b.rootCauseCandidates.some((other) => other.label === cause.label),
      );
      const bothHighDebt = a.learningDebt >= 65 && b.learningDebt >= 65;
      const effect: InterferenceEdge["effect"] = sharedCause
        ? "positive-transfer"
        : bothHighDebt
          ? "interference"
          : "neutral";
      const strength =
        effect === "positive-transfer"
          ? clamp(Math.round((a.expectedCascade + b.expectedCascade) / 2))
          : effect === "interference"
            ? clamp(Math.round((a.learningDebt + b.learningDebt) / 2))
            : 20;
      edges.push({
        from: a.id,
        to: b.id,
        effect,
        strength,
        reason: sharedCause
          ? "Shared root-cause evidence suggests one intervention may transfer to both skills."
          : bothHighDebt
            ? "Competing high-debt skills can dilute focused adaptation in the same session."
            : "No strong transfer or interference signal yet.",
      });
    }
  }
  return edges.sort((a, b) => b.strength - a.strength).slice(0, 10);
}

function candidateFrom(
  shadow: ShadowCurriculum,
  role: PolicyCandidate["role"],
  base: MetaCoachModel,
): PolicyCandidate {
  const evidence = Math.round(mean(shadow.tasks.map((task) => task.evidence)));
  const threshold = role === "challenger" ? 4 : 2;
  return {
    id: `${role}:${shadow.sourceScenarioId}`,
    role,
    title: shadow.title.replace("Shadow · ", ""),
    score: shadow.robustScore,
    regret: shadow.expectedRegret,
    evidence,
    promote:
      role === "challenger" &&
      shadow.robustScore >= (base.selectedScenario?.roi ?? 0) + 5 &&
      evidence >= threshold &&
      shadow.expectedRegret <= 35,
    reason:
      role === "champion"
        ? "Current champion is the strongest robust non-dominated replay candidate."
        : "Challenger remains experimental until it beats the champion with lower regret and enough evidence.",
  };
}

function policyHistoryCorrection(
  policyHistory: LearningPolicyVersion[],
): string[] {
  if (policyHistory.length < 2)
    return [
      "Policy history is too short for reliable meta-error attribution; do not infer a trend yet.",
    ];
  const recent = policyHistory.slice(-4);
  const deltas = recent
    .slice(1)
    .map((policy, index) => policy.score - recent[index]!.score);
  const averageDelta = mean(deltas);
  if (averageDelta <= -5)
    return [
      "Recent policy versions lost score on average; prefer rollback or guarded exploration until transfer evidence recovers.",
    ];
  if (averageDelta >= 5)
    return [
      "Recent policy versions improved score, but promotion still requires delayed and cross-context validation.",
    ];
  return [
    "Recent policy changes are flat; prioritize information gain over adding training volume.",
  ];
}

export function buildMetaCoachOmega(input: {
  base: MetaCoachModel;
  policyHistory?: LearningPolicyVersion[];
  now?: number;
}): MetaCoachOmegaModel {
  const now = input.now ?? Date.now();
  const base = input.base;
  const twin = digitalTwin(base, now);
  const drift = detectDrift(base);
  const severeDrift = drift.filter(
    (item) => item.state === "drifting" || item.state === "regime-shift",
  ).length;
  const meanUncertainty = Math.round(
    mean(base.skillSignals.map((signal) => signal.uncertainty)),
  );
  const explorationRate = clamp(
    Math.round(12 + meanUncertainty * 0.42 + severeDrift * 7),
    10,
    55,
  );
  const shadows = base.scenarios.map((scenario) =>
    replayScenario(base, scenario, explorationRate),
  );
  const pareto = paretoFrontier(base.scenarios);
  const frontierIds = new Set(
    pareto.filter((point) => point.onFrontier).map((point) => point.scenarioId),
  );
  const shadowCurricula = shadows
    .map((shadow) => ({
      ...shadow,
      dominated: !frontierIds.has(shadow.sourceScenarioId),
    }))
    .sort(
      (a, b) =>
        b.robustScore - a.robustScore || a.expectedRegret - b.expectedRegret,
    );
  const championShadow =
    shadowCurricula.find((shadow) => !shadow.dominated) ??
    shadowCurricula[0] ??
    null;
  const challengerShadow =
    shadowCurricula.find(
      (shadow) =>
        shadow.sourceScenarioId !== championShadow?.sourceScenarioId &&
        !shadow.dominated,
    ) ??
    shadowCurricula.find(
      (shadow) => shadow.sourceScenarioId !== championShadow?.sourceScenarioId,
    ) ??
    null;
  const champion = championShadow
    ? candidateFrom(championShadow, "champion", base)
    : null;
  const challenger = challengerShadow
    ? candidateFrom(challengerShadow, "challenger", base)
    : null;
  const predictionErrors = buildPredictionErrors(base);
  const highPredictionError = predictionErrors.filter(
    (entry) => (entry.absoluteError ?? 0) >= 25,
  ).length;
  const weakEvidence = base.skillSignals.filter(
    (signal) => confidenceRank(signal.confidence) <= 1,
  ).length;
  const severeContradictions = base.contradictions.filter(
    (item) => item.severity >= 65,
  ).length;
  const rollbackRecommended =
    severeDrift > 0 &&
    ((champion?.regret ?? 0) >= 45 || highPredictionError >= 2);
  const safeState: SafeModeState =
    rollbackRecommended || severeContradictions >= 2
      ? "active"
      : severeDrift > 0 ||
          highPredictionError > 0 ||
          weakEvidence >= Math.max(2, Math.ceil(base.skillSignals.length / 2))
        ? "guarded"
        : "off";
  const primary = base.skillSignals[0];
  const alternativeNames = shadowCurricula
    .slice(1, 3)
    .map((shadow) => shadow.title.replace("Shadow · ", ""));
  const selfCorrections = [
    ...policyHistoryCorrection(input.policyHistory ?? []),
    ...(highPredictionError
      ? [
          `${highPredictionError} prediction${highPredictionError === 1 ? "" : "s"} missed by at least 25 points; lower certainty and re-estimate response priors.`,
        ]
      : []),
    ...(severeDrift
      ? [
          `${severeDrift} skill model${severeDrift === 1 ? "" : "s"} show material drift; do not silently carry old assumptions forward.`,
        ]
      : []),
    ...(base.contradictions.length
      ? [
          "Contradictory evidence is preserved and exposed rather than averaged away.",
        ]
      : []),
  ];
  const confidence = primary?.confidence ?? "insufficient";

  return {
    generatedAt: new Date(now).toISOString(),
    digitalTwin: twin,
    shadowCurricula,
    champion,
    challenger,
    explorationRate,
    falsification: falsificationTests(base),
    drift,
    pareto,
    predictionErrors,
    dosage: dosage(base),
    interference: interference(base),
    safeMode: {
      state: safeState,
      reason:
        safeState === "active"
          ? "Automatic policy promotion is frozen until drift, contradictions, or large prediction errors are re-tested."
          : safeState === "guarded"
            ? "Recommendations remain active, but challengers need stronger delayed-transfer evidence before promotion."
            : "Evidence is internally consistent enough for normal advisory optimization.",
      rollbackRecommended,
    },
    transparency: {
      what: primary
        ? `Prioritize ${primary.label} using ${champion?.title ?? "the current evidence-backed curriculum"}.`
        : "Collect baseline evidence before specializing the curriculum.",
      why: primary
        ? `${primary.label} combines bottleneck ${primary.bottleneck}/100, cascade ${primary.expectedCascade}/100, uncertainty ${primary.uncertainty}%, and ${primary.evidence} evidence points.`
        : "The model does not yet have enough evidence for a stable personal trend.",
      alternatives: alternativeNames.length
        ? alternativeNames
        : ["Balanced evidence collection"],
      confidence,
      whatChangesDecision: primary
        ? "A falsifying diagnostic, delayed transfer result, material regime drift, or a challenger beating the champion with lower regret will change the recommendation."
        : "Independent game and training evidence will change the recommendation.",
    },
    selfCorrections,
    masterActions: [
      {
        id: "train",
        label: "Train me",
        detail: champion
          ? `Use the ${champion.title} sequence with minimum-effective-dose stops.`
          : "Collect a short baseline session.",
      },
      {
        id: "explain",
        label: "Why this?",
        detail: primary
          ? `Show the evidence chain for ${primary.label}, including uncertainty and alternatives.`
          : "Explain why more evidence is required.",
      },
      {
        id: "test",
        label: "Test the diagnosis",
        detail:
          base.diagnostics[0]?.title ??
          "Run a discriminating diagnostic before adding volume.",
      },
      {
        id: "alternatives",
        label: "Show alternatives",
        detail:
          alternativeNames.join(" · ") ||
          "Compare balanced and transfer-heavy options.",
      },
    ],
    summary: `Omega is running ${safeState === "off" ? "normal" : safeState} optimization with ${explorationRate}% exploration; recommendations stay advisory and preserve player goals and overrides.`,
  };
}

const OMEGA_POLICY_KEY = "chessanvil.meta-coach.omega-policy-history.v1";

export interface OmegaPolicySnapshot {
  createdAt: string;
  championId: string | null;
  championScore: number | null;
  challengerId: string | null;
  challengerScore: number | null;
  explorationRate: number;
  safeMode: SafeModeState;
}

export function readOmegaPolicyHistory(): OmegaPolicySnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(OMEGA_POLICY_KEY) ?? "[]",
    );
    return Array.isArray(parsed) ? parsed.slice(-12) : [];
  } catch {
    return [];
  }
}

export function persistOmegaPolicy(
  model: MetaCoachOmegaModel,
): OmegaPolicySnapshot[] {
  const snapshot: OmegaPolicySnapshot = {
    createdAt: model.generatedAt,
    championId: model.champion?.id ?? null,
    championScore: model.champion?.score ?? null,
    challengerId: model.challenger?.id ?? null,
    challengerScore: model.challenger?.score ?? null,
    explorationRate: model.explorationRate,
    safeMode: model.safeMode.state,
  };
  if (typeof window === "undefined") return [snapshot];
  const history = readOmegaPolicyHistory();
  const previous = history.at(-1);
  if (
    previous?.championId === snapshot.championId &&
    previous?.championScore === snapshot.championScore &&
    previous?.challengerId === snapshot.challengerId &&
    previous?.challengerScore === snapshot.challengerScore &&
    previous?.safeMode === snapshot.safeMode
  )
    return history;
  const updated = [...history, snapshot].slice(-12);
  window.localStorage.setItem(OMEGA_POLICY_KEY, JSON.stringify(updated));
  return updated;
}
