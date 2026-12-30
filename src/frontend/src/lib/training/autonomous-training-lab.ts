import type { PlayerRepresentationSnapshot } from "@/lib/player/player-representation-model";
import type { MetaCoachModel, MetaCoachTask } from "@/lib/training/meta-coach";
import type { TrainingEvent } from "@/lib/training/progress";

export const TRAINING_EXPERIMENTS_KEY = "chessanvil.training-experiments.v1";
const MAX_EXPERIMENTS = 80;
const MAX_OBSERVATIONS = 40;

export type ExperimentEvidenceStrength =
  | "insufficient"
  | "tentative"
  | "moderate"
  | "strong";
export type ExperimentStatus =
  | "suggested"
  | "active"
  | "completed"
  | "abandoned";
export type ExperimentContext = "training" | "transfer" | "retention";

export interface TrainingObservation {
  id: string;
  occurredAt: string;
  context: ExperimentContext;
  signal: -1 | 0 | 1;
  source: "user-observation" | "training-history";
}

export interface TrainingExperimentResult {
  effect: number;
  trainingRoi: number | null;
  transferScore: number | null;
  retentionScore: number | null;
  evidenceStrength: ExperimentEvidenceStrength;
  verdict: "insufficient" | "working" | "flat" | "regressing";
  explanation: string;
}

export interface TrainingExperiment {
  version: 1;
  id: string;
  hypothesis: string;
  targetCapabilityId: string;
  targetCapabilityLabel: string;
  intervention: string;
  comparison: string;
  baseline: number;
  dosageMinutes: number;
  difficulty: number;
  evidenceAtStart: number;
  startedAt: string | null;
  completedAt: string | null;
  expectedSignal: string;
  status: ExperimentStatus;
  observations: TrainingObservation[];
  result: TrainingExperimentResult;
}

export interface CurriculumAdjustment {
  id: string;
  action:
    | "increase"
    | "reduce"
    | "hold"
    | "transfer-test"
    | "retention-check"
    | "diagnose";
  targetCapabilityId: string;
  reason: string;
  reversible: true;
}

export interface AutonomousTrainingLab {
  version: 1;
  generatedAt: string;
  suggested: TrainingExperiment | null;
  active: TrainingExperiment[];
  completed: TrainingExperiment[];
  curriculumActions: CurriculumAdjustment[];
  plateau: {
    detected: boolean;
    capability: string | null;
    reason: string;
    nextExperiment: string | null;
  };
  summary: string;
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));

function safeRead(): TrainingExperiment[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(TRAINING_EXPERIMENTS_KEY) ?? "[]",
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TrainingExperiment =>
          Boolean(item) &&
          typeof item === "object" &&
          (item as TrainingExperiment).version === 1 &&
          typeof (item as TrainingExperiment).id === "string",
      )
      .slice(-MAX_EXPERIMENTS);
  } catch {
    return [];
  }
}

function save(items: TrainingExperiment[]): TrainingExperiment[] {
  const bounded = items.slice(-MAX_EXPERIMENTS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        TRAINING_EXPERIMENTS_KEY,
        JSON.stringify(bounded),
      );
    } catch {
      // Best-effort device-local persistence only.
    }
  }
  return bounded;
}

export function readTrainingExperiments(): TrainingExperiment[] {
  return safeRead();
}

function evidenceStrength(
  count: number,
  contexts: number,
): ExperimentEvidenceStrength {
  if (count >= 12 && contexts >= 3) return "strong";
  if (count >= 7 && contexts >= 2) return "moderate";
  if (count >= 3) return "tentative";
  return "insufficient";
}

function contextScore(
  observations: TrainingObservation[],
  context: ExperimentContext,
): number | null {
  const relevant = observations.filter((item) => item.context === context);
  if (!relevant.length) return null;
  const mean =
    relevant.reduce((sum, item) => sum + item.signal, 0) / relevant.length;
  return clamp(50 + mean * 50);
}

export function evaluateTrainingExperiment(
  experiment: TrainingExperiment,
): TrainingExperimentResult {
  const observations = experiment.observations;
  const contexts = new Set(observations.map((item) => item.context)).size;
  const strength = evidenceStrength(observations.length, contexts);
  const mean = observations.length
    ? observations.reduce((sum, item) => sum + item.signal, 0) /
      observations.length
    : 0;
  const effect = clamp(mean * 50, -100, 100);
  const training = contextScore(observations, "training");
  const transfer = contextScore(observations, "transfer");
  const retention = contextScore(observations, "retention");
  const trainingRoi =
    training === null
      ? null
      : clamp(
          ((training - 50) * 10) / Math.max(5, experiment.dosageMinutes),
          -100,
          100,
        );
  const verdict: TrainingExperimentResult["verdict"] =
    strength === "insufficient"
      ? "insufficient"
      : transfer !== null && transfer >= 60 && mean > 0.15
        ? "working"
        : mean <= -0.2
          ? "regressing"
          : "flat";
  const explanation =
    strength === "insufficient"
      ? "More observations are required before changing the curriculum from this experiment."
      : verdict === "working"
        ? "The intervention has positive evidence and at least some transfer beyond the trained context."
        : verdict === "regressing"
          ? "Observed results weakened during this experiment; escalation should stop while the cause is diagnosed."
          : "The current sample does not show a transferable improvement large enough to justify increasing dosage.";
  return {
    effect,
    trainingRoi,
    transferScore: transfer,
    retentionScore: retention,
    evidenceStrength: strength,
    verdict,
    explanation,
  };
}

