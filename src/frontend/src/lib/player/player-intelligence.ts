import type { ReviewPattern, ReviewPhase } from "@/lib/chess/game-review";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { TrainingEvent, TrainingProgress } from "@/lib/training/progress";

export type SkillId =
  | "tactical-vision"
  | "calculation"
  | "piece-safety"
  | "king-safety"
  | "opening-recall"
  | "middlegame"
  | "endgame"
  | "conversion"
  | "defense"
  | "time-management";

export interface SkillNode {
  id: SkillId;
  label: string;
  score: number | null;
  evidence: number;
  confidence: "low" | "medium" | "high";
  trend: "up" | "stable" | "down";
  detail: string;
}

export interface ErrorFingerprint {
  primaryPattern: string | null;
  dangerPhase: ReviewPhase | null;
  typicalFirstCriticalPly: number | null;
  conversionRisk: number;
  defensiveRisk: number;
  timeSignal: string | null;
  summary: string;
}

export interface PlayerIntelligenceModel {
  generatedAt: string;
  mastery: number | null;
  reviewedGames: number;
  trainingEvents: number;
  skills: SkillNode[];
  strongest: SkillNode | null;
  priorities: SkillNode[];
  fingerprint: ErrorFingerprint;
}

const SKILL_LABELS: Record<SkillId, string> = {
  "tactical-vision": "Tactical vision",
  calculation: "Calculation",
  "piece-safety": "Piece safety",
  "king-safety": "King safety",
  "opening-recall": "Opening recall",
  middlegame: "Middlegame",
  endgame: "Endgame",
  conversion: "Conversion",
  defense: "Defence",
  "time-management": "Time management",
};

const PATTERN_SKILLS: Partial<Record<ReviewPattern, SkillId[]>> = {
  "missed-mate": ["tactical-vision", "calculation"],
  "mate-threat": ["king-safety", "calculation"],
  "back-rank-danger": ["king-safety"],
  "fork-threat": ["tactical-vision", "piece-safety"],
  "pinned-piece": ["tactical-vision", "piece-safety"],
  "trapped-piece": ["piece-safety"],
  "loose-piece": ["piece-safety"],
  "overloaded-defender": ["tactical-vision", "calculation"],
  "missed-capture": ["tactical-vision"],
  "premature-queen": ["opening-recall"],
  "opening-decision": ["opening-recall"],
  "endgame-technique": ["endgame", "calculation"],
  calculation: ["calculation"],
};

function clampScore(value: number): number {
  return Math.max(1, Math.min(100, Math.round(value)));
}

function confidence(evidence: number): SkillNode["confidence"] {
  if (evidence >= 15) return "high";
  if (evidence >= 6) return "medium";
  return "low";
}

function mean(values: number[]): number | null {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
}

function reviewTrend(records: ReviewLedgerRecord[]): SkillNode["trend"] {
  if (records.length < 4) return "stable";
  const recent = mean(
    records
      .slice(0, Math.min(5, records.length))
      .map((item) => item.reviewScore),
  );
  const previous = mean(records.slice(5, 10).map((item) => item.reviewScore));
  if (recent === null || previous === null) return "stable";
  if (recent >= previous + 4) return "up";
  if (recent <= previous - 4) return "down";
  return "stable";
}

function phaseTrend(
  records: ReviewLedgerRecord[],
  phase: ReviewPhase,
): SkillNode["trend"] {
  const values = records
    .map((item) => item.phaseScores[phase])
    .filter((value): value is number => value !== null);
  if (values.length < 4) return "stable";
  const split = Math.min(4, Math.floor(values.length / 2));
  const recent = mean(values.slice(0, split));
  const prior = mean(values.slice(split, split * 2));
  if (recent === null || prior === null) return "stable";
  if (recent >= prior + 4) return "up";
  if (recent <= prior - 4) return "down";
  return "stable";
}

function mistakePressure(
  mistakes: StoredMistake[],
  skill: SkillId,
): { penalty: number; evidence: number } {
  let penalty = 0;
  let evidence = 0;
  for (const item of mistakes) {
    const mapped = PATTERN_SKILLS[item.pattern] ?? [];
    if (!mapped.includes(skill)) continue;
    const severity =
      item.quality === "blunder" ? 5 : item.quality === "mistake" ? 3 : 1.5;
    penalty += severity * Math.min(3, item.occurrences);
    evidence += Math.max(1, item.occurrences);
  }
  return { penalty: Math.min(34, penalty), evidence };
}

