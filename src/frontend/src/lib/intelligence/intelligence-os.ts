import type {
  IntegratedChessDigitalTwin,
  TwinCalibrationEvent,
} from "@/lib/intelligence/chess-digital-twin";
import type { ChessWorldModel } from "@/lib/intelligence/chess-world-model";
import type { PredictiveWeakness } from "@/lib/intelligence/predictive-weakness";
import type { PlayerRepresentationSnapshot } from "@/lib/player/player-representation-model";
import type { UniversalEvidenceGraph } from "@/lib/player/universal-evidence-graph";
import type { AutonomousTrainingLab } from "@/lib/training/autonomous-training-lab";
import type { MetaCoachModel } from "@/lib/training/meta-coach";

export const INTELLIGENCE_PREDICTIONS_KEY =
  "chessanvil.intelligence-predictions.v1";
const MAX_PREDICTIONS = 240;

export type IntelligenceConfidence =
  | "insufficient"
  | "low"
  | "moderate"
  | "high";

export interface EvidenceReference {
  id: string;
  source: string;
  summary: string;
  evidence: number;
  confidence: IntelligenceConfidence;
}

export interface IntelligenceHypothesis {
  id: string;
  symptom: string;
  hypothesis: string;
  confidence: number;
  confidenceBand: IntelligenceConfidence;
  evidence: EvidenceReference[];
  counterEvidence: string[];
  decisiveTest: string;
  status: "active" | "weak" | "supported";
}

export interface IntelligenceRecommendation {
  id: string;
  title: string;
  action: string;
  targetCapability: string;
  confidence: IntelligenceConfidence;
  evidence: EvidenceReference[];
  measurement: string;
  ifItFails: string;
  priority: number;
}

export interface DecisionTrace {
  id: string;
  recommendationId: string;
  evidence: string[];
  interpretation: string;
  hypothesis: string;
  recommendation: string;
  expectedSignal: string;
}

export interface IntelligencePredictionRecord {
  version: 1;
  id: string;
  kind: string;
  sourceId: string;
  predictedProbability: number;
  observedOutcome: boolean | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CalibrationBin {
  label: string;
  predictions: number;
  averageForecast: number;
  observedRate: number | null;
  absoluteGap: number | null;
}

export interface PredictionCalibration {
  evidence: number;
  brierScore: number | null;
  calibrationScore: number | null;
  bins: CalibrationBin[];
  verdict: IntelligenceConfidence;
}

export interface SelfAuditFinding {
  id: string;
  severity: "info" | "review" | "block";
  area: string;
  finding: string;
  action: string;
}

export interface IntelligenceOSModel {
  version: 1;
  generatedAt: string;
  hypotheses: IntelligenceHypothesis[];
  recommendations: IntelligenceRecommendation[];
  traces: DecisionTrace[];
  calibration: PredictionCalibration;
  contradictions: string[];
  selfAudit: SelfAuditFinding[];
  confidence: IntelligenceConfidence;
  summary: string;
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));

function confidenceFor(evidence: number): IntelligenceConfidence {
  if (evidence >= 16) return "high";
  if (evidence >= 7) return "moderate";
  if (evidence >= 2) return "low";
  return "insufficient";
}

function evidenceRef(
  id: string,
  source: string,
  summary: string,
  evidence: number,
): EvidenceReference {
  return {
    id,
    source,
    summary,
    evidence,
    confidence: confidenceFor(evidence),
  };
}

function hypothesisStatus(
  confidence: number,
  evidence: number,
): IntelligenceHypothesis["status"] {
  if (evidence < 2 || confidence < 35) return "weak";
  if (confidence >= 70 && evidence >= 7) return "supported";
  return "active";
}

