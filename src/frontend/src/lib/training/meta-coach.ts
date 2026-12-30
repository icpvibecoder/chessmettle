import type {
  CapabilityGroup,
  CapabilityModel,
  CurriculumItem,
} from "@/lib/player/capability-model-v2";
import type {
  ChessMRI,
  MriFinding,
  TrainingEffect,
} from "@/lib/player/chess-mri";
import type {
  EvidenceTrail,
  UniversalEvidenceGraph,
} from "@/lib/player/universal-evidence-graph";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { RetentionItem } from "@/lib/training/retention-engine";

export type CoachConfidence =
  | "insufficient"
  | "emerging"
  | "low"
  | "moderate"
  | "high"
  | "established";
export type MasteryStability =
  | "fragile"
  | "developing"
  | "stable"
  | "robust"
  | "highly-transferable";
export type LearningPolicyState =
  | "explore"
  | "diagnose"
  | "train"
  | "transfer"
  | "maintain"
  | "retrain";
export type InterventionMethod =
  | "diagnostic"
  | "explanation"
  | "repeated-drill"
  | "transfer"
  | "counterfactual"
  | "sparring"
  | "novelty-stress"
  | "mixed-pressure"
  | "recall"
  | "maintenance";

export interface MetaSkillSignal {
  id: string;
  label: string;
  score: number;
  evidence: number;
  uncertainty: number;
  confidence: CoachConfidence;
  trend: "improving" | "stable" | "worsening";
  retention: number;
  persistence: number;
  learningDebt: number;
  mastery: MasteryStability;
  halfLifeDays: number;
  generalization: number;
  /** True only when generalization comes from independent held-out observations. */
  generalizationQualified: boolean;
  opportunityCost: number;
  bottleneck: number;
  expectedCascade: number;
  rootCauseCandidates: {
    id: string;
    label: string;
    probability: number;
    reason: string;
  }[];
}

export interface DiagnosticExercise {
  id: string;
  targetSkillId: string;
  title: string;
  rationale: string;
  informationValue: number;
  contrast: string[];
  difficulty: number;
  contexts: string[];
}

export interface CausalHypothesis {
  id: string;
  symptom: string;
  rootCause: string;
  confidence: number;
  chain: string[];
  intervention: InterventionMethod;
  falsifier: string;
  evidence: number;
}

export interface CurriculumScenario {
  id: string;
  title: string;
  items: MetaCoachTask[];
  expectedGain: number | null;
  retentionGain: number | null;
  transferGain: number | null;
  fatigueRisk: number;
  opportunityCost: number;
  roi: number | null;
  horizons: {
    today: number | null;
    days7: number | null;
    days30: number | null;
    days90: number | null;
  };
  qualification: "forecast-only" | "calibrated";
}

export interface MetaCoachTask {
  id: string;
  skillId: string;
  title: string;
  method: InterventionMethod;
  minutes: number;
  difficulty: number;
  reason: string;
  followUp: string | null;
  returnInDays: number;
  confidence: CoachConfidence;
  expectedGain: number | null;
  evidence: number;
}

export interface LearningPolicyRule {
  id: string;
  when: string;
  use: string[];
  successMetric: string;
  evidence: number;
}

export interface LearningPolicyVersion {
  version: number;
  createdAt: string;
  reason: string;
  rules: LearningPolicyRule[];
  score: number;
  previousScore: number | null;
}

export interface Contradiction {
  id: string;
  skillId: string;
  description: string;
  severity: number;
  resolution: string;
}

export interface TrainingEffectMeasurement {
  skillId: string;
  baseline: number | null;
  immediate: number | null;
  transfer: number | null;
  delayed: number | null;
  verdict: "insufficient" | "working" | "plateau" | "regressing";
}

export interface GoalOptimization {
  goals: string[];
  conflicts: string[];
  weighting: Record<string, number>;
  recommendation: string;
}

export interface SessionDesign {
  warmUp: string;
  sequence: string[];
  ending: string;
  explanationDosage:
    | "none"
    | "short-hint"
    | "concept-hint"
    | "full"
    | "counterfactual";
  autonomyLevel: 1 | 2 | 3 | 4 | 5;
  rationale: string;
}

