import type { Phase45Readiness } from "@/lib/phase45/types";

export interface SpsaParameterDefinition {
  name: string;
  initial: number;
  min: number;
  max: number;
  step: number;
  sourceCompatible: boolean;
}

export interface SpsaExperimentState {
  engineRevision: string;
  networkRevision: string;
  seed: number;
  isolatedFromNnueChanges: boolean;
  publicFishtestSubmission: false;
  paidComputeProvisioned: false;
  parameters: SpsaParameterDefinition[];
  gamesRun: number;
  maxGames: number;
}

export interface SearchTuningValidationEvidence {
  independentOpeningPairs: boolean;
  shortControlComplete: boolean;
  targetControlComplete: boolean;
  longControlComplete: boolean;
  sprtDecision: "accept-h1" | "accept-h0" | "inconclusive" | "not-run";
  regressionsPassed: boolean;
  equalBudget: boolean;
  rollbackReady: boolean;
}

export function validateSpsaExperiment(state: SpsaExperimentState): {
  readiness: Phase45Readiness;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (!state.engineRevision || !state.networkRevision)
    reasons.push(
      "Pinned engine and official champion network revisions are required.",
    );
  if (!state.isolatedFromNnueChanges)
    reasons.push("Search tuning must be isolated from NNUE changes.");
  if (state.gamesRun > state.maxGames)
    reasons.push("Configured game cap was exceeded.");
  if (
    !state.parameters.length ||
    state.parameters.some((parameter) => !parameter.sourceCompatible)
  )
    reasons.push(
      "All tuned parameters and bounds must be reviewed as source-compatible before execution.",
    );
  return { readiness: reasons.length ? "review" : "pass", reasons };
}

export function evaluateSearchTuningPromotion(
  evidence: SearchTuningValidationEvidence,
): { readiness: Phase45Readiness; promote: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!evidence.independentOpeningPairs)
    reasons.push("Independent balanced opening pairs are missing.");
  if (
    !evidence.shortControlComplete ||
    !evidence.targetControlComplete ||
    !evidence.longControlComplete
  )
    reasons.push(
      "Short, target and long validation controls are all required.",
    );
  if (evidence.sprtDecision !== "accept-h1")
    reasons.push(
      evidence.sprtDecision === "inconclusive"
        ? "Prespecified statistical test is inconclusive."
        : "Prespecified statistical test has not accepted the challenger hypothesis.",
    );
  if (!evidence.regressionsPassed)
    reasons.push("Regression/non-regression gates are incomplete.");
  if (!evidence.equalBudget)
    reasons.push(
      "Equal-resource evidence is required; extra-compute gains must be reported separately.",
    );
  if (!evidence.rollbackReady)
    reasons.push("Champion rollback artifact must remain available.");
  return {
    readiness: reasons.length ? "review" : "pass",
    promote: reasons.length === 0,
    reasons,
  };
}