function trainingBoost(
  progress: TrainingProgress,
  skill: SkillId,
): { boost: number; evidence: number } {
  if (skill === "tactical-vision") {
    const attempts = progress.puzzleAttempts;
    const rate = attempts ? progress.puzzleSolved / attempts : 0.6;
    return { boost: attempts ? (rate - 0.5) * 25 : 0, evidence: attempts };
  }
  if (skill === "opening-recall") {
    const attempts = Object.values(progress.openingAttempts).reduce(
      (sum, value) => sum + value,
      0,
    );
    const successes = Object.values(progress.openingSuccesses).reduce(
      (sum, value) => sum + value,
      0,
    );
    return {
      boost: attempts ? (successes / attempts - 0.5) * 25 : 0,
      evidence: attempts,
    };
  }
  if (skill === "endgame") {
    const attempts = Object.values(progress.endgameAttempts).reduce(
      (sum, value) => sum + value,
      0,
    );
    const successes = Object.values(progress.endgameSuccesses).reduce(
      (sum, value) => sum + value,
      0,
    );
    return {
      boost: attempts ? (successes / attempts - 0.5) * 25 : 0,
      evidence: attempts,
    };
  }
  return { boost: 0, evidence: 0 };
}

function phaseScore(
  records: ReviewLedgerRecord[],
  phase: ReviewPhase,
): { score: number | null; evidence: number } {
  const values = records
    .map((item) => item.phaseScores[phase])
    .filter((value): value is number => value !== null);
  return { score: mean(values), evidence: values.length };
}

function buildSkill(
  id: SkillId,
  records: ReviewLedgerRecord[],
  mistakes: StoredMistake[],
  progress: TrainingProgress,
): SkillNode {
  const pressure = mistakePressure(mistakes, id);
  const training = trainingBoost(progress, id);
  let base = 70 - pressure.penalty + training.boost;
  let evidence = pressure.evidence + training.evidence;
  let trend = reviewTrend(records);
  let detail = "Built from your private review and training evidence.";

  if (id === "middlegame" || id === "endgame") {
    const phase = id === "middlegame" ? "middlegame" : "endgame";
    const phaseData = phaseScore(records, phase);
    if (phaseData.score !== null) base = base * 0.35 + phaseData.score * 0.65;
    evidence += phaseData.evidence;
    trend = phaseTrend(records, phase);
    detail = `${phaseData.evidence} reviewed ${phase} sample${phaseData.evidence === 1 ? "" : "s"}.`;
  } else if (id === "opening-recall") {
    const phaseData = phaseScore(records, "opening");
    if (phaseData.score !== null) base = base * 0.5 + phaseData.score * 0.5;
    const deviations = records.filter(
      (item) => item.repertoireStatus === "player-deviation",
    ).length;
    base -= Math.min(18, deviations * 2);
    evidence += phaseData.evidence + deviations;
    trend = phaseTrend(records, "opening");
    detail = `${deviations} saved-repertoire deviation${deviations === 1 ? "" : "s"} across reviewed games.`;
  } else if (id === "conversion") {
    const failures = records.reduce(
      (sum, item) => sum + item.conversionFailures,
      0,
    );
    const games = Math.max(1, records.length);
    base = 82 - Math.min(45, (failures / games) * 22);
    evidence += failures + records.length;
    detail = `${failures} advantage-conversion failure${failures === 1 ? "" : "s"} detected from engine swings.`;
  } else if (id === "defense") {
    const misses = records.reduce((sum, item) => sum + item.defensiveMisses, 0);
    const resources = records.reduce(
      (sum, item) => sum + item.defensiveResourcesFound,
      0,
    );
    base = 68 + Math.min(18, resources * 2) - Math.min(35, misses * 3);
    evidence += misses + resources + records.length;
    detail = `${resources} defensive resource${resources === 1 ? "" : "s"} found; ${misses} major defensive miss${misses === 1 ? "" : "es"}.`;
  } else if (id === "time-management") {
    const clockRecords = records.filter((item) => item.clock.samples >= 4);
    evidence += clockRecords.length;
    if (!clockRecords.length) {
      base = 60;
      detail = "Add PGNs with %clk data to measure time allocation.";
    } else {
      const critical = mean(
        clockRecords
          .map((item) => item.clock.criticalAverageSeconds)
          .filter((v): v is number => v !== null),
      );
      const ordinary = mean(
        clockRecords
          .map((item) => item.clock.nonCriticalAverageSeconds)
          .filter((v): v is number => v !== null),
      );
      if (critical !== null && ordinary !== null) {
        const ratio = ordinary > 0 ? critical / ordinary : 1;
        base = 58 + Math.min(30, Math.max(-20, (ratio - 1) * 35));
        detail = `Critical positions average ${critical.toFixed(1)}s versus ${ordinary.toFixed(1)}s elsewhere.`;
      }
    }
  }

  return {
    id,
    label: SKILL_LABELS[id],
    score: evidence > 0 ? clampScore(base) : null,
    evidence,
    confidence: confidence(evidence),
    trend,
    detail:
      evidence > 0
        ? detail
        : "Insufficient personal evidence. Complete reviews or training before ChessMettle assigns a score.",
  };
}

