import type {
  Phase45EngineMode,
  Phase45SearchResult,
} from "@/lib/phase45/types";

export interface Phase45ControllerSignal {
  unfamiliarity: number;
  calibratedRisk: number;
  scoreVolatilityCp: number;
  providerDisagreement: boolean;
  shallowDeepReversal: boolean;
  historyComplete: boolean;
}

export interface Phase45ComputeDecision {
  requestedMode: Phase45EngineMode;
  escalate: boolean;
  targetMode: Phase45EngineMode;
  reasons: string[];
  abstainFromHumanClaim: boolean;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function chooseLearnedComputeAllocation(
  signal: Phase45ControllerSignal,
  requestedMode: Phase45EngineMode = "quick",
): Phase45ComputeDecision {
  const unfamiliarity = clamp01(signal.unfamiliarity);
  const risk = clamp01(signal.calibratedRisk);
  const highVolatility = Math.abs(signal.scoreVolatilityCp) >= 90;
  const critical =
    signal.providerDisagreement || signal.shallowDeepReversal || risk >= 0.72;
  const moderate = unfamiliarity >= 0.62 || risk >= 0.5 || highVolatility;
  const targetMode: Phase45EngineMode = critical
    ? "maximum"
    : moderate
      ? "deep"
      : requestedMode;
  const reasons = [
    ...(signal.providerDisagreement
      ? [
          "Independent providers disagree; verify candidates more deeply rather than voting or averaging scores.",
        ]
      : []),
    ...(signal.shallowDeepReversal ? ["Shallow/deep reversal detected."] : []),
    ...(highVolatility
      ? ["Objective score is unstable across search passes."]
      : []),
    ...(unfamiliarity >= 0.62
      ? ["Position family is unfamiliar/poorly covered by current evidence."]
      : []),
    ...(risk >= 0.5 ? ["Outcome-calibrated error risk is elevated."] : []),
    ...(!signal.historyComplete
      ? [
          "Repetition history is incomplete; avoid exact history-dependent claims.",
        ]
      : []),
  ];
  return {
    requestedMode,
    escalate: targetMode !== requestedMode,
    targetMode,
    reasons,
    abstainFromHumanClaim:
      unfamiliarity >= 0.8 || !Number.isFinite(signal.calibratedRisk),
  };
}

export interface ChallengerDecision {
  promote: boolean;
  readiness: "pass" | "review";
  reasons: string[];
}

export function evaluateChallengerPromotion(input: {
  measuredBenefit: boolean;
  equalBudget: boolean;
  holdoutClean: boolean;
  regressionPass: boolean;
  ablationPositive: boolean;
  sampleAdequate: boolean;
}): ChallengerDecision {
  const failed = Object.entries(input)
    .filter(([, value]) => !value)
    .map(([key]) => key);
  return failed.length
    ? {
        promote: false,
        readiness: "review",
        reasons: failed.map((key) => `Promotion gate not proven: ${key}.`),
      }
    : {
        promote: true,
        readiness: "pass",
        reasons: ["All measured challenger promotion gates passed."],
      };
}

export function shouldDeepVerify(result: Phase45SearchResult): boolean {
  if (result.terminal) return false;
  return (
    !result.available ||
    result.readiness !== "pass" ||
    result.provenance.budget.modeActual === "quick"
  );
}
