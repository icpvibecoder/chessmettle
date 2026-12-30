import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import type { TrainingProgress } from "@/lib/training/progress";

export interface RepertoireBranchIntelligence {
  id: string;
  opening: string;
  line: string;
  recall: number | null;
  understanding: number | null;
  handling: number | null;
  frequency: number;
  risk: number | null;
  studyEfficiency: number | null;
  evidence: number;
  reason: string;
}

export function buildRepertoireIntelligence(input: {
  entries: RepertoireEntry[];
  records: ReviewLedgerRecord[];
  progress: TrainingProgress;
}): RepertoireBranchIntelligence[] {
  const totalGames = input.records.length;
  return input.entries
    .map((entry) => {
      const related = input.records.filter(
        (record) => record.openingSlug === entry.openingSlug,
      );
      const deviations = related.filter(
        (record) => record.repertoireStatus === "player-deviation",
      ).length;
      const attempts = input.progress.openingAttempts[entry.openingSlug] ?? 0;
      const successes = input.progress.openingSuccesses[entry.openingSlug] ?? 0;
      const evidence = attempts + related.length;
      const recall = attempts
        ? Math.round((successes / attempts) * 100)
        : deviations > 0
          ? Math.max(0, 100 - deviations * 20)
          : null;
      const understanding = related.length
        ? Math.round(
            related.reduce(
              (s, r) => s + (r.phaseScores.opening ?? r.reviewScore),
              0,
            ) / related.length,
          )
        : null;
      const handlingSamples = related
        .map((r) => r.phaseScores.middlegame)
        .filter((v): v is number => v !== null);
      const handling = handlingSamples.length
        ? Math.round(
            handlingSamples.reduce((a, b) => a + b, 0) / handlingSamples.length,
          )
        : null;
      const frequency = totalGames
        ? Math.round((related.length / totalGames) * 100)
        : 0;
      const lossImpact = related.length
        ? related.reduce((s, r) => s + r.averageLossCp, 0) / related.length
        : null;
      const risk = evidence
        ? Math.min(
            100,
            Math.round(
              frequency * 0.35 +
                (recall === null ? 0 : (100 - recall) * 0.25) +
                (handling === null ? 0 : (100 - handling) * 0.2) +
                (lossImpact === null ? 0 : Math.min(100, lossImpact / 3) * 0.2),
            ),
          )
        : null;
      const studyShare = input.entries.length ? 100 / input.entries.length : 0;
      const studyEfficiency = evidence
        ? Math.max(
            0,
            Math.round(100 - Math.abs(studyShare - Math.max(2, frequency)) * 3),
          )
        : null;
      const reason =
        evidence === 0
          ? "No personal evidence yet. Practice or review this branch before ChessMettle assigns recall, handling or risk."
          : frequency < 4 && attempts > Math.max(4, related.length * 3)
            ? "Low-frequency line consuming disproportionate study effort."
            : (risk ?? 0) >= 65
              ? "Frequent or costly branch with recall/handling weakness."
              : "Current study load is proportionate to observed risk.";
      return {
        id: entry.id,
        opening: entry.openingName,
        line: entry.lineName,
        recall,
        understanding,
        handling,
        frequency,
        risk,
        studyEfficiency,
        evidence,
        reason,
      };
    })
    .sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1));
}