function fingerprint(
  records: ReviewLedgerRecord[],
  mistakes: StoredMistake[],
): ErrorFingerprint {
  const patternCounts = new Map<string, { label: string; count: number }>();
  for (const item of mistakes) {
    const current = patternCounts.get(item.pattern) ?? {
      label: item.patternLabel,
      count: 0,
    };
    current.count += Math.max(1, item.occurrences);
    patternCounts.set(item.pattern, current);
  }
  const primary =
    [...patternCounts.values()].sort((a, b) => b.count - a.count)[0] ?? null;

  const phaseCounts: Record<ReviewPhase, number> = {
    opening: 0,
    middlegame: 0,
    endgame: 0,
  };
  const firstCritical = records
    .map((item) => item.firstCriticalPly)
    .filter((value): value is number => value !== null);
  for (const record of records) {
    for (const moment of record.criticalMoments) phaseCounts[moment.phase] += 1;
  }
  const dangerPhase = (
    Object.entries(phaseCounts) as [ReviewPhase, number][]
  ).sort((a, b) => b[1] - a[1])[0];
  const conversionFailures = records.reduce(
    (sum, item) => sum + item.conversionFailures,
    0,
  );
  const defensiveMisses = records.reduce(
    (sum, item) => sum + item.defensiveMisses,
    0,
  );
  const games = Math.max(1, records.length);
  const clockRecords = records.filter((item) => item.clock.samples >= 4);
  const criticalTime = mean(
    clockRecords
      .map((item) => item.clock.criticalAverageSeconds)
      .filter((v): v is number => v !== null),
  );
  const ordinaryTime = mean(
    clockRecords
      .map((item) => item.clock.nonCriticalAverageSeconds)
      .filter((v): v is number => v !== null),
  );
  const timeSignal =
    criticalTime !== null && ordinaryTime !== null
      ? criticalTime < ordinaryTime * 0.8
        ? "You currently spend less time on critical positions than on ordinary ones."
        : criticalTime > ordinaryTime * 1.8
          ? "Critical positions consume much more time than ordinary positions."
          : "Your critical-position time allocation is broadly proportionate."
      : null;
  const typicalFirstCriticalPly = firstCritical.length
    ? Math.round(
        firstCritical.reduce((a, b) => a + b, 0) / firstCritical.length,
      )
    : null;
  const danger = dangerPhase && dangerPhase[1] > 0 ? dangerPhase[0] : null;
  const summaryParts = [
    primary
      ? `Most repeated error: ${primary.label.toLowerCase()}.`
      : "No recurring error pattern is established yet.",
    danger
      ? `Critical mistakes cluster most often in the ${danger}.`
      : "More reviewed games are needed to locate a danger phase.",
    typicalFirstCriticalPly
      ? `The first serious error appears around ply ${typicalFirstCriticalPly} on average.`
      : "No stable first-error timing yet.",
  ];
  return {
    primaryPattern: primary?.label ?? null,
    dangerPhase: danger,
    typicalFirstCriticalPly,
    conversionRisk: Math.min(
      100,
      Math.round((conversionFailures / games) * 35),
    ),
    defensiveRisk: Math.min(100, Math.round((defensiveMisses / games) * 35)),
    timeSignal,
    summary: summaryParts.join(" "),
  };
}

export function buildPlayerIntelligence(input: {
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  progress: TrainingProgress;
  history?: TrainingEvent[];
  now?: string;
}): PlayerIntelligenceModel {
  const ids: SkillId[] = [
    "tactical-vision",
    "calculation",
    "piece-safety",
    "king-safety",
    "opening-recall",
    "middlegame",
    "endgame",
    "conversion",
    "defense",
    "time-management",
  ];
  const skills = ids.map((id) =>
    buildSkill(id, input.records, input.mistakes, input.progress),
  );
  const ranked = skills
    .filter(
      (item): item is SkillNode & { score: number } => item.score !== null,
    )
    .sort((a, b) => b.score - a.score);
  const weighted = ranked.filter((item) => item.evidence > 0);
  const mastery = weighted.length
    ? clampScore(
        weighted.reduce((sum, item) => sum + item.score, 0) / weighted.length,
      )
    : null;
  return {
    generatedAt: input.now ?? new Date().toISOString(),
    mastery,
    reviewedGames: input.records.length,
    trainingEvents: input.history?.length ?? 0,
    skills,
    strongest: ranked.find((item) => item.evidence > 0) ?? null,
    priorities: [...skills]
      .filter(
        (item): item is SkillNode & { score: number } =>
          item.evidence > 0 && item.score !== null,
      )
      .sort((a, b) => a.score - b.score || b.evidence - a.evidence)
      .slice(0, 3),
    fingerprint: fingerprint(input.records, input.mistakes),
  };
}