function buildHypotheses(input: {
  meta: MetaCoachModel;
  representation: PlayerRepresentationSnapshot;
  predictions: PredictiveWeakness[];
  lab: AutonomousTrainingLab;
}): IntelligenceHypothesis[] {
  const hypotheses: IntelligenceHypothesis[] = input.meta.hypotheses
    .slice(0, 5)
    .map((item) => {
      const capability = input.representation.capabilities.find((capability) =>
        `${capability.id} ${capability.label}`
          .toLowerCase()
          .includes(item.rootCause.toLowerCase().split(/\W+/)[0] ?? ""),
      );
      const evidence = [
        evidenceRef(
          `meta:${item.id}`,
          "Meta-Coach",
          `${item.symptom} → ${item.rootCause}`,
          item.evidence,
        ),
      ];
      if (capability) {
        evidence.push(
          evidenceRef(
            capability.id,
            "Player Representation",
            `${capability.label}: ${capability.score}/100`,
            capability.evidence,
          ),
        );
      }
      return {
        id: `os:${item.id}`,
        symptom: item.symptom,
        hypothesis: item.rootCause,
        confidence: clamp(item.confidence),
        confidenceBand: confidenceFor(
          evidence.reduce((sum, entry) => sum + entry.evidence, 0),
        ),
        evidence,
        counterEvidence: [
          `Alternative explanations remain possible until ${item.falsifier.toLowerCase()}.`,
        ],
        decisiveTest: item.falsifier,
        status: hypothesisStatus(item.confidence, item.evidence),
      } satisfies IntelligenceHypothesis;
    });

  for (const predicted of input.predictions.slice(0, 3)) {
    hypotheses.push({
      id: `os:${predicted.id}`,
      symptom: predicted.pattern,
      hypothesis: predicted.label,
      confidence: predicted.risk,
      confidenceBand: confidenceFor(predicted.evidence),
      evidence: predicted.evidenceSummary
        .slice(0, 3)
        .map((summary, index) =>
          evidenceRef(
            `${predicted.id}:evidence:${index}`,
            "Predictive Weakness Engine",
            summary,
            Math.max(
              1,
              Math.floor(
                predicted.evidence /
                  Math.max(1, predicted.evidenceSummary.length),
              ),
            ),
          ),
        ),
      counterEvidence: [
        "This is a predicted risk pattern, not proof that the next similar position will fail.",
      ],
      decisiveTest: predicted.proactiveTraining,
      status: hypothesisStatus(predicted.risk, predicted.evidence),
    });
  }

  if (input.lab.plateau.detected && input.lab.plateau.capability) {
    hypotheses.push({
      id: "os:training-plateau",
      symptom: `Stable low score in ${input.lab.plateau.capability}`,
      hypothesis:
        "Current training may not be producing enough transferable change for this capability.",
      confidence: 58,
      confidenceBand: "moderate",
      evidence: [
        evidenceRef(
          "lab:plateau",
          "Autonomous Training Lab",
          input.lab.plateau.reason,
          6,
        ),
      ],
      counterEvidence: [
        "A flat trend can also reflect sparse recent evidence rather than a true plateau.",
      ],
      decisiveTest:
        input.lab.plateau.nextExperiment ??
        "Run a diagnostic contrast before increasing training volume.",
      status: "active",
    });
  }

  return hypotheses.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
}

function buildRecommendations(input: {
  representation: PlayerRepresentationSnapshot;
  world: ChessWorldModel | null;
  lab: AutonomousTrainingLab;
  predictions: PredictiveWeakness[];
  meta: MetaCoachModel;
}): IntelligenceRecommendation[] {
  const recommendations: IntelligenceRecommendation[] = [];
  const weakest = input.representation.capabilities.find(
    (item) => item.evidence >= 2,
  );
  const metaTask = input.meta.today[0] ?? null;
  if (weakest) {
    recommendations.push({
      id: "recommendation:capability",
      title: `Train ${weakest.label}`,
      action:
        metaTask?.title ??
        `Use unfamiliar positions that isolate ${weakest.label.toLowerCase()} and measure transfer separately from repeated-drill success.`,
      targetCapability: weakest.label,
      confidence: confidenceFor(weakest.evidence),
      evidence: [
        evidenceRef(
          weakest.id,
          "Player Representation",
          `${weakest.label}: ${weakest.score}/100 with ${weakest.uncertainty}/100 uncertainty.`,
          weakest.evidence,
        ),
      ],
      measurement:
        "Compare trained performance with unfamiliar transfer positions and a delayed retention check.",
      ifItFails:
        "Do not add volume automatically; return to the competing root-cause hypotheses and run a diagnostic contrast.",
      priority: clamp(100 - weakest.score + weakest.evidence * 0.5),
    });
  }

  if (input.lab.suggested) {
    recommendations.push({
      id: "recommendation:experiment",
      title: "Run a controlled training experiment",
      action: input.lab.suggested.hypothesis,
      targetCapability: input.lab.suggested.targetCapabilityLabel,
      confidence: confidenceFor(input.lab.suggested.evidenceAtStart),
      evidence: [
        evidenceRef(
          input.lab.suggested.id,
          "Autonomous Training Lab",
          `Baseline ${input.lab.suggested.baseline}/100; ${input.lab.suggested.dosageMinutes}-minute controlled dose.`,
          input.lab.suggested.evidenceAtStart,
        ),
      ],
      measurement: input.lab.suggested.expectedSignal,
      ifItFails:
        "Reduce or change the intervention rather than escalating the same drill family.",
      priority: 78,
    });
  }

  const predicted = input.predictions[0];
  if (predicted) {
    recommendations.push({
      id: "recommendation:predictive-risk",
      title: `Pre-train ${predicted.label}`,
      action: predicted.proactiveTraining,
      targetCapability: predicted.label,
      confidence: confidenceFor(predicted.evidence),
      evidence: [
        evidenceRef(
          predicted.id,
          "Predictive Weakness Engine",
          `${predicted.risk}/100 predicted risk; ${predicted.evidence} supporting observations.`,
          predicted.evidence,
        ),
      ],
      measurement:
        "Measure whether unfamiliar positions from the same family produce fewer candidate omissions or severe errors.",
      ifItFails:
        "Lower confidence in the predictive pattern and inspect an alternative explanation.",
      priority: predicted.risk,
    });
  }

  const future = input.world?.trajectories[0] ?? null;
  if (future) {
    recommendations.push({
      id: "recommendation:future-map",
      title: "Review the highest-salience future branch",
      action: `${future.san}: ${future.criticalDecision}`,
      targetCapability: "Position forecasting",
      confidence:
        future.confidence === "high"
          ? "high"
          : future.confidence === "moderate"
            ? "moderate"
            : future.confidence === "low"
              ? "low"
              : "insufficient",
      evidence: [
        evidenceRef(
          future.id,
          "Chess World Model",
          `${future.transitions.join("; ")}. Practical risk ${future.practicalRisk}/100.`,
          future.engineBacked ? 6 : 1,
        ),
      ],
      measurement:
        "Compare the predicted structural transition with the resulting position after analysis or play.",
      ifItFails:
        "Treat the branch as a board-only heuristic and require engine-backed candidate evidence before increasing confidence.",
      priority: clamp(future.practicalRisk * 0.8),
    });
  }

  return recommendations.sort((a, b) => b.priority - a.priority).slice(0, 8);
}

