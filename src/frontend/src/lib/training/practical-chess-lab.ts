import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";

export type GameArchetype =
  | "smooth-conversion"
  | "opening-collapse"
  | "tactical-shootout"
  | "positional-grind"
  | "failed-conversion"
  | "defensive-hold"
  | "defensive-collapse"
  | "time-pressure-collapse"
  | "endgame-grind"
  | "balanced";

export interface ArchetypeRecord {
  id: string;
  archetype: GameArchetype;
  label: string;
  reviewedAt: string;
  reviewScore: number;
}

export interface TimeManagementProfile {
  samples: number;
  criticalSeconds: number | null;
  ordinarySeconds: number | null;
  allocationRatio: number | null;
  signal:
    | "no-data"
    | "underthinking-critical"
    | "balanced"
    | "overthinking-critical";
  explanation: string;
}

export interface TournamentSessionReport {
  games: number;
  averageReviewScore: number;
  strongestPhase: string;
  weakestPhase: string;
  repeatedIssue: string;
  recommendation: string;
}

export interface PracticalChessLab {
  archetypes: ArchetypeRecord[];
  archetypeCounts: { label: string; count: number }[];
  time: TimeManagementProfile;
  report: TournamentSessionReport | null;
}

function mean(values: number[]): number | null {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
}

function classify(record: ReviewLedgerRecord): GameArchetype {
  if (record.conversionFailures >= 2) return "failed-conversion";
  if (
    record.clock.samples >= 4 &&
    record.clock.criticalAverageSeconds !== null &&
    record.clock.nonCriticalAverageSeconds !== null &&
    record.clock.criticalAverageSeconds <
      record.clock.nonCriticalAverageSeconds * 0.7 &&
    record.reviewScore < 65
  )
    return "time-pressure-collapse";
  if (record.phaseScores.opening !== null && record.phaseScores.opening < 45)
    return "opening-collapse";
  if (record.defensiveMisses >= 2) return "defensive-collapse";
  if (record.defensiveResourcesFound >= 2 && record.reviewScore >= 65)
    return "defensive-hold";
  if (
    (record.qualityCounts.blunder ?? 0) + (record.qualityCounts.mistake ?? 0) >=
    5
  )
    return "tactical-shootout";
  if (
    record.phaseScores.endgame !== null &&
    record.phaseScores.endgame >= 75 &&
    record.plies >= 60
  )
    return "endgame-grind";
  if (
    record.playerResult === "win" &&
    record.reviewScore >= 82 &&
    record.conversionFailures === 0
  )
    return "smooth-conversion";
  if (
    record.phaseScores.middlegame !== null &&
    record.phaseScores.middlegame >= 75 &&
    record.plies >= 50
  )
    return "positional-grind";
  return "balanced";
}

const LABELS: Record<GameArchetype, string> = {
  "smooth-conversion": "Smooth conversion",
  "opening-collapse": "Opening collapse",
  "tactical-shootout": "Tactical shootout",
  "positional-grind": "Positional grind",
  "failed-conversion": "Failed conversion",
  "defensive-hold": "Defensive hold",
  "defensive-collapse": "Defensive collapse",
  "time-pressure-collapse": "Time-pressure collapse",
  "endgame-grind": "Endgame grind",
  balanced: "Balanced game",
};

function buildTime(records: ReviewLedgerRecord[]): TimeManagementProfile {
  const eligible = records.filter((record) => record.clock.samples >= 4);
  const critical = mean(
    eligible
      .map((record) => record.clock.criticalAverageSeconds)
      .filter((value): value is number => value !== null),
  );
  const ordinary = mean(
    eligible
      .map((record) => record.clock.nonCriticalAverageSeconds)
      .filter((value): value is number => value !== null),
  );
  if (critical === null || ordinary === null || ordinary <= 0) {
    return {
      samples: eligible.length,
      criticalSeconds: critical,
      ordinarySeconds: ordinary,
      allocationRatio: null,
      signal: "no-data",
      explanation:
        "Import PGNs with clock tags to measure decision-time allocation.",
    };
  }
  const ratio = critical / ordinary;
  const signal: TimeManagementProfile["signal"] =
    ratio < 0.8
      ? "underthinking-critical"
      : ratio > 2.4
        ? "overthinking-critical"
        : "balanced";
  const explanation =
    signal === "underthinking-critical"
      ? "Critical positions receive less time than ordinary moves."
      : signal === "overthinking-critical"
        ? "Critical positions consume disproportionate time and may create later time pressure."
        : "Time allocation rises appropriately when position criticality increases.";
  return {
    samples: eligible.length,
    criticalSeconds: Math.round(critical),
    ordinarySeconds: Math.round(ordinary),
    allocationRatio: Math.round(ratio * 100) / 100,
    signal,
    explanation,
  };
}

/** Phase 27: practical-chess diagnostics from local review/clock evidence. */
export function buildPracticalChessLab(
  records: ReviewLedgerRecord[],
): PracticalChessLab {
  const archetypes = records.slice(0, 40).map((record) => {
    const archetype = classify(record);
    return {
      id: record.id,
      archetype,
      label: LABELS[archetype],
      reviewedAt: record.reviewedAt,
      reviewScore: record.reviewScore,
    };
  });
  const counts = new Map<string, number>();
  for (const item of archetypes)
    counts.set(item.label, (counts.get(item.label) ?? 0) + 1);
  const archetypeCounts = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  const time = buildTime(records);
  const session = records.slice(0, 8);
  let report: TournamentSessionReport | null = null;
  if (session.length >= 2) {
    const phaseMeans = (["opening", "middlegame", "endgame"] as const).map(
      (phase) => ({
        phase,
        score:
          mean(
            session
              .map((record) => record.phaseScores[phase])
              .filter((value): value is number => value !== null),
          ) ?? 50,
      }),
    );
    const sorted = [...phaseMeans].sort((a, b) => b.score - a.score);
    const repeatedIssue =
      archetypeCounts[0]?.label ?? "No repeated archetype yet";
    report = {
      games: session.length,
      averageReviewScore: Math.round(
        mean(session.map((record) => record.reviewScore)) ?? 0,
      ),
      strongestPhase: sorted[0]?.phase ?? "unknown",
      weakestPhase: sorted.at(-1)?.phase ?? "unknown",
      repeatedIssue,
      recommendation:
        repeatedIssue === "Failed conversion"
          ? "Prioritize conversion drills and defender sparring."
          : repeatedIssue === "Time-pressure collapse"
            ? "Run timed decision drills with a fixed critical-position budget."
            : repeatedIssue === "Defensive collapse"
              ? "Prioritize only-move defense and swindle-resistance drills."
              : `Use the next curriculum block on ${sorted.at(-1)?.phase ?? "balanced"} positions.`,
    };
  }
  return { archetypes, archetypeCounts, time, report };
}