export interface MetaCoachModel {
  generatedAt: string;
  summary: string;
  skillSignals: MetaSkillSignal[];
  uncertaintyMap: {
    skillId: string;
    uncertainty: number;
    confidence: CoachConfidence;
  }[];
  diagnostics: DiagnosticExercise[];
  hypotheses: CausalHypothesis[];
  contradictions: Contradiction[];
  scenarios: CurriculumScenario[];
  selectedScenario: CurriculumScenario | null;
  today: MetaCoachTask[];
  policy: LearningPolicyVersion;
  effects: TrainingEffectMeasurement[];
  selfAudit: string[];
  learningDebt: {
    skillId: string;
    label: string;
    score: number;
    message: string;
  }[];
  maintenance: {
    skillId: string;
    label: string;
    cadenceDays: number;
    reason: string;
  }[];
  ceiling: {
    constraint: string;
    confidence: CoachConfidence;
    explanation: string;
  } | null;
  strategySwitches: {
    skillId: string;
    from: string;
    to: string;
    reason: string;
  }[];
  confidenceChallenges: {
    skillId: string;
    zone: "overconfident" | "underconfident" | "calibrated";
    action: string;
  }[];
  escalation: {
    skillId: string;
    level: number;
    method: InterventionMethod;
    reason: string;
  }[];
  sessionDesign: SessionDesign;
  goalOptimization: GoalOptimization;
  antiOvertraining: {
    skillId: string;
    warning: string;
    opportunityCost: number;
  }[];
  diversityFloor: { domain: string; minimumMinutes: number; reason: string }[];
  pathAdjustments: {
    skillId: string;
    action: "compress" | "expand";
    reason: string;
  }[];
  conceptDifficulty: { skillId: string; difficulty: number; reason: string }[];
  failureConditions: {
    skillId: string;
    condition: string;
    risk: number;
    evidence: number;
  }[];
  compoundWeaknesses: {
    skills: string[];
    severity: number;
    explanation: string;
  }[];
  habits: {
    id: string;
    habit: string;
    leverage: number;
    evidence: number;
    reason: string;
  }[];
  regressionWarnings: { skillId: string; severity: number; reason: string }[];
  robustnessTests: { skillId: string; contexts: string[]; reason: string }[];
}

const clamp = (n: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, n));
const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 50;
const nowIso = (now = Date.now()) => new Date(now).toISOString();