function buildTraces(
  recommendations: IntelligenceRecommendation[],
  hypotheses: IntelligenceHypothesis[],
): DecisionTrace[] {
  return recommendations.map((recommendation) => {
    const matchingHypothesis = hypotheses.find((hypothesis) =>
      recommendation.targetCapability
        .toLowerCase()
        .split(/\W+/)
        .some(
          (token) =>
            token.length >= 4 &&
            `${hypothesis.symptom} ${hypothesis.hypothesis}`
              .toLowerCase()
              .includes(token),
        ),
    );
    return {
      id: `trace:${recommendation.id}`,
      recommendationId: recommendation.id,
      evidence: recommendation.evidence.map(
        (item) => `${item.source}: ${item.summary}`,
      ),
      interpretation: matchingHypothesis
        ? `Evidence is consistent with the active hypothesis: ${matchingHypothesis.hypothesis}.`
        : "Evidence supports a bounded training or review action without asserting a single root cause.",
      hypothesis:
        matchingHypothesis?.hypothesis ??
        "Multiple explanations remain viable until additional evidence separates them.",
      recommendation: recommendation.action,
      expectedSignal: recommendation.measurement,
    };
  });
}

export function readIntelligencePredictions(): IntelligencePredictionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(INTELLIGENCE_PREDICTIONS_KEY) ?? "[]",
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is IntelligencePredictionRecord =>
          Boolean(item) &&
          typeof item === "object" &&
          (item as IntelligencePredictionRecord).version === 1,
      )
      .slice(-MAX_PREDICTIONS);
  } catch {
    return [];
  }
}

function writePredictions(
  records: IntelligencePredictionRecord[],
): IntelligencePredictionRecord[] {
  const bounded = records.slice(-MAX_PREDICTIONS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        INTELLIGENCE_PREDICTIONS_KEY,
        JSON.stringify(bounded),
      );
    } catch {
      // Best-effort local persistence only.
    }
  }
  return bounded;
}

export function recordIntelligencePrediction(input: {
  id: string;
  kind: string;
  sourceId: string;
  probability: number;
  now?: number;
}): IntelligencePredictionRecord[] {
  const records = readIntelligencePredictions();
  if (records.some((item) => item.id === input.id)) return records;
  const createdAt = new Date(input.now ?? Date.now()).toISOString();
  return writePredictions([
    ...records,
    {
      version: 1,
      id: input.id,
      kind: input.kind,
      sourceId: input.sourceId,
      predictedProbability: clamp(input.probability),
      observedOutcome: null,
      createdAt,
      resolvedAt: null,
    },
  ]);
}

