import type { Phase45Readiness } from "@/lib/phase45/types";

export interface PromotionEvidence {
  benchmarkId: string;
  measuredBenefit: boolean;
  equalBudget: boolean;
  holdoutClean: boolean;
  regressionsPassed: boolean;
  ablationPositive: boolean;
  sampleAdequate: boolean;
  independentValidation: boolean;
  intendedRuntimeSmoke: boolean;
  rollbackReady: boolean;
  reportHash: string;
}

export interface PromotionRecord {
  id: string;
  previousChampion: string;
  challenger: string;
  promotedAt: number;
  evidence: PromotionEvidence;
}

export interface ModelRegistryState {
  champion: string;
  challenger: string | null;
  history: PromotionRecord[];
  readiness: Phase45Readiness;
}

export function createModelRegistryState(champion: string): ModelRegistryState {
  return { champion, challenger: null, history: [], readiness: "pass" };
}

export function stageChallenger(
  state: ModelRegistryState,
  challenger: string,
): ModelRegistryState {
  if (!challenger || challenger === state.champion) return state;
  return { ...state, challenger, readiness: "review" };
}

export function promoteChallenger(
  state: ModelRegistryState,
  evidence: PromotionEvidence,
  now = Date.now(),
): ModelRegistryState {
  if (!state.challenger) return { ...state, readiness: "review" };
  const gates = [
    evidence.measuredBenefit,
    evidence.equalBudget,
    evidence.holdoutClean,
    evidence.regressionsPassed,
    evidence.ablationPositive,
    evidence.sampleAdequate,
    evidence.independentValidation,
    evidence.intendedRuntimeSmoke,
    evidence.rollbackReady,
    Boolean(evidence.reportHash),
  ];
  if (!gates.every(Boolean)) return { ...state, readiness: "review" };
  const record: PromotionRecord = {
    id: `promotion-${now}-${state.challenger}`,
    previousChampion: state.champion,
    challenger: state.challenger,
    promotedAt: now,
    evidence,
  };
  return {
    champion: state.challenger,
    challenger: null,
    history: [...state.history.slice(-19), record],
    readiness: "pass",
  };
}

export function rollbackChampion(
  state: ModelRegistryState,
): ModelRegistryState {
  const last = state.history.at(-1);
  if (!last) return state;
  return {
    champion: last.previousChampion,
    challenger: null,
    history: state.history.slice(0, -1),
    readiness: "review",
  };
}