function confidenceFromEvidence(evidence: number): CoachConfidence {
  if (evidence >= 24) return "established";
  if (evidence >= 14) return "high";
  if (evidence >= 8) return "moderate";
  if (evidence >= 4) return "low";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function groupEvidence(group: CapabilityGroup): number {
  return group.children.reduce((sum, child) => sum + child.evidence, 0);
}

function recentness(lastSeenAt: string | null, now: number): number {
  if (!lastSeenAt) return 0.3;
  const t = Date.parse(lastSeenAt);
  if (!Number.isFinite(t)) return 0.3;
  const days = Math.max(0, (now - t) / 86_400_000);
  return Math.max(0.15, 0.5 ** (days / 120));
}

function matchingTrail(
  group: CapabilityGroup,
  graph: UniversalEvidenceGraph,
): EvidenceTrail | undefined {
  const tokens = `${group.id} ${group.label}`
    .toLowerCase()
    .split(/\W+/)
    .filter((x) => x.length > 3);
  return graph.trails.find((trail) =>
    tokens.some((token) => trail.title.toLowerCase().includes(token)),
  );
}

function matchingRetention(
  group: CapabilityGroup,
  retention: RetentionItem[],
): RetentionItem[] {
  const tokens = `${group.id} ${group.label}`
    .toLowerCase()
    .split(/\W+/)
    .filter((x) => x.length > 3);
  const matched = retention.filter((item) =>
    tokens.some((token) => item.label.toLowerCase().includes(token)),
  );
  return matched.length ? matched : retention.slice(0, 3);
}

function persistenceFrom(
  group: CapabilityGroup,
  trail: EvidenceTrail | undefined,
  effect: TrainingEffect | undefined,
): number {
  const evidence = groupEvidence(group);
  const recurrence = trail?.evidence ?? 0;
  const failedIntervention =
    effect?.verdict === "flat" || effect?.verdict === "regressing" ? 25 : 0;
  return clamp(
    (100 - group.score) * 0.42 +
      Math.min(30, evidence * 1.3) +
      Math.min(25, recurrence) +
      failedIntervention,
  );
}

function masteryStability(
  score: number,
  evidence: number,
  generalization: number,
  retention: number,
): MasteryStability {
  const composite =
    score * 0.4 +
    generalization * 0.25 +
    retention * 0.2 +
    Math.min(100, evidence * 4) * 0.15;
  if (composite >= 88 && evidence >= 18 && generalization >= 80)
    return "highly-transferable";
  if (composite >= 78 && evidence >= 12) return "robust";
  if (composite >= 66) return "stable";
  if (composite >= 50) return "developing";
  return "fragile";
}

function buildMicroSkills(group: CapabilityGroup): string[] {
  if (group.children.length) return group.children.map((child) => child.label);
  if (group.id === "calculation")
    return [
      "Candidate generation",
      "Forcing scan",
      "Opponent reply prediction",
      "Visualization",
      "Leaf evaluation",
      "Stopping rule",
    ];
  if (group.id === "opening")
    return [
      "Recall",
      "Understanding",
      "Move-order handling",
      "Transition handling",
    ];
  if (group.id === "endgame")
    return [
      "Recognition",
      "Execution",
      "Conversion",
      "Defense",
      "King activity",
    ];
  if (group.id === "practical")
    return [
      "Time allocation",
      "Risk control",
      "Conversion",
      "Defense",
      "Confidence calibration",
    ];
  return [group.label];
}

function buildRootCauses(
  group: CapabilityGroup,
  calculation: CalculationFingerprint,
): MetaSkillSignal["rootCauseCandidates"] {
  const causes: {
    id: string;
    label: string;
    probability: number;
    reason: string;
  }[] = [];
  if (
    group.id === "calculation" ||
    group.id === "tactical" ||
    group.id === "practical"
  ) {
    const calc = [
      [
        "candidate-generation",
        "Candidate generation",
        calculation.candidateGeneration,
      ],
      [
        "opponent-resources",
        "Opponent-resource detection",
        calculation.opponentResourceDetection,
      ],
      ["visualization", "Visualization stability", calculation.visualization],
      ["search-efficiency", "Search efficiency", calculation.searchEfficiency],
    ] as const;
    for (const [id, label, score] of calc) {
      if (score === null) continue;
      causes.push({
        id,
        label,
        probability: clamp(100 - score),
        reason: `${label} is ${score}/100 in qualified pre-reveal calculation evidence.`,
      });
    }
  }
  for (const child of group.children.slice(0, 4)) {
    causes.push({
      id: `${group.id}:${child.id}`,
      label: child.label,
      probability: clamp(100 - child.score),
      reason: `${child.label} is ${child.score}/100 from ${child.evidence} evidence points.`,
    });
  }
  return causes.sort((a, b) => b.probability - a.probability).slice(0, 4);
}

function interventionFor(
  signal: MetaSkillSignal,
  effect: TrainingEffect | undefined,
): InterventionMethod {
  if (signal.confidence === "insufficient" || signal.uncertainty >= 70)
    return "diagnostic";
  if (signal.persistence >= 80) return "mixed-pressure";
  if (effect?.verdict === "flat") return "counterfactual";
  if (effect?.verdict === "regressing") return "novelty-stress";
  if (signal.mastery === "robust" || signal.mastery === "highly-transferable")
    return "maintenance";
  if (signal.generalization < 55) return "transfer";
  if (signal.score < 50) return "explanation";
  if (signal.score < 68) return "repeated-drill";
  return "sparring";
}

function methodSequence(method: InterventionMethod): string[] {
  const map: Record<InterventionMethod, string[]> = {
    diagnostic: [
      "Diagnostic contrast",
      "Re-score model",
      "Assign narrow drill",
    ],
    explanation: [
      "Short explanation",
      "Worked example",
      "Independent attempt",
      "Next-day transfer",
    ],
    "repeated-drill": ["Focused drill", "Variation", "Delayed retest"],
    transfer: [
      "Different structure",
      "Color reversal",
      "Embedded application",
      "Delayed retest",
    ],
    counterfactual: [
      "Why-not comparison",
      "Alternative line",
      "Independent replay",
      "Transfer test",
    ],
    sparring: [
      "Targeted sparring",
      "Post-game evidence update",
      "Transfer position",
    ],
    "novelty-stress": [
      "Novel structure",
      "No hint",
      "Mixed-context transfer",
      "Delayed retest",
    ],
    "mixed-pressure": [
      "Counterfactual",
      "Adversarial sparring",
      "Novelty transfer",
      "Pressure retest",
    ],
    recall: ["Short recall", "Variation", "Transfer"],
    maintenance: ["One varied check", "Return only if decay appears"],
  };
  return map[method];
}

function taskFromSignal(
  signal: MetaSkillSignal,
  method: InterventionMethod,
  minutes: number,
): MetaCoachTask {
  const difficulty = clamp(
    Math.round(
      48 + (100 - signal.score) * 0.22 + (100 - signal.uncertainty) * 0.08,
    ),
    35,
    88,
  );
  const expectedGain =
    signal.evidence >= 8
      ? clamp(
          Math.round(
            (100 - signal.score) * 0.42 +
              signal.bottleneck * 0.28 +
              signal.expectedCascade * 0.3,
          ),
        )
      : null;
  const cadence =
    method === "maintenance"
      ? Math.max(7, Math.round(signal.halfLifeDays * 0.55))
      : Math.max(1, Math.round(signal.halfLifeDays * 0.22));
  return {
    id: `${signal.id}:${method}`,
    skillId: signal.id,
    title: `${signal.label} · ${methodSequence(method)[0]}`,
    method,
    minutes,
    difficulty,
    reason: `${signal.label} is ${signal.score}/100, ${signal.mastery}, with ${signal.confidence} confidence; bottleneck ${signal.bottleneck}/100 and learning debt ${signal.learningDebt}/100.`,
    followUp: methodSequence(method)[1] ?? null,
    returnInDays: cadence,
    confidence: signal.confidence,
    expectedGain,
    evidence: signal.evidence,
  };
}

function scenario(
  id: string,
  title: string,
  tasks: MetaCoachTask[],
): CurriculumScenario {
  const totalMinutes = tasks.reduce((sum, x) => sum + x.minutes, 0);
  const gains = tasks
    .map((x) => x.expectedGain)
    .filter((v): v is number => v !== null);
  // C4 qualification boundary: this constructor has heuristic task forecasts,
  // but no calibrated intervention-effect model. Aggregate gain/ROI/horizons
  // must therefore remain unavailable while qualification is forecast-only.
  const enough = false;
  const expectedGain = enough ? Math.round(avg(gains)) : null;
  const retentionGain = enough
    ? Math.round(
        avg(
          tasks.map((x) =>
            x.method === "transfer" || x.method === "maintenance"
              ? (x.expectedGain ?? 0) + 8
              : (x.expectedGain ?? 0) - 3,
          ),
        ),
      )
    : null;
  const transferGain = enough
    ? Math.round(
        avg(
          tasks.map((x) =>
            [
              "transfer",
              "novelty-stress",
              "mixed-pressure",
              "sparring",
            ].includes(x.method)
              ? (x.expectedGain ?? 0) + 10
              : (x.expectedGain ?? 0) - 5,
          ),
        ),
      )
    : null;
  const fatigueRisk = clamp(
    Math.round(
      Math.max(0, totalMinutes - 35) * 1.6 +
        tasks.filter((x) => x.difficulty >= 75).length * 8,
    ),
  );
  const opportunityCost = clamp(
    Math.round(tasks.length === 1 ? 28 : tasks.length > 5 ? 22 : 10),
  );
  const roi =
    expectedGain === null || retentionGain === null || transferGain === null
      ? null
      : clamp(
          Math.round(
            expectedGain * 0.45 +
              retentionGain * 0.22 +
              transferGain * 0.23 -
              fatigueRisk * 0.06 -
              opportunityCost * 0.04,
          ),
        );
  return {
    id,
    title,
    items: tasks,
    expectedGain,
    retentionGain,
    transferGain,
    fatigueRisk,
    opportunityCost,
    roi,
    qualification: "forecast-only",
    horizons: {
      today: expectedGain === null ? null : clamp(expectedGain + 8),
      days7:
        expectedGain === null || transferGain === null
          ? null
          : clamp(Math.round(expectedGain * 0.8 + transferGain * 0.2)),
      days30:
        retentionGain === null || transferGain === null
          ? null
          : clamp(Math.round(retentionGain * 0.5 + transferGain * 0.5)),
      days90:
        retentionGain === null || transferGain === null
          ? null
          : clamp(Math.round(retentionGain * 0.35 + transferGain * 0.65)),
    },
  };
}

function effectMeasurement(
  effect: TrainingEffect,
  group: CapabilityGroup | undefined,
): TrainingEffectMeasurement {
  // C4: never synthesize transfer/delayed outcomes from an immediate/practice score.
  const immediate = effect.immediate ?? null;
  const transfer = effect.transfer ?? null;
  const delayed = effect.delayed ?? null;
  return {
    skillId: group?.id ?? effect.id,
    baseline: effect.baseline,
    immediate,
    transfer,
    delayed,
    verdict:
      effect.evidence < 4
        ? "insufficient"
        : effect.verdict === "improving"
          ? "working"
          : effect.verdict === "regressing"
            ? "regressing"
            : "plateau",
  };
}

function derivePolicy(
  signals: MetaSkillSignal[],
  effects: TrainingEffect[],
  now: number,
): LearningPolicyVersion {
  const weakest = signals.slice(0, 5);
  const rules: LearningPolicyRule[] = weakest.map((signal) => {
    const effect = effects.find((x) =>
      x.label
        .toLowerCase()
        .includes(signal.label.toLowerCase().split(" ")[0] ?? ""),
    );
    const method = interventionFor(signal, effect);
    return {
      id: `rule:${signal.id}`,
      when: `${signal.label} is ${signal.mastery} or shows ${signal.uncertainty}% model uncertainty`,
      use: methodSequence(method),
      successMetric: `Transfer >= ${Math.min(90, Math.max(65, signal.score + 8))}% with no regression at delayed retest`,
      evidence: signal.evidence,
    };
  });
  const score = Math.round(avg(weakest.map((x) => 100 - x.uncertainty)));
  return {
    version: 1,
    createdAt: nowIso(now),
    reason:
      "Deterministic Phase 33 policy derived from current evidence, uncertainty, persistence and transfer signals.",
    rules,
    score,
    previousScore: null,
  };
}

export function buildMetaCoach(input: {
  capability: CapabilityModel;
  graph: UniversalEvidenceGraph;
  mri: ChessMRI;
  retention: RetentionItem[];
  calculation: CalculationFingerprint;
  now?: number;
  goals?: string[];
  minutesPerDay?: number;
  tournamentDate?: string | null;
}): MetaCoachModel {
  const now = input.now ?? Date.now();
  const signals: MetaSkillSignal[] = input.capability.groups
    .filter((group) => groupEvidence(group) > 0)
    .map((group) => {
      const evidence = groupEvidence(group);
      const trail = matchingTrail(group, input.graph);
      const mri = input.mri.findings.find((x) => x.id === group.id);
      const effect = input.mri.effects.find((x) =>
        x.label
          .toLowerCase()
          .includes(group.label.toLowerCase().split(" ")[0] ?? ""),
      );
      const retentionItems = matchingRetention(group, input.retention);
      const retention = Math.round(
        avg(retentionItems.map((x) => x.probability)),
      );
      const contextDiversity = Math.min(
        100,
        group.children.length * 14 +
          (trail?.nodes.length ?? 0) * 6 +
          Math.min(30, evidence),
      );
      // C4: capability structure/context diversity is not transfer evidence. Generalization remains unknown-equivalent until held-out evidence is supplied elsewhere.
      const generalization = 0;
      const uncertainty = clamp(
        Math.round(
          100 -
            Math.min(88, evidence * 4) -
            Math.max(0, contextDiversity - 40) * 0.25,
        ),
      );
      const persistence = persistenceFrom(group, trail, effect);
      const lastSeen =
        input.graph.nodes.find((n) =>
          n.label
            .toLowerCase()
            .includes(group.label.toLowerCase().split(" ")[0] ?? ""),
        )?.lastSeenAt ?? null;
      const freshness = recentness(lastSeen, now);
      const learningDebt = clamp(
        Math.round(
          (mri?.severity ?? 100 - group.score) * 0.45 +
            persistence * 0.3 +
            (1 - freshness) * 25,
        ),
      );
      const opportunityCost = clamp(
        Math.round(
          group.score * 0.45 + (100 - (mri?.expectedReturn ?? 50)) * 0.55,
        ),
      );
      const bottleneck = clamp(
        Math.round(
          (100 - group.score) * 0.45 +
            Math.min(35, evidence * 2) +
            (group.id === "calculation" ? 18 : 0),
        ),
      );
      const expectedCascade = clamp(
        Math.round(
          bottleneck * 0.55 +
            (group.id === "calculation"
              ? 30
              : group.id === "practical"
                ? 18
                : 10),
        ),
      );
      const halfLifeDays = Math.max(
        3,
        Math.round(4 + retention * 0.45 + generalization * 0.18),
      );
      const mastery = masteryStability(
        group.score,
        evidence,
        generalization,
        retention,
      );
      return {
        id: group.id,
        label: group.label,
        score: group.score,
        evidence,
        uncertainty,
        confidence: confidenceFromEvidence(evidence),
        trend: mri?.trend ?? "stable",
        retention,
        persistence,
        learningDebt,
        mastery,
        halfLifeDays,
        generalization,
        generalizationQualified: false,
        opportunityCost,
        bottleneck,
        expectedCascade,
        rootCauseCandidates: buildRootCauses(group, input.calculation),
      };
    })
    .sort(
      (a, b) =>
        b.bottleneck +
        b.learningDebt +
        b.expectedCascade -
        (a.bottleneck + a.learningDebt + a.expectedCascade),
    );

  const diagnostics = signals.slice(0, 4).map(
    (signal, index): DiagnosticExercise => ({
      id: `diag:${signal.id}`,
      targetSkillId: signal.id,
      title: `Diagnostic contrast · ${signal.label}`,
      rationale:
        signal.uncertainty >= 60
          ? `Model uncertainty is ${signal.uncertainty}%; use a discriminating exercise before prescribing more volume.`
          : `Confirm whether the current ${signal.label.toLowerCase()} diagnosis still explains recent errors.`,
      informationValue: clamp(
        Math.round(signal.uncertainty * 0.65 + signal.bottleneck * 0.35),
      ),
      contrast: signal.rootCauseCandidates.slice(0, 3).map((x) => x.label),
      difficulty: clamp(
        52 + index * 6 + Math.round((100 - signal.score) * 0.15),
        45,
        85,
      ),
      contexts: [
        "familiar",
        "unfamiliar structure",
        signal.mastery === "robust" ? "time pressure" : "embedded application",
      ],
    }),
  );

  const hypotheses: CausalHypothesis[] = signals
    .slice(0, 5)
    .flatMap((signal) =>
      signal.rootCauseCandidates.slice(0, 2).map((cause, index) => ({
        id: `hyp:${signal.id}:${cause.id}`,
        symptom: signal.label,
        rootCause: cause.label,
        confidence: Math.min(
          49,
          clamp(
            Math.round(
              (100 - signal.uncertainty) * 0.45 +
                cause.probability * 0.35 +
                Math.min(20, signal.evidence * 2),
            ),
          ),
        ),
        chain: [
          cause.label,
          `degrades ${signal.label.toLowerCase()}`,
          `produces recurring ${signal.label.toLowerCase()} errors`,
        ],
        intervention:
          index === 0
            ? interventionFor(
                signal,
                input.mri.effects.find((x) =>
                  x.label
                    .toLowerCase()
                    .includes(signal.label.toLowerCase().split(" ")[0] ?? ""),
                ),
              )
            : "diagnostic",
        falsifier: `If ${signal.label.toLowerCase()} does not improve after a targeted ${cause.label.toLowerCase()} intervention plus transfer retest, reduce this causal link.`,
        evidence: signal.evidence,
      })),
    )
    .slice(0, 8);

  const contradictions: Contradiction[] = signals
    .filter(
      (s) =>
        (s.score >= 75 && s.persistence >= 65) ||
        (s.score < 55 && s.trend === "improving" && s.retention >= 80),
    )
    .map((s) => ({
      id: `contradiction:${s.id}`,
      skillId: s.id,
      description:
        s.score >= 75
          ? `Headline score is strong (${s.score}) but error persistence remains high (${s.persistence}).`
          : `Headline score remains low (${s.score}) while recent/retention evidence is materially stronger.`,
      severity: clamp(Math.abs(s.score - (100 - s.persistence))),
      resolution:
        "Split by context and recency before changing the coaching policy; do not average contradictory evidence blindly.",
    }));

  const primary = signals[0];
  const secondary = signals[1];
  const tertiary = signals[2];
  const make = (
    signal: MetaSkillSignal | undefined,
    method: InterventionMethod,
    minutes: number,
  ) => (signal ? taskFromSignal(signal, method, minutes) : null);
  const focused = [
    make(
      primary,
      primary ? interventionFor(primary, input.mri.effects[0]) : "diagnostic",
      18,
    ),
    make(
      secondary,
      secondary ? interventionFor(secondary, input.mri.effects[1]) : "transfer",
      10,
    ),
  ].filter((x): x is MetaCoachTask => Boolean(x));
  const balanced = [
    make(
      primary,
      primary ? interventionFor(primary, input.mri.effects[0]) : "diagnostic",
      12,
    ),
    make(secondary, "transfer", 8),
    make(tertiary, "maintenance", 6),
  ].filter((x): x is MetaCoachTask => Boolean(x));
  const transferHeavy = [
    make(primary, "counterfactual", 10),
    make(primary, "sparring", 12),
    make(secondary, "novelty-stress", 8),
  ].filter((x): x is MetaCoachTask => Boolean(x));
  const scenarios = [
    scenario("focused", "Focused bottleneck", focused),
    scenario("balanced", "Balanced transfer", balanced),
    scenario("transfer", "Transfer-heavy", transferHeavy),
  ].sort((a, b) => (b.roi ?? -1) - (a.roi ?? -1));
  const selectedScenario = scenarios[0] ?? null;
  const today = selectedScenario?.items ?? [];

  const policy = derivePolicy(signals, input.mri.effects, now);
  const effects = input.mri.effects.map((effect) =>
    effectMeasurement(
      effect,
      input.capability.groups.find((g) =>
        effect.label
          .toLowerCase()
          .includes(g.label.toLowerCase().split(" ")[0] ?? ""),
      ),
    ),
  );
  const learningDebt = signals
    .filter((s) => s.learningDebt >= 45)
    .slice(0, 6)
    .map((s) => ({
      skillId: s.id,
      label: s.label,
      score: s.learningDebt,
      message: `${s.label} has accumulated ${s.learningDebt}/100 learning debt; it remains important but player override is preserved.`,
    }));
  const maintenance = signals
    .filter(
      (s) => s.mastery === "robust" || s.mastery === "highly-transferable",
    )
    .map((s) => ({
      skillId: s.id,
      label: s.label,
      cadenceDays: Math.max(7, Math.round(s.halfLifeDays * 0.6)),
      reason: `${s.label} is ${s.mastery}; use minimum effective maintenance rather than intensive training.`,
    }));
  const strategySwitches = signals
    .filter(() =>
      input.mri.effects.some(
        (e) => e.verdict === "flat" || e.verdict === "regressing",
      ),
    )
    .slice(0, 4)
    .map((s) => ({
      skillId: s.id,
      from: "repeated-drill",
      to: s.persistence >= 70 ? "mixed-pressure" : "counterfactual",
      reason:
        "Recent intervention evidence is flat/regressing; test a different method instead of repeating the same strategy.",
    }));
  const confidenceChallenges = signals.slice(0, 6).map((s) => {
    const calibration = input.calculation.confidenceCalibration;
    const accuracy = s.score;
    const zone: "overconfident" | "underconfident" | "calibrated" =
      calibration === null
        ? "calibrated"
        : calibration < 55 && accuracy < 65
          ? "overconfident"
          : calibration < 55 && accuracy >= 70
            ? "underconfident"
            : "calibrated";
    return {
      skillId: s.id,
      zone,
      action:
        zone === "overconfident"
          ? "Use commit-before-reveal exercises with confidence recorded."
          : zone === "underconfident"
            ? "Use independent application with reduced hints to build calibrated trust."
            : "Maintain periodic confidence checks.",
    };
  });
  const escalation = signals
    .filter((s) => s.persistence >= 45)
    .slice(0, 6)
    .map((s) => {
      const level =
        s.persistence >= 85
          ? 7
          : s.persistence >= 75
            ? 6
            : s.persistence >= 65
              ? 5
              : s.persistence >= 55
                ? 4
                : 3;
      const methods: InterventionMethod[] = [
        "explanation",
        "repeated-drill",
        "transfer",
        "counterfactual",
        "sparring",
        "novelty-stress",
        "mixed-pressure",
      ];
      return {
        skillId: s.id,
        level,
        method: methods[level - 1]!,
        reason: `${s.persistence}/100 persistence requires escalation beyond ordinary repetition.`,
      };
    });
  const strongest = [...signals].sort((a, b) => b.score - a.score)[0];
  const explanationDosage: SessionDesign["explanationDosage"] =
    primary && primary.score < 45
      ? "full"
      : primary && primary.persistence > 70
        ? "counterfactual"
        : primary && primary.uncertainty > 60
          ? "concept-hint"
          : "short-hint";
  const autonomyLevel = (
    primary?.mastery === "highly-transferable"
      ? 5
      : primary?.mastery === "robust"
        ? 4
        : primary?.mastery === "stable"
          ? 3
          : primary?.mastery === "developing"
            ? 2
            : 1
  ) as 1 | 2 | 3 | 4 | 5;
  const sessionDesign: SessionDesign = {
    warmUp:
      strongest && strongest.mastery !== "fragile"
        ? `3-minute ${strongest.label.toLowerCase()} maintenance warm-up`
        : "No warm-up; begin with a diagnostic to avoid contaminating the baseline",
    sequence: [
      "diagnostic",
      "high-load bottleneck work",
      "transfer or sparring",
      "low-load retention check",
      "independent application",
    ],
    ending:
      primary?.retention && primary.retention < 65
        ? "Finish with one successful varied recall to reinforce retention"
        : "Finish after an independent transfer attempt; avoid extra assisted repetition",
    explanationDosage,
    autonomyLevel,
    rationale: `Assistance is calibrated to ${primary?.mastery ?? "unknown"} mastery and ${primary?.uncertainty ?? 100}% model uncertainty.`,
  };
  const goals = input.goals?.length ? input.goals : ["general improvement"];
  const daysToTournament = input.tournamentDate
    ? Math.ceil((Date.parse(input.tournamentDate) - now) / 86_400_000)
    : null;
  const conflicts: string[] = [];
  if (
    daysToTournament !== null &&
    daysToTournament >= 0 &&
    daysToTournament <= 7 &&
    goals.some((g) => /new repertoire|learn.*opening/i.test(g))
  )
    conflicts.push(
      "Large repertoire expansion conflicts with near-term tournament readiness; prefer recall and familiar-line stabilization.",
    );
  const goalOptimization: GoalOptimization = {
    goals,
    conflicts,
    weighting: Object.fromEntries(
      signals.map((s) => [
        s.id,
        clamp(
          Math.round(
            s.bottleneck * 0.45 +
              s.expectedCascade * 0.35 +
              s.learningDebt * 0.2,
          ),
        ),
      ]),
    ),
    recommendation:
      conflicts[0] ??
      `Prioritize ${primary?.label ?? "diagnostic evidence"} while preserving a small diversity floor across other domains.`,
  };
  const antiOvertraining = signals
    .filter((s) => s.score >= 80 && s.opportunityCost >= 55)
    .map((s) => ({
      skillId: s.id,
      warning: `${s.label} is already strong (${s.score}/100); additional intensive work has low expected return.`,
      opportunityCost: s.opportunityCost,
    }));
  const diversityFloor = signals
    .slice(-Math.min(4, signals.length))
    .map((s) => ({
      domain: s.label,
      minimumMinutes:
        s.mastery === "robust" || s.mastery === "highly-transferable" ? 3 : 5,
      reason:
        "Maintain broad chess competence without displacing the primary bottleneck.",
    }));
  const pathAdjustments = signals.map((s) => ({
    skillId: s.id,
    action:
      s.mastery === "robust" || s.mastery === "highly-transferable"
        ? "compress"
        : ("expand" as "compress" | "expand"),
    reason:
      s.mastery === "robust" || s.mastery === "highly-transferable"
        ? "Prerequisite evidence is robust; skip redundant introductory material."
        : s.generalization < 55
          ? "Transfer/generalization is weak; insert prerequisite and varied-context work."
          : "Continue current depth until stability improves.",
  }));
  const conceptDifficulty = signals.map((s) => ({
    skillId: s.id,
    difficulty: clamp(
      Math.round(
        (100 - s.score) * 0.5 +
          s.persistence * 0.25 +
          (100 - s.retention) * 0.25,
      ),
    ),
    reason:
      "Personal difficulty combines error rate, persistence and retention rather than a generic label.",
  }));
  const failureConditions = signals
    .slice(0, 5)
    .flatMap((s) => [
      {
        skillId: s.id,
        condition: "time pressure",
        risk: clamp(
          Math.round((100 - s.score) * 0.55 + s.persistence * 0.35 + 10),
        ),
        evidence: s.evidence,
      },
      {
        skillId: s.id,
        condition: "unfamiliar context",
        risk: clamp(
          Math.round((100 - s.generalization) * 0.7 + s.uncertainty * 0.3),
        ),
        evidence: s.evidence,
      },
    ])
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 8);
  const compoundWeaknesses = signals
    .slice(0, 4)
    .flatMap((a, i) =>
      signals.slice(i + 1, 4).map((b) => ({
        skills: [a.label, b.label],
        severity: clamp(
          Math.round(
            (a.bottleneck + b.bottleneck + a.persistence + b.persistence) / 4 +
              12,
          ),
        ),
        explanation: `Moderate weakness in ${a.label.toLowerCase()} combined with ${b.label.toLowerCase()} can amplify errors beyond either signal alone.`,
      })),
    )
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 4);
  const habits = [
    {
      id: "three-candidates",
      habit:
        "Generate at least three plausible candidates before deep calculation",
      leverage:
        input.calculation.candidateGeneration === null
          ? 0
          : clamp(100 - input.calculation.candidateGeneration + 35),
      evidence: input.calculation.evidence,
      reason:
        "Targets candidate blindness while supporting tactics, defense and conversion.",
    },
    {
      id: "opponent-forcing",
      habit:
        "Scan the opponent's checks, captures and threats before committing",
      leverage:
        input.calculation.opponentResourceDetection === null
          ? 0
          : clamp(100 - input.calculation.opponentResourceDetection + 35),
      evidence: input.calculation.evidence,
      reason:
        "Targets opponent-resource blindness across calculation and conversion.",
    },
    {
      id: "reevaluate",
      habit: "Re-evaluate after forcing exchanges before continuing a line",
      leverage:
        input.calculation.evaluationAccuracy === null
          ? 0
          : clamp(100 - input.calculation.evaluationAccuracy + 25),
      evidence: input.calculation.evidence,
      reason: "Reduces stale leaf evaluation and premature commitment.",
    },
  ].sort((a, b) => b.leverage - a.leverage);
  const regressionWarnings = signals
    .filter((s) => s.trend === "worsening" || s.retention < 50)
    .map((s) => ({
      skillId: s.id,
      severity: clamp(
        Math.round(
          (100 - s.retention) * 0.55 + (s.trend === "worsening" ? 35 : 0),
        ),
      ),
      reason: `Early warning: ${s.label} shows ${s.trend} trend with ${s.retention}% retention.`,
    }));
  const robustnessTests = signals.slice(0, 5).map((s) => ({
    skillId: s.id,
    contexts: [
      "quiet position",
      "defending",
      "different opening family",
      "late variation",
      "time pressure",
    ],
    reason: `Separate familiar drill performance from transferable ${s.label.toLowerCase()} skill.`,
  }));

  const selfAudit = [
    ...contradictions
      .slice(0, 3)
      .map((c) => `Resolve contradiction: ${c.description}`),
    ...signals
      .filter(
        (s) => s.confidence === "insufficient" || s.confidence === "emerging",
      )
      .slice(0, 3)
      .map(
        (s) =>
          `Downgrade ${s.label} conclusion until more evidence is collected.`,
      ),
    ...(signals.some((s) => s.trend === "improving")
      ? [
          "Recent improvement exists; prevent stale historical evidence from dominating current curriculum.",
        ]
      : []),
    "Re-score policy after each completed session and delayed transfer check; roll back changes that reduce transfer/retention.",
  ];
  const ceilingSignal = signals[0] ?? null;
  const ceiling = ceilingSignal
    ? {
        constraint: ceilingSignal.label,
        confidence: ceilingSignal.confidence,
        explanation: `${ceilingSignal.label} is the current internal bottleneck (${ceilingSignal.bottleneck}/100), not a rating prediction. ${ceilingSignal.expectedCascade}/100 downstream cascade potential makes it high leverage.`,
      }
    : null;

  return {
    generatedAt: nowIso(now),
    summary: primary
      ? `Meta-Coach currently prioritizes ${primary.label}: bottleneck ${primary.bottleneck}/100, ${primary.confidence} confidence, ${primary.uncertainty}% uncertainty. ${
          selectedScenario
            ? selectedScenario.roi === null
              ? `${selectedScenario.title} remains forecast-only; calibrated ROI is unavailable.`
              : `${selectedScenario.title} has the strongest calibrated ROI (${selectedScenario.roi}/100).`
            : "More evidence is required."
        }`
      : "More reviewed games and training evidence are required before optimizing policy.",
    skillSignals: signals,
    uncertaintyMap: signals.map((s) => ({
      skillId: s.id,
      uncertainty: s.uncertainty,
      confidence: s.confidence,
    })),
    diagnostics,
    hypotheses,
    contradictions,
    scenarios,
    selectedScenario,
    today,
    policy,
    effects,
    selfAudit,
    learningDebt,
    maintenance,
    ceiling,
    strategySwitches,
    confidenceChallenges,
    escalation,
    sessionDesign,
    goalOptimization,
    antiOvertraining,
    diversityFloor,
    pathAdjustments,
    conceptDifficulty,
    failureConditions,
    compoundWeaknesses,
    habits,
    regressionWarnings,
    robustnessTests,
  };
}