export function resolveIntelligencePrediction(
  id: string,
  outcome: boolean,
  now = Date.now(),
): IntelligencePredictionRecord[] {
  return writePredictions(
    readIntelligencePredictions().map((item) =>
      item.id === id
        ? {
            ...item,
            observedOutcome: outcome,
            resolvedAt: new Date(now).toISOString(),
          }
        : item,
    ),
  );
}

export function buildPredictionCalibration(input: {
  predictions?: IntelligencePredictionRecord[];
  twinCalibration?: TwinCalibrationEvent[];
}): PredictionCalibration {
  const own = (input.predictions ?? readIntelligencePredictions())
    .filter(
      (
        item,
      ): item is IntelligencePredictionRecord & { observedOutcome: boolean } =>
        item.observedOutcome !== null,
    )
    .map((item) => ({
      probability: item.predictedProbability,
      outcome: item.observedOutcome,
    }));
  const twin = (input.twinCalibration ?? []).map((item) => ({
    probability: clamp(item.predictedRisk),
    outcome: item.outcomeOccurred,
  }));
  const resolved = [...own, ...twin];
  const ranges = [
    { min: 0, max: 24, label: "0–24%" },
    { min: 25, max: 49, label: "25–49%" },
    { min: 50, max: 74, label: "50–74%" },
    { min: 75, max: 100, label: "75–100%" },
  ];
  const bins = ranges.map((range): CalibrationBin => {
    const items = resolved.filter(
      (item) => item.probability >= range.min && item.probability <= range.max,
    );
    if (!items.length) {
      return {
        label: range.label,
        predictions: 0,
        averageForecast: 0,
        observedRate: null,
        absoluteGap: null,
      };
    }
    const averageForecast =
      items.reduce((sum, item) => sum + item.probability, 0) / items.length;
    const observedRate =
      (items.filter((item) => item.outcome).length / items.length) * 100;
    return {
      label: range.label,
      predictions: items.length,
      averageForecast: clamp(averageForecast),
      observedRate: clamp(observedRate),
      absoluteGap: clamp(Math.abs(averageForecast - observedRate)),
    };
  });
  const brierScore = resolved.length
    ? resolved.reduce((sum, item) => {
        const forecast = item.probability / 100;
        const outcome = item.outcome ? 1 : 0;
        return sum + (forecast - outcome) ** 2;
      }, 0) / resolved.length
    : null;
  const calibrationScore =
    brierScore === null ? null : clamp((1 - Math.min(1, brierScore)) * 100);
  return {
    evidence: resolved.length,
    brierScore:
      brierScore === null ? null : Math.round(brierScore * 1000) / 1000,
    calibrationScore,
    bins,
    verdict: confidenceFor(resolved.length),
  };
}

function ageDays(iso: string, now: number): number {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return Number.POSITIVE_INFINITY;
  return Math.max(0, (now - parsed) / 86_400_000);
}