function taskForCapability(
  meta: MetaCoachModel,
  id: string,
  label: string,
): MetaCoachTask | null {
  const tokens = `${id} ${label}`
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length >= 4);
  return (
    meta.today.find((task) =>
      tokens.some((token) =>
        `${task.skillId} ${task.title}`.toLowerCase().includes(token),
      ),
    ) ??
    meta.today[0] ??
    null
  );
}

export function suggestTrainingExperiment(input: {
  meta: MetaCoachModel;
  representation: PlayerRepresentationSnapshot;
  now?: number;
}): TrainingExperiment | null {
  const target =
    input.representation.capabilities.find((item) => item.evidence >= 2) ??
    input.representation.capabilities[0] ??
    null;
  if (!target) return null;
  const task = taskForCapability(input.meta, target.id, target.label);
  const intervention = task?.method ?? "diagnostic";
  const dosageMinutes = Math.max(5, Math.min(45, task?.minutes ?? 12));
  const difficulty = clamp(task?.difficulty ?? 55);
  const timestamp = new Date(input.now ?? Date.now()).toISOString();
  const hypothesis = `If ${intervention.replace(/-/g, " ")} practice is applied to ${target.label.toLowerCase()} at controlled difficulty, transfer performance should improve without requiring a larger training dose.`;
  return {
    version: 1,
    id: `experiment:${target.id}:${timestamp.slice(0, 10)}`,
    hypothesis,
    targetCapabilityId: target.id,
    targetCapabilityLabel: target.label,
    intervention,
    comparison:
      "Compare the intervention with the player's recent baseline using separate training, transfer and delayed-retention observations.",
    baseline: target.score,
    dosageMinutes,
    difficulty,
    evidenceAtStart: target.evidence,
    startedAt: null,
    completedAt: null,
    expectedSignal:
      "Improvement should appear first in trained tasks, then survive unfamiliar transfer positions and a delayed retention check.",
    status: "suggested",
    observations: [],
    result: {
      effect: 0,
      trainingRoi: null,
      transferScore: null,
      retentionScore: null,
      evidenceStrength: "insufficient",
      verdict: "insufficient",
      explanation: "The experiment has not started.",
    },
  };
}

export function startTrainingExperiment(
  experiment: TrainingExperiment,
  now = Date.now(),
): TrainingExperiment[] {
  const existing = readTrainingExperiments();
  const activeForTarget = existing.find(
    (item) =>
      item.targetCapabilityId === experiment.targetCapabilityId &&
      item.status === "active",
  );
  if (activeForTarget) return existing;
  const started: TrainingExperiment = {
    ...experiment,
    status: "active",
    startedAt: new Date(now).toISOString(),
    completedAt: null,
    observations: [],
    result: evaluateTrainingExperiment({ ...experiment, observations: [] }),
  };
  return save([...existing.filter((item) => item.id !== started.id), started]);
}

export function recordTrainingObservation(input: {
  experimentId: string;
  context: ExperimentContext;
  signal: -1 | 0 | 1;
  source?: TrainingObservation["source"];
  now?: number;
}): TrainingExperiment[] {
  const items = readTrainingExperiments();
  const next = items.map((experiment) => {
    if (
      experiment.id !== input.experimentId ||
      experiment.status !== "active"
    ) {
      return experiment;
    }
    const observation: TrainingObservation = {
      id: `observation:${input.experimentId}:${input.now ?? Date.now()}:${experiment.observations.length}`,
      occurredAt: new Date(input.now ?? Date.now()).toISOString(),
      context: input.context,
      signal: input.signal,
      source: input.source ?? "user-observation",
    };
    const observations = [...experiment.observations, observation].slice(
      -MAX_OBSERVATIONS,
    );
    const updated = { ...experiment, observations };
    return { ...updated, result: evaluateTrainingExperiment(updated) };
  });
  return save(next);
}

export function completeTrainingExperiment(
  experimentId: string,
  now = Date.now(),
): TrainingExperiment[] {
  const items = readTrainingExperiments();
  return save(
    items.map((experiment) =>
      experiment.id === experimentId && experiment.status === "active"
        ? {
            ...experiment,
            status: "completed" as const,
            completedAt: new Date(now).toISOString(),
            result: evaluateTrainingExperiment(experiment),
          }
        : experiment,
    ),
  );
}