export function buildMicroSkillMap(
  capability: CapabilityModel,
): Record<string, string[]> {
  return Object.fromEntries(
    capability.groups.map((group) => [group.id, buildMicroSkills(group)]),
  );
}

export function compareTrainingScenarios(
  model: MetaCoachModel,
  minutesPerDay: number,
): CurriculumScenario[] {
  const factor = clamp(minutesPerDay / 30, 0.35, 2);
  return model.scenarios
    .map((s) => ({
      ...s,
      expectedGain:
        s.expectedGain === null
          ? null
          : clamp(Math.round(s.expectedGain * Math.sqrt(factor))),
      retentionGain:
        s.retentionGain === null
          ? null
          : clamp(
              Math.round(
                s.retentionGain * Math.min(1.25, 0.75 + factor * 0.25),
              ),
            ),
      transferGain:
        s.transferGain === null
          ? null
          : clamp(
              Math.round(s.transferGain * Math.min(1.2, 0.8 + factor * 0.2)),
            ),
      fatigueRisk: clamp(Math.round(s.fatigueRisk * Math.max(0.75, factor))),
    }))
    .sort((a, b) => (b.roi ?? -1) - (a.roi ?? -1));
}

const POLICY_KEY = "chessanvil.meta-coach.policy-history.v1";

export function readPolicyHistory(): LearningPolicyVersion[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(POLICY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.slice(-12) : [];
  } catch {
    return [];
  }
}

export function persistPolicy(
  policy: LearningPolicyVersion,
): LearningPolicyVersion[] {
  if (typeof window === "undefined") return [policy];
  const history = readPolicyHistory();
  const last = history.at(-1);
  const next: LearningPolicyVersion = {
    ...policy,
    version: (last?.version ?? 0) + 1,
    previousScore: last?.score ?? null,
  };
  const updated = [...history, next].slice(-12);
  window.localStorage.setItem(POLICY_KEY, JSON.stringify(updated));
  return updated;
}
