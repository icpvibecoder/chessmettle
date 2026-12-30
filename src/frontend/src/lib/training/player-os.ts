import { type PositionDNA, buildPositionDNA } from "@/lib/chess/position-dna";
import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { MetaCoachOmegaModel } from "@/lib/training/meta-coach-omega";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { RetentionItem } from "@/lib/training/retention-engine";

export type PlayerOSConfidence =
  | "insufficient"
  | "emerging"
  | "moderate"
  | "high"
  | "established";

export interface PlayerOSDimension {
  id: string;
  label: string;
  score: number;
  evidence: number;
  confidence: PlayerOSConfidence;
  trend: "up" | "stable" | "down";
  explanation: string;
}

export interface PlayerOSModel {
  generatedAt: string;
  dimensions: PlayerOSDimension[];
  decisionLatency: {
    criticalSeconds: number | null;
    ordinarySeconds: number | null;
    criticalToOrdinaryRatio: number | null;
    evidence: number;
  };
  confidenceCalibration: number;
  calculationCollapseRisk: number;
  riskTolerance: number;
  clockManagement: number;
  conversionResilience: number;
  defensiveResilience: number;
  memoryStability: number;
  adaptationReadiness: number;
  recurringFailureSignature: string;
  summary: string;
}

export interface PositionGenome {
  id: string;
  fen: string;
  phase: PositionDNA["phase"];
  structure: string;
  tacticalDensity: number;
  candidateEntropy: number;
  strategicHorizon: number;
  transformationProbability: number;
  evaluationFragility: number;
  errorSensitivity: number;
  personalDifficulty: number;
  practicalDifficulty: number;
  evidence: number;
  signature: string;
}

export interface ErrorGenome {
  id: string;
  mistakeId: string;
  cause: string;
  trigger: string;
  context: string;
  recurrenceProbability: number;
  severity: number;
  evidence: number;
  positionGenomeId: string;
  preventionRule: string;
}

