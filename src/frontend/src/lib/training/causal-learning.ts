import type { ChessMRI } from "@/lib/player/chess-mri";
import type { UniversalEvidenceGraph } from "@/lib/player/universal-evidence-graph";
import type { MetaCoachModel } from "@/lib/training/meta-coach";
import type { MetaCoachOmegaModel } from "@/lib/training/meta-coach-omega";
import type {
  ErrorGenome,
  MistakePrecursor,
  PlayerOSConfidence,
  PlayerOSModel,
  PositionGenome,
} from "@/lib/training/player-os";
import type { TrainingEvent } from "@/lib/training/progress";
import type { RetentionItem } from "@/lib/training/retention-engine";

export interface EvidenceReliability {
  id: string;
  claim: string;
  evidence: number;
  recency: number;
  consistency: number;
  counterexamples: number;
  confidence: PlayerOSConfidence;
  reliability: number;
}

export interface CausalImprovementLink {
  id: string;
  intervention: string;
  targetSkill: string;
  expectedChange: number | null;
  observedImmediate: number | null;
  observedTransfer: number | null;
  observedDelayed: number | null;
  causalConfidence: PlayerOSConfidence;
  evidence: number;
  verdict:
    | "unproven"
    | "promising"
    | "working"
    | "transfer-limited"
    | "regressing";
  explanation: string;
}

export interface CounterfactualTrainingPath {
  id: string;
  title: string;
  horizonDays: 7 | 30 | 90;
  expectedGain: number | null;
  retention: number | null;
  transfer: number | null;
  fatigueRisk: number;
  expectedRegret: number;
  confidence: PlayerOSConfidence;
  state?: "forecast";
  calibrated?: boolean;
  rationale: string;
}

export interface SkillTransferEdge {
  from: string;
  to: string;
  effect: "positive-transfer" | "neutral" | "interference";
  strength: number;
  evidence: number;
  explanation: string;
}

export interface ForgettingForecast {
  id: string;
  label: string;
  currentRetention: number;
  daysUntilUnreliable: number;
  reviewBy: string;
  risk: number;
  evidence: number;
  confidence: PlayerOSConfidence;
}

export interface TrainingDoseCurve {
  skillId: string;
  label: string;
  minimumEffectiveMinutes: number;
  optimalMinutes: number;
  diminishingReturnsAfter: number;
  overloadRiskAfter: number;
  marginalReturn: number;
  stopRule: string;
}

export interface ChessExperiment {
  id: string;
  hypothesis: string;
  control: string;
  intervention: string;
  sampleTarget: number;
  successMetric: string;
  falsifier: string;
  informationValue: number;
  status: "proposed" | "ready";
}