function buildSelfAudit(input: {
  representation: PlayerRepresentationSnapshot;
  twin: IntegratedChessDigitalTwin;
  world: ChessWorldModel | null;
  lab: AutonomousTrainingLab;
  graph: UniversalEvidenceGraph;
  recommendations: IntelligenceRecommendation[];
  calibration: PredictionCalibration;
  meta: MetaCoachModel;
  now: number;
}): SelfAuditFinding[] {
  const findings: SelfAuditFinding[] = [];
  if (ageDays(input.representation.generatedAt, input.now) > 14) {
    findings.push({
      id: "audit:stale-player-model",
      severity: "review",
      area: "Player Representation",
      finding:
        "The latest unified player representation is older than 14 days.",
      action:
        "Review a recent game or training session before relying on long-horizon recommendations.",
    });
  }
  if (input.graph.totalEvidence < 8) {
    findings.push({
      id: "audit:thin-evidence",
      severity: "review",
      area: "Evidence",
      finding: `Only ${input.graph.totalEvidence} evidence units are available in the Universal Evidence Graph.`,
      action:
        "Keep confidence low and collect more reviewed positions before asserting stable weaknesses.",
    });
  }
  if (input.world && input.world.source === "board-only") {
    findings.push({
      id: "audit:world-board-only",
      severity: "info",
      area: "World Model",
      finding:
        "The current Future Map is board-only and contains no supplied Stockfish candidate scores.",
      action:
        "Treat trajectories as structural scenarios, not objective move rankings.",
    });
  }
  const unsupported = input.recommendations.filter(
    (item) =>
      item.evidence.reduce((sum, evidence) => sum + evidence.evidence, 0) < 2,
  );
  if (unsupported.length) {
    findings.push({
      id: "audit:unsupported-recommendations",
      severity: "review",
      area: "Recommendations",
      finding: `${unsupported.length} recommendation${unsupported.length === 1 ? " has" : "s have"} insufficient direct evidence.`,
      action:
        "Keep these actions diagnostic rather than prescriptive until supporting evidence increases.",
    });
  }
  if (input.meta.contradictions.length) {
    findings.push({
      id: "audit:contradictions",
      severity: "review",
      area: "Hypotheses",
      finding: `${input.meta.contradictions.length} existing Meta-Coach contradiction${input.meta.contradictions.length === 1 ? " remains" : "s remain"} unresolved.`,
      action:
        "Preserve competing explanations and use diagnostic evidence instead of overwriting either signal.",
    });
  }
  if (
    input.calibration.evidence >= 8 &&
    (input.calibration.calibrationScore ?? 100) < 55
  ) {
    findings.push({
      id: "audit:poor-calibration",
      severity: "review",
      area: "Prediction calibration",
      finding: `Prediction calibration is ${input.calibration.calibrationScore}/100 across ${input.calibration.evidence} resolved forecasts.`,
      action:
        "Reduce prediction confidence until additional resolved forecasts improve calibration.",
    });
  }
  const staleExperiments = input.lab.active.filter((experiment) => {
    if (!experiment.startedAt) return false;
    return (
      ageDays(experiment.startedAt, input.now) > 21 &&
      experiment.observations.length < 3
    );
  });
  if (staleExperiments.length) {
    findings.push({
      id: "audit:stale-experiments",
      severity: "review",
      area: "Training Lab",
      finding: `${staleExperiments.length} active experiment${staleExperiments.length === 1 ? " lacks" : "s lack"} enough observations after 21 days.`,
      action:
        "Complete, abandon or redesign stale experiments rather than letting them silently influence training policy.",
    });
  }
  if (!findings.length) {
    findings.push({
      id: "audit:clear",
      severity: "info",
      area: "System",
      finding: "No current self-audit condition requires intervention.",
      action:
        "Continue collecting evidence and recalibrate when outcomes become available.",
    });
  }
  return findings.slice(0, 12);
}

export function buildIntelligenceOS(input: {
  representation: PlayerRepresentationSnapshot;
  twin: IntegratedChessDigitalTwin;
  world: ChessWorldModel | null;
  lab: AutonomousTrainingLab;
  predictions: PredictiveWeakness[];
  meta: MetaCoachModel;
  graph: UniversalEvidenceGraph;
  twinCalibration?: TwinCalibrationEvent[];
  now?: number;
}): IntelligenceOSModel {
  const now = input.now ?? Date.now();
  const hypotheses = buildHypotheses({
    meta: input.meta,
    representation: input.representation,
    predictions: input.predictions,
    lab: input.lab,
  });
  const recommendations = buildRecommendations({
    representation: input.representation,
    world: input.world,
    lab: input.lab,
    predictions: input.predictions,
    meta: input.meta,
  });
  const calibration = buildPredictionCalibration({
    twinCalibration: input.twinCalibration,
  });
  const selfAudit = buildSelfAudit({
    representation: input.representation,
    twin: input.twin,
    world: input.world,
    lab: input.lab,
    graph: input.graph,
    recommendations,
    calibration,
    meta: input.meta,
    now,
  });
  const contradictions = input.meta.contradictions
    .slice(0, 8)
    .map((item) => `${item.description} Resolution: ${item.resolution}`);
  const evidence = recommendations.reduce(
    (sum, recommendation) =>
      sum +
      recommendation.evidence.reduce(
        (subtotal, item) => subtotal + item.evidence,
        0,
      ),
    0,
  );
  const confidence = confidenceFor(evidence);
  return {
    version: 1,
    generatedAt: new Date(now).toISOString(),
    hypotheses,
    recommendations,
    traces: buildTraces(recommendations, hypotheses),
    calibration,
    contradictions,
    selfAudit,
    confidence,
    summary: recommendations[0]
      ? `Highest-priority action: ${recommendations[0].title}. System confidence is ${confidence}; ${selfAudit.filter((item) => item.severity === "review" || item.severity === "block").length} self-audit item${selfAudit.filter((item) => item.severity === "review" || item.severity === "block").length === 1 ? " requires" : "s require"} review.`
      : "ChessMettle is collecting enough evidence to produce a traceable intelligence recommendation.",
  };
}