export interface MistakePrecursor {
  id: string;
  label: string;
  riskLift: number;
  evidence: number;
  confidence: PlayerOSConfidence;
  condition: string;
  prevention: string;
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

function confidence(evidence: number): PlayerOSConfidence {
  if (evidence >= 24) return "established";
  if (evidence >= 12) return "high";
  if (evidence >= 6) return "moderate";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function clockEvidence(records: ReviewLedgerRecord[]) {
  const measurable = records.filter((record) => record.clock.samples >= 4);
  const critical = measurable
    .map((record) => record.clock.criticalAverageSeconds)
    .filter((value): value is number => value !== null);
  const ordinary = measurable
    .map((record) => record.clock.nonCriticalAverageSeconds)
    .filter((value): value is number => value !== null);
  const criticalSeconds = critical.length ? mean(critical) : null;
  const ordinarySeconds = ordinary.length ? mean(ordinary) : null;
  return {
    criticalSeconds:
      criticalSeconds === null ? null : Math.round(criticalSeconds * 10) / 10,
    ordinarySeconds:
      ordinarySeconds === null ? null : Math.round(ordinarySeconds * 10) / 10,
    criticalToOrdinaryRatio:
      criticalSeconds !== null &&
      ordinarySeconds !== null &&
      ordinarySeconds > 0
        ? Math.round((criticalSeconds / ordinarySeconds) * 100) / 100
        : null,
    evidence: measurable.length,
  };
}

function resultScore(records: ReviewLedgerRecord[]): number {
  const scored = records.filter((record) => record.playerResult !== "unknown");
  if (!scored.length) return 50;
  const points = scored.reduce(
    (sum, record) =>
      sum +
      (record.playerResult === "win"
        ? 1
        : record.playerResult === "draw"
          ? 0.5
          : 0),
    0,
  );
  return clamp((points / scored.length) * 100);
}

function dimension(
  id: string,
  label: string,
  score: number,
  evidence: number,
  explanation: string,
  trend: PlayerOSDimension["trend"] = "stable",
): PlayerOSDimension {
  return {
    id,
    label,
    score: clamp(score),
    evidence,
    confidence: confidence(evidence),
    trend,
    explanation,
  };
}

export function buildPlayerOS(input: {
  player: PlayerIntelligenceModel;
  calculation: CalculationFingerprint;
  retention: RetentionItem[];
  omega: MetaCoachOmegaModel;
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  now?: number;
}): PlayerOSModel {
  const clock = clockEvidence(input.records);
  const skill = (id: string) =>
    input.player.skills.find((item) => item.id === id)?.score ?? 50;
  const retention = input.retention.length
    ? mean(input.retention.map((item) => item.probability))
    : 50;
  const averageLoss = input.records.length
    ? mean(
        input.records.map((record) => record.averageLossCp),
        0,
      )
    : 0;
  const criticalErrors = input.records.reduce(
    (sum, record) =>
      sum + record.qualityCounts.blunder + record.qualityCounts.mistake,
    0,
  );
  const conversionFailures = input.records.reduce(
    (sum, record) => sum + record.conversionFailures,
    0,
  );
  const defensiveMisses = input.records.reduce(
    (sum, record) => sum + record.defensiveMisses,
    0,
  );
  const defensiveResources = input.records.reduce(
    (sum, record) => sum + record.defensiveResourcesFound,
    0,
  );
  const resultStrength = resultScore(input.records);
  const ratio = clock.criticalToOrdinaryRatio;
  const clockManagement =
    ratio === null
      ? skill("time-management")
      : clamp(
          58 + Math.min(30, (ratio - 1) * 35) - Math.max(0, 0.8 - ratio) * 30,
        );
  const searchDiscipline = input.calculation.searchDiscipline ?? 50;
  const searchEfficiency = input.calculation.searchEfficiency ?? 50;
  const opponentResourceDetection =
    input.calculation.opponentResourceDetection ?? 50;
  const calculationCollapseRisk = clamp(
    (100 - searchDiscipline) * 0.32 +
      (100 - searchEfficiency) * 0.23 +
      (100 - opponentResourceDetection) * 0.2 +
      (ratio !== null && ratio < 0.9 ? 18 : 4) +
      Math.min(18, criticalErrors),
  );
  const riskTolerance = clamp(
    45 +
      Math.min(30, averageLoss / 8) +
      Math.min(20, criticalErrors * 1.5) -
      resultStrength * 0.12,
  );
  const conversionResilience = clamp(
    skill("conversion") -
      Math.min(28, conversionFailures * 4) +
      resultStrength * 0.12,
  );
  const defensiveResilience = clamp(
    skill("defense") +
      Math.min(20, defensiveResources * 3) -
      Math.min(30, defensiveMisses * 4),
  );
  const memoryStability = clamp(retention);
  const adaptationReadiness = clamp(
    input.omega.digitalTwin.adaptationReadiness,
  );

  const dimensions = [
    dimension(
      "decision-quality",
      "Decision quality",
      clamp(100 - averageLoss / 4),
      input.records.length,
      `${input.records.length} reviewed games average ${Math.round(averageLoss)}cp loss.`,
      input.player.mastery !== null && input.player.mastery >= 70
        ? "up"
        : "stable",
    ),
    dimension(
      "calculation-under-pressure",
      "Calculation under pressure",
      100 - calculationCollapseRisk,
      input.calculation.evidence + clock.evidence,
      input.calculation.searchDiscipline === null
        ? `Qualified search-discipline evidence is unavailable; critical-clock evidence ${clock.evidence}. The score uses a neutral compatibility prior and must not be read as measured calculation skill.`
        : `Search discipline ${input.calculation.searchDiscipline}/100; critical-clock evidence ${clock.evidence}.`,
    ),
    dimension(
      "confidence-calibration",
      "Confidence calibration",
      input.calculation.confidenceCalibration ?? 50,
      input.calculation.confidenceCalibration === null
        ? 0
        : input.calculation.evidence,
      "Measures whether confidence tracks calculation accuracy rather than certainty alone.",
    ),
    dimension(
      "memory-stability",
      "Memory stability",
      memoryStability,
      input.retention.length,
      `${input.retention.length} retained mistake concepts contribute to the current memory model.`,
    ),
    dimension(
      "competitive-conversion",
      "Competitive conversion",
      conversionResilience,
      input.records.length + conversionFailures,
      `${conversionFailures} advantage-conversion failure${conversionFailures === 1 ? "" : "s"} observed.`,
    ),
    dimension(
      "defensive-resilience",
      "Defensive resilience",
      defensiveResilience,
      defensiveMisses + defensiveResources + input.records.length,
      `${defensiveResources} defensive resources found against ${defensiveMisses} major misses.`,
    ),
    dimension(
      "clock-management",
      "Clock management",
      clockManagement,
      clock.evidence,
      ratio === null
        ? "More PGNs with %clk telemetry are needed for a stable pressure profile."
        : `Critical positions receive ${ratio}× the time of ordinary positions.`,
    ),
    dimension(
      "adaptation-readiness",
      "Adaptation readiness",
      adaptationReadiness,
      input.omega.digitalTwin.skills.reduce(
        (sum, item) => sum + item.evidence,
        0,
      ),
      "Digital-twin robustness and response sensitivity are combined into an adaptation-readiness signal.",
    ),
  ]
    .filter((item) => item.evidence > 0)
    .sort((a, b) => a.score - b.score);

  const recurringFailureSignature =
    input.player.fingerprint.primaryPattern ??
    input.calculation.primaryFailure ??
    input.mistakes[0]?.patternLabel ??
    "insufficient evidence";

  return {
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    dimensions,
    decisionLatency: clock,
    confidenceCalibration: input.calculation.confidenceCalibration ?? 50,
    calculationCollapseRisk,
    riskTolerance,
    clockManagement,
    conversionResilience,
    defensiveResilience,
    memoryStability,
    adaptationReadiness,
    recurringFailureSignature,
    summary: dimensions[0]
      ? `${dimensions[0].label} is currently the most constrained PlayerOS dimension (${dimensions[0].score}/100, ${dimensions[0].confidence} confidence).`
      : "PlayerOS is collecting enough longitudinal evidence to identify a stable constraint.",
  };
}

export function buildPositionGenome(item: StoredMistake): PositionGenome {
  const dna = buildPositionDNA(item.fen);
  const attempts = Math.max(1, item.attempts);
  const failureRate = Math.max(0, attempts - item.successes) / attempts;
  const candidateEntropy = clamp(
    22 + dna.weakSquares * 5 + dna.openFiles.length * 7 + dna.outposts * 4,
  );
  const strategicHorizon = clamp(
    dna.phase === "opening" ? 52 : dna.phase === "middlegame" ? 74 : 66,
  );
  const transformationProbability = clamp(
    20 +
      dna.openFiles.length * 9 +
      dna.passedPawns * 8 +
      dna.forcingDensity * 0.35,
  );
  const evaluationFragility = clamp(
    item.lossCp / 4 + dna.forcingDensity * 0.35,
  );
  const errorSensitivity = clamp(item.lossCp / 3 + item.occurrences * 5);
  const personalDifficulty = clamp(
    failureRate * 65 + item.occurrences * 5 + Math.min(25, item.lossCp / 20),
  );
  const practicalDifficulty = clamp(
    dna.forcingDensity * 0.28 +
      candidateEntropy * 0.24 +
      evaluationFragility * 0.22 +
      personalDifficulty * 0.26,
  );
  return {
    id: `position-genome:${item.id}`,
    fen: item.fen,
    phase: dna.phase,
    structure: dna.structure,
    tacticalDensity: dna.forcingDensity,
    candidateEntropy,
    strategicHorizon,
    transformationProbability,
    evaluationFragility,
    errorSensitivity,
    personalDifficulty,
    practicalDifficulty,
    evidence: Math.max(1, item.occurrences + item.attempts),
    signature: `${dna.signature}|pd${Math.round(personalDifficulty / 10)}|es${Math.round(errorSensitivity / 10)}`,
  };
}

function causeFor(item: StoredMistake): string {
  if (item.pattern === "calculation") return "calculation-tree breakdown";
  if (
    item.pattern === "missed-mate" ||
    item.pattern === "fork-threat" ||
    item.pattern === "missed-capture"
  )
    return "candidate omission";
  if (
    item.pattern === "loose-piece" ||
    item.pattern === "trapped-piece" ||
    item.pattern === "pinned-piece"
  )
    return "piece-safety scan failure";
  if (item.pattern === "opening-decision" || item.pattern === "premature-queen")
    return "opening decision-memory mismatch";
  if (item.pattern === "endgame-technique")
    return "endgame procedure/transfer failure";
  return "evaluation shortcut";
}

export function buildErrorGenome(
  item: StoredMistake,
  position = buildPositionGenome(item),
): ErrorGenome {
  const attempts = Math.max(1, item.attempts);
  const failureRate = Math.max(0, attempts - item.successes) / attempts;
  const recurrenceProbability = clamp(
    30 +
      item.occurrences * 8 +
      failureRate * 45 +
      (item.streak === 0 ? 10 : -item.streak * 3),
  );
  const cause = causeFor(item);
  const trigger =
    position.tacticalDensity >= 65
      ? "forcing-sequence density"
      : position.candidateEntropy >= 65
        ? "high candidate entropy"
        : position.transformationProbability >= 60
          ? "position transformation"
          : "quiet decision point";
  const context = `${position.phase} · ${position.structure} · ${item.quality}`;
  return {
    id: `error-genome:${item.id}`,
    mistakeId: item.id,
    cause,
    trigger,
    context,
    recurrenceProbability,
    severity: clamp(item.lossCp / 3 + item.occurrences * 6),
    evidence: Math.max(1, item.occurrences + item.attempts),
    positionGenomeId: position.id,
    preventionRule:
      cause === "candidate omission"
        ? "Force a three-candidate scan before committing in tactically dense positions."
        : cause === "calculation-tree breakdown"
          ? "Name the opponent's strongest reply before extending the principal line."
          : cause.includes("piece-safety")
            ? "Run a loose/pinned/trapped-piece scan before evaluating plans."
            : "Pause at the trigger and state the decision criterion before moving.",
  };
}

export function buildMistakePrecursors(input: {
  playerOS: PlayerOSModel;
  records: ReviewLedgerRecord[];
  errors: ErrorGenome[];
}): MistakePrecursor[] {
  const precursors: MistakePrecursor[] = [];
  const clock = input.playerOS.decisionLatency;
  if (
    clock.criticalToOrdinaryRatio !== null &&
    clock.criticalToOrdinaryRatio < 0.9
  ) {
    precursors.push({
      id: "precursor:critical-rush",
      label: "Critical-position rushing",
      riskLift: clamp(
        (0.9 - clock.criticalToOrdinaryRatio) * 110 +
          input.playerOS.calculationCollapseRisk * 0.35,
      ),
      evidence: clock.evidence,
      confidence: confidence(clock.evidence),
      condition: `Critical positions receive only ${clock.criticalToOrdinaryRatio}× ordinary thinking time.`,
      prevention:
        "Trigger a forced candidate/opponent-resource scan whenever the position becomes tactically unstable.",
    });
  }
  const deviationGames = input.records.filter(
    (record) => record.repertoireStatus === "player-deviation",
  ).length;
  if (deviationGames > 0) {
    const early = input.records.filter(
      (record) =>
        record.repertoireStatus === "player-deviation" &&
        (record.firstCriticalPly ?? 99) <= 24,
    ).length;
    precursors.push({
      id: "precursor:opening-deviation",
      label: "Opening deviation → early critical error",
      riskLift: clamp(25 + (early / Math.max(1, deviationGames)) * 55),
      evidence: deviationGames,
      confidence: confidence(deviationGames),
      condition: `${early}/${deviationGames} player-deviation games produced a critical moment by ply 24.`,
      prevention:
        "After leaving saved repertoire, switch from recall mode to first-principles development and threat checks.",
    });
  }
  const recurrent = input.errors
    .filter((error) => error.recurrenceProbability >= 65)
    .slice(0, 3);
  for (const error of recurrent) {
    precursors.push({
      id: `precursor:${error.id}`,
      label: `${error.trigger} before ${error.cause}`,
      riskLift: error.recurrenceProbability,
      evidence: error.evidence,
      confidence: confidence(error.evidence),
      condition: `${error.context}; recurrence probability ${error.recurrenceProbability}/100.`,
      prevention: error.preventionRule,
    });
  }
  return precursors.sort((a, b) => b.riskLift - a.riskLift).slice(0, 6);
}