export interface PersonalChessResearchLab {
  generatedAt: string;
  causalLinks: CausalImprovementLink[];
  counterfactualPaths: CounterfactualTrainingPath[];
  transferGraph: SkillTransferEdge[];
  forgettingForecasts: ForgettingForecast[];
  doseCurves: TrainingDoseCurve[];
  reliability: EvidenceReliability[];
  experiments: ChessExperiment[];
  positionGenomes: PositionGenome[];
  errorGenomes: ErrorGenome[];
  precursors: MistakePrecursor[];
  activeHypotheses: number;
  confirmedSignals: number;
  disputedSignals: number;
  summary: string;
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;
const DAY = 86_400_000;

function confidence(evidence: number): PlayerOSConfidence {
  if (evidence >= 24) return "established";
  if (evidence >= 12) return "high";
  if (evidence >= 6) return "moderate";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function outcomeScore(
  events: TrainingEvent[],
  stage: TrainingEvent["outcomeStage"],
  assignment: TrainingEvent["assignment"],
): number | null {
  const rows = events.filter(
    (event) =>
      event.outcomeStage === stage &&
      event.assignment === assignment &&
      !event.assisted,
  );
  if (!rows.length) return null;
  const scores = rows.map(
    (event) => event.outcomeScore ?? (event.success ? 100 : 0),
  );
  return Math.round(
    scores.reduce((sum, value) => sum + value, 0) / scores.length,
  );
}

function buildCausalLinks(
  meta: MetaCoachModel,
  history: TrainingEvent[],
): CausalImprovementLink[] {
  return meta.effects
    .map((effect) => {
      const signal = meta.skillSignals.find(
        (item) => item.id === effect.skillId,
      );
      const intervention =
        meta.escalation.find((item) => item.skillId === effect.skillId)
          ?.method ?? "evidence-gated practice";
      const outcomes = history.filter(
        (event) =>
          event.evidenceKind === "intervention-outcome" &&
          Boolean(event.interventionId) &&
          (event.interventionId === effect.skillId ||
            event.interventionId?.includes(effect.skillId)),
      );
      const distinctEvents = new Map(
        outcomes.map((event) => [event.sourceEventId ?? event.id, event]),
      );
      const qualified = [...distinctEvents.values()];
      const interventionRows = qualified.filter(
        (event) => event.assignment === "intervention",
      );
      const comparisonRows = qualified.filter(
        (event) => event.assignment === "comparison",
      );
      const hasComparator =
        interventionRows.length > 0 && comparisonRows.length > 0;
      const immediate = hasComparator
        ? outcomeScore(qualified, "immediate", "intervention")
        : null;
      const transfer = hasComparator
        ? outcomeScore(qualified, "transfer", "intervention")
        : null;
      const delayed = hasComparator
        ? outcomeScore(qualified, "delayed", "intervention")
        : null;
      const comparisonTransfer = hasComparator
        ? outcomeScore(qualified, "transfer", "comparison")
        : null;
      const evidence = qualified.length;
      const working =
        transfer !== null &&
        comparisonTransfer !== null &&
        transfer >= comparisonTransfer + 8;
      const regressing =
        transfer !== null &&
        comparisonTransfer !== null &&
        transfer <= comparisonTransfer - 8;
      const verdict: CausalImprovementLink["verdict"] =
        !hasComparator || evidence < 6
          ? "unproven"
          : regressing
            ? "regressing"
            : working && delayed !== null
              ? "working"
              : working
                ? "promising"
                : "transfer-limited";
      const expectedChange =
        meta.today.find((task) => task.skillId === effect.skillId)
          ?.expectedGain ?? null;
      return {
        id: `causal:${effect.skillId}`,
        intervention,
        targetSkill: signal?.label ?? effect.skillId,
        expectedChange,
        observedImmediate: immediate,
        observedTransfer: transfer,
        observedDelayed: delayed,
        causalConfidence: hasComparator
          ? confidence(
              Math.min(interventionRows.length, comparisonRows.length) * 2,
            )
          : "insufficient",
        evidence,
        verdict,
        explanation: !hasComparator
          ? "No matched intervention/comparison outcomes exist yet; this remains a hypothesis, not a causal claim."
          : transfer === null
            ? "Matched groups exist, but a real held-out transfer outcome has not been recorded yet."
            : `Intervention transfer ${transfer}/100 versus comparison ${comparisonTransfer ?? "pending"}/100; delayed intervention evidence ${delayed ?? "pending"}.`,
      };
    })
    .sort((a, b) => b.evidence - a.evidence);
}

function buildCounterfactualPaths(
  meta: MetaCoachModel,
  omega: MetaCoachOmegaModel,
): CounterfactualTrainingPath[] {
  const horizons: Array<7 | 30 | 90> = [7, 30, 90];
  return meta.scenarios
    .flatMap((scenario, index) =>
      horizons.map((horizon) => {
        const shadow = omega.shadowCurricula.find(
          (item) => item.sourceScenarioId === scenario.id,
        );
        const scale = Math.sqrt(horizon / 7);
        const expectedGain =
          scenario.expectedGain === null
            ? null
            : clamp(scenario.expectedGain * scale * 0.72);
        const retention =
          scenario.retentionGain === null
            ? null
            : clamp(scenario.retentionGain + Math.log2(horizon / 7 + 1) * 8);
        const transfer =
          scenario.transferGain === null
            ? null
            : clamp(scenario.transferGain + (horizon >= 30 ? 6 : 0));
        const fatigueRisk = clamp(
          scenario.fatigueRisk *
            (horizon >= 90 ? 1.18 : horizon >= 30 ? 1.08 : 1),
        );
        const expectedRegret =
          shadow?.expectedRegret ??
          (scenario.roi === null ? 100 : clamp(100 - scenario.roi));
        const evidence = Math.round(
          mean(
            scenario.items.map((task) => task.evidence),
            0,
          ),
        );
        return {
          id: `counterfactual:${scenario.id}:${horizon}`,
          title: `${scenario.title} · ${horizon}d`,
          horizonDays: horizon,
          expectedGain,
          retention,
          transfer,
          fatigueRisk,
          expectedRegret,
          confidence: confidence(evidence),
          rationale: `Uncalibrated scenario forecast only; no causal effect is asserted. Horizon ${horizon} days, scenario rank ${index + 1}.`,
        };
      }),
    )
    .sort(
      (a, b) =>
        (b.expectedGain ?? -1) +
        (b.transfer ?? -1) -
        b.fatigueRisk -
        ((a.expectedGain ?? -1) + (a.transfer ?? -1) - a.fatigueRisk),
    );
}

function buildTransferGraph(
  omega: MetaCoachOmegaModel,
  meta: MetaCoachModel,
): SkillTransferEdge[] {
  return omega.interference.map((edge) => {
    const fromEvidence =
      meta.skillSignals.find((item) => item.id === edge.from)?.evidence ?? 0;
    const toEvidence =
      meta.skillSignals.find((item) => item.id === edge.to)?.evidence ?? 0;
    return {
      from: edge.from,
      to: edge.to,
      effect: edge.effect,
      strength: edge.strength,
      evidence: Math.min(fromEvidence, toEvidence),
      explanation: edge.reason,
    };
  });
}

function buildForgettingForecasts(
  retention: RetentionItem[],
  now: number,
): ForgettingForecast[] {
  return retention
    .slice(0, 20)
    .map((item) => {
      const daysToReview = Math.max(
        0,
        Math.ceil((Date.parse(item.nextReviewAt) - now) / DAY),
      );
      const decayPerDay = Math.max(
        0.4,
        (100 - item.probability) / Math.max(7, daysToReview + 7),
      );
      const daysUntilUnreliable =
        item.probability <= 60
          ? 0
          : Math.max(1, Math.ceil((item.probability - 60) / decayPerDay));
      return {
        id: `forget:${item.id}`,
        label: item.label,
        currentRetention: item.probability,
        daysUntilUnreliable,
        reviewBy: new Date(now + daysUntilUnreliable * DAY).toISOString(),
        risk: clamp(
          100 - item.probability + (daysUntilUnreliable <= 7 ? 20 : 0),
        ),
        evidence: item.level,
        confidence: confidence(item.level),
      };
    })
    .sort(
      (a, b) =>
        a.daysUntilUnreliable - b.daysUntilUnreliable || b.risk - a.risk,
    );
}

function buildDoseCurves(
  omega: MetaCoachOmegaModel,
  playerOS: PlayerOSModel,
): TrainingDoseCurve[] {
  return omega.dosage.map((dose) => {
    const overloadAdjustment =
      playerOS.calculationCollapseRisk >= 65
        ? -4
        : playerOS.adaptationReadiness >= 70
          ? 4
          : 0;
    const optimalMinutes = Math.max(
      dose.minimumEffectiveMinutes,
      Math.round(
        (dose.minimumEffectiveMinutes + dose.maximumUsefulMinutes) / 2,
      ),
    );
    return {
      skillId: dose.skillId,
      label: dose.label,
      minimumEffectiveMinutes: dose.minimumEffectiveMinutes,
      optimalMinutes,
      diminishingReturnsAfter: dose.maximumUsefulMinutes,
      overloadRiskAfter: Math.max(
        dose.minimumEffectiveMinutes + 2,
        dose.maximumUsefulMinutes + overloadAdjustment,
      ),
      marginalReturn: dose.marginalReturn,
      stopRule: dose.stopRule,
    };
  });
}

function reliability(
  meta: MetaCoachModel,
  graph: UniversalEvidenceGraph,
): EvidenceReliability[] {
  return meta.skillSignals
    .map((signal) => {
      const counterexamples = meta.contradictions.filter(
        (item) => item.skillId === signal.id,
      ).length;
      const recency = graph.nodes
        .filter((node) => node.lastSeenAt)
        .some(
          (node) => Date.now() - Date.parse(node.lastSeenAt ?? "") <= 30 * DAY,
        )
        ? 80
        : 45;
      const consistency = clamp(
        100 - signal.uncertainty - counterexamples * 12,
      );
      const score = clamp(
        signal.evidence * 4 +
          recency * 0.2 +
          consistency * 0.35 -
          counterexamples * 10,
      );
      return {
        id: `reliability:${signal.id}`,
        claim: `${signal.label} is a current training constraint`,
        evidence: signal.evidence,
        recency,
        consistency,
        counterexamples,
        confidence: confidence(signal.evidence),
        reliability: score,
      };
    })
    .sort((a, b) => b.reliability - a.reliability);
}

function experiments(
  meta: MetaCoachModel,
  omega: MetaCoachOmegaModel,
): ChessExperiment[] {
  const diagnosticExperiments = meta.diagnostics
    .slice(0, 3)
    .map((diagnostic) => ({
      id: `experiment:${diagnostic.id}`,
      hypothesis: `The main limitation in ${diagnostic.targetSkillId} is one of: ${diagnostic.contrast.join(" / ")}.`,
      control: "Solve a matched set using the current normal thinking process.",
      intervention: `Repeat a matched set after the ${diagnostic.title.toLowerCase()} protocol.`,
      sampleTarget: Math.max(12, diagnostic.contrast.length * 6),
      successMetric:
        "Accuracy improves without a disproportionate increase in thinking time, then transfers to a novel position set.",
      falsifier:
        "No accuracy/transfer gain, or improvement disappears in the novel-position set.",
      informationValue: diagnostic.informationValue,
      status:
        diagnostic.informationValue >= 55
          ? ("ready" as const)
          : ("proposed" as const),
    }));
  const falsifierExperiments = omega.falsification.slice(0, 2).map((test) => ({
    id: `experiment:falsifier:${test.hypothesisId}`,
    hypothesis: test.claim,
    control: `Observe current behavior without changing the active curriculum; alternative: ${test.alternative}.`,
    intervention: test.decisiveEvidence,
    sampleTarget: 12,
    successMetric:
      "The predicted direction survives a delayed and cross-context retest.",
    falsifier: test.decisiveEvidence,
    informationValue: clamp(45 + test.confidence * 0.45),
    status:
      test.status === "untested" ? ("ready" as const) : ("proposed" as const),
  }));
  return [...diagnosticExperiments, ...falsifierExperiments].sort(
    (a, b) => b.informationValue - a.informationValue,
  );
}

export function buildPersonalChessResearchLab(input: {
  playerOS: PlayerOSModel;
  meta: MetaCoachModel;
  omega: MetaCoachOmegaModel;
  mri: ChessMRI;
  graph: UniversalEvidenceGraph;
  history: TrainingEvent[];
  retention: RetentionItem[];
  positionGenomes: PositionGenome[];
  errorGenomes: ErrorGenome[];
  precursors: MistakePrecursor[];
  now?: number;
}): PersonalChessResearchLab {
  const now = input.now ?? Date.now();
  const causalLinks = buildCausalLinks(input.meta, input.history);
  const reliabilityRows = reliability(input.meta, input.graph);
  const confirmedSignals = causalLinks.filter(
    (link) =>
      link.verdict === "working" && link.causalConfidence !== "insufficient",
  ).length;
  const disputedSignals =
    input.meta.contradictions.length +
    input.omega.falsification.filter((test) => test.status === "challenged")
      .length;
  const counterfactualPaths = buildCounterfactualPaths(input.meta, input.omega);
  const transferGraph = buildTransferGraph(input.omega, input.meta);
  const forgettingForecasts = buildForgettingForecasts(input.retention, now);
  const doseCurves = buildDoseCurves(input.omega, input.playerOS);
  const experimentRows = experiments(input.meta, input.omega);
  const activeHypotheses =
    input.meta.hypotheses.length +
    input.omega.falsification.filter((test) => test.status === "untested")
      .length;
  return {
    generatedAt: new Date(now).toISOString(),
    causalLinks,
    counterfactualPaths,
    transferGraph,
    forgettingForecasts,
    doseCurves,
    reliability: reliabilityRows,
    experiments: experimentRows,
    positionGenomes: input.positionGenomes,
    errorGenomes: input.errorGenomes,
    precursors: input.precursors,
    activeHypotheses,
    confirmedSignals,
    disputedSignals,
    summary: `Research Lab tracks ${activeHypotheses} active hypotheses, ${confirmedSignals} evidence-backed improvement link${confirmedSignals === 1 ? "" : "s"}, and ${disputedSignals} disputed signal${disputedSignals === 1 ? "" : "s"}. Recommendations remain falsifiable rather than self-confirming.`,
  };
}
