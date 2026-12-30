import type {
  CurriculumScenario,
  MetaCoachModel,
} from "@/lib/training/meta-coach";
import type { PlayerOSModel } from "@/lib/training/player-os";

export interface TrainingAllocation {
  skillId: string;
  label: string;
  hours: number;
  expectedGain: number | null;
  retentionRisk: number;
  interferenceRisk: number;
}

export interface CounterfactualTrainingPlan {
  id: string;
  title: string;
  horizonDays: number;
  totalHours: number;
  allocation: TrainingAllocation[];
  expectedOverallGain: number | null;
  transferPotential: number | null;
  retentionRisk: number;
  imbalanceRisk: number;
  caveat: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

function fromScenario(
  scenario: CurriculumScenario,
  totalHours: number,
  horizonDays: number,
): CounterfactualTrainingPlan {
  const totalMinutes =
    scenario.items.reduce((sum, item) => sum + item.minutes, 0) || 1;
  const allocation = scenario.items.map((item) => ({
    skillId: item.skillId,
    label: item.title,
    hours: Math.round(((totalHours * item.minutes) / totalMinutes) * 10) / 10,
    expectedGain: item.expectedGain,
    retentionRisk:
      scenario.retentionGain === null
        ? 100
        : clamp(100 - scenario.retentionGain),
    interferenceRisk: clamp(scenario.opportunityCost),
  }));
  return {
    id: `counterfactual:${scenario.id}:${horizonDays}`,
    title: scenario.title,
    horizonDays,
    totalHours,
    allocation,
    expectedOverallGain: scenario.expectedGain,
    transferPotential: scenario.transferGain,
    retentionRisk:
      scenario.retentionGain === null
        ? 100
        : clamp(100 - scenario.retentionGain),
    imbalanceRisk: clamp((scenario.opportunityCost + scenario.fatigueRisk) / 2),
    caveat:
      "Evidence-based simulation, not a guarantee. Results depend on adherence, unseen-position transfer and future game evidence.",
  };
}

export function simulateTrainingAllocations(input: {
  meta: MetaCoachModel;
  playerOS: PlayerOSModel;
  totalHours: number;
  horizonDays?: number;
}): CounterfactualTrainingPlan[] {
  const totalHours = Math.max(1, Math.min(500, input.totalHours));
  const horizonDays = Math.max(7, Math.min(180, input.horizonDays ?? 30));
  const plans = input.meta.scenarios
    .slice(0, 5)
    .map((scenario) => fromScenario(scenario, totalHours, horizonDays));
  const openingSignal =
    input.meta.skillSignals.find((signal) => signal.id === "opening") ??
    input.meta.skillSignals.find((signal) =>
      signal.label.toLowerCase().includes("opening"),
    );
  const calculationSignal =
    input.meta.skillSignals.find((signal) => signal.id === "calculation") ??
    input.meta.skillSignals.find((signal) =>
      signal.label.toLowerCase().includes("calculation"),
    );
  const endgameSignal =
    input.meta.skillSignals.find((signal) => signal.id === "endgame") ??
    input.meta.skillSignals.find((signal) =>
      signal.label.toLowerCase().includes("endgame"),
    );
  const oneTrack = (
    id: string,
    label: string,
    signal = openingSignal,
  ): CounterfactualTrainingPlan => ({
    id: `counterfactual:single:${id}:${horizonDays}`,
    title: `${label}-only ${horizonDays}-day block`,
    horizonDays,
    totalHours,
    allocation: [
      {
        skillId: id,
        label,
        hours: totalHours,
        expectedGain: clamp(signal?.expectedCascade ?? 50),
        retentionRisk: clamp(100 - (signal?.retention ?? 50)),
        interferenceRisk: 72,
      },
    ],
    expectedOverallGain: clamp((signal?.expectedCascade ?? 50) * 0.62),
    transferPotential: clamp((signal?.generalization ?? 45) * 0.72),
    retentionRisk: clamp(
      mean(
        input.meta.regressionWarnings.map((item) => item.severity),
        45,
      ) + 18,
    ),
    imbalanceRisk: 82,
    caveat: `Concentrating all ${totalHours} hours in one domain may improve that domain while allowing unrelated skills to decay. This is a simulation, not a guarantee.`,
  });
  plans.push(oneTrack("opening", "Openings", openingSignal));
  plans.push(oneTrack("calculation", "Calculation", calculationSignal));
  plans.push(oneTrack("endgame", "Endgames", endgameSignal));
  return plans.sort(
    (a, b) =>
      (b.expectedOverallGain ?? -1) +
      (b.transferPotential ?? -1) -
      b.imbalanceRisk * 0.45 -
      b.retentionRisk * 0.25 -
      ((a.expectedOverallGain ?? -1) +
        (a.transferPotential ?? -1) -
        a.imbalanceRisk * 0.45 -
        a.retentionRisk * 0.25),
  );
}