function historyObservations(
  history: TrainingEvent[],
  target: TrainingExperiment,
): TrainingObservation[] {
  const tokens = target.targetCapabilityLabel
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length >= 4);
  return history
    .filter((event) =>
      tokens.some((token) => event.label.toLowerCase().includes(token)),
    )
    .slice(-8)
    .map((event) => ({
      id: `history:${event.id}`,
      occurredAt: event.occurredAt,
      context: "training" as const,
      signal: event.success ? (1 as const) : (-1 as const),
      source: "training-history" as const,
    }));
}

export function buildAutonomousTrainingLab(input: {
  meta: MetaCoachModel;
  representation: PlayerRepresentationSnapshot;
  history: TrainingEvent[];
  experiments?: TrainingExperiment[];
  now?: number;
}): AutonomousTrainingLab {
  const experiments = input.experiments ?? readTrainingExperiments();
  const active = experiments
    .filter((item) => item.status === "active")
    .map((experiment) => {
      const automatic = historyObservations(input.history, experiment).filter(
        (observation) =>
          !experiment.observations.some((item) => item.id === observation.id),
      );
      if (!automatic.length) return experiment;
      const updated = {
        ...experiment,
        observations: [...experiment.observations, ...automatic].slice(
          -MAX_OBSERVATIONS,
        ),
      };
      return { ...updated, result: evaluateTrainingExperiment(updated) };
    });
  const completed = experiments.filter((item) => item.status === "completed");
  const activeTargets = new Set(active.map((item) => item.targetCapabilityId));
  const suggested = suggestTrainingExperiment(input);
  const suggestion =
    suggested && !activeTargets.has(suggested.targetCapabilityId)
      ? suggested
      : null;

  const constrained = input.representation.capabilities.find(
    (item) => item.evidence >= 5 && item.trend === "stable" && item.score < 60,
  );
  const plateau = constrained
    ? {
        detected: true,
        capability: constrained.label,
        reason: `${constrained.label} remains below 60/100 with ${constrained.evidence} supporting observations and no improving trend. This is a chess-training plateau signal, not a medical or psychological diagnosis.`,
        nextExperiment:
          suggestion?.targetCapabilityId === constrained.id
            ? suggestion.hypothesis
            : `Run a diagnostic contrast on ${constrained.label.toLowerCase()} before increasing volume.`,
      }
    : {
        detected: false,
        capability: null,
        reason:
          "No supported low-score/stable-trend capability currently meets the plateau threshold.",
        nextExperiment: null,
      };

  const curriculumActions: CurriculumAdjustment[] = [];
  for (const experiment of [...completed, ...active]) {
    const result = experiment.result;
    if (
      result.verdict === "working" &&
      result.evidenceStrength !== "insufficient"
    ) {
      curriculumActions.push({
        id: `adjust:${experiment.id}:hold`,
        action: "hold",
        targetCapabilityId: experiment.targetCapabilityId,
        reason:
          "Positive evidence exists, but preserve dosage until transfer and retention remain stable.",
        reversible: true,
      });
      if (result.retentionScore === null) {
        curriculumActions.push({
          id: `adjust:${experiment.id}:retention`,
          action: "retention-check",
          targetCapabilityId: experiment.targetCapabilityId,
          reason: "A delayed retention observation is still missing.",
          reversible: true,
        });
      }
    } else if (result.verdict === "flat") {
      curriculumActions.push({
        id: `adjust:${experiment.id}:transfer`,
        action: "transfer-test",
        targetCapabilityId: experiment.targetCapabilityId,
        reason:
          "Do not add volume yet; use an unfamiliar transfer test to distinguish memorization from skill change.",
        reversible: true,
      });
    } else if (result.verdict === "regressing") {
      curriculumActions.push({
        id: `adjust:${experiment.id}:reduce`,
        action: "reduce",
        targetCapabilityId: experiment.targetCapabilityId,
        reason:
          "Observed outcomes weakened; reduce escalation and diagnose prerequisites.",
        reversible: true,
      });
    }
  }
  if (plateau.detected && constrained) {
    curriculumActions.push({
      id: `adjust:${constrained.id}:diagnose`,
      action: "diagnose",
      targetCapabilityId: constrained.id,
      reason: plateau.reason,
      reversible: true,
    });
  }

  return {
    version: 1,
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    suggested: suggestion,
    active,
    completed: completed.slice(-12),
    curriculumActions: curriculumActions.slice(0, 12),
    plateau,
    summary:
      active.length > 0
        ? `${active.length} controlled training experiment${active.length === 1 ? " is" : "s are"} active. Curriculum changes remain evidence-gated and reversible.`
        : suggestion
          ? `A controlled experiment is available for ${suggestion.targetCapabilityLabel}; no automatic curriculum change occurs before evidence is collected.`
          : "No new experiment is currently required.",
  };
}
