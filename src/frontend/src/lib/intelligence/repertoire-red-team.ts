import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import type { RepertoireBranchIntelligence } from "@/lib/repertoire/repertoire-intelligence";

export interface RepertoirePressurePoint {
  id: string;
  opening: string;
  line: string;
  severity: number;
  evidence: number;
  reasons: string[];
  target: string;
  action: string;
}

export interface RepertoireRedTeamReport {
  generatedAt: string;
  pressurePoints: RepertoirePressurePoint[];
  weakBranches: number;
  poorRecall: number;
  dangerousDeviations: number;
  uncomfortableStructures: number;
  transpositionRisks: number;
  summary: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function buildRepertoireRedTeam(input: {
  entries: RepertoireEntry[];
  intelligence: RepertoireBranchIntelligence[];
  records: ReviewLedgerRecord[];
  now?: number;
}): RepertoireRedTeamReport {
  const pressurePoints: RepertoirePressurePoint[] = [];
  for (const branch of input.intelligence) {
    if (
      branch.risk === null ||
      branch.recall === null ||
      branch.handling === null ||
      branch.evidence <= 0
    )
      continue;
    const relatedEntries = input.entries.filter(
      (entry) =>
        entry.openingName === branch.opening && entry.lineName === branch.line,
    );
    const openingSlugs = new Set(
      relatedEntries.map((entry) => entry.openingSlug),
    );
    const relatedGames = input.records.filter(
      (record) => record.openingSlug && openingSlugs.has(record.openingSlug),
    );
    const playerDeviations = relatedGames.filter(
      (record) => record.repertoireStatus === "player-deviation",
    ).length;
    const opponentDeviations = relatedGames.filter(
      (record) => record.repertoireStatus === "opponent-deviation",
    ).length;
    const earlyCritical = relatedGames.filter(
      (record) => (record.firstCriticalPly ?? 999) <= 20,
    ).length;
    const lowMiddlegame = relatedGames.filter(
      (record) => (record.phaseScores.middlegame ?? 100) < 55,
    ).length;
    const reasons: string[] = [];
    if (branch.risk >= 60) reasons.push(`Branch risk ${branch.risk}/100.`);
    if (branch.recall < 65) reasons.push(`Recall ${branch.recall}/100.`);
    if (playerDeviations)
      reasons.push(
        `${playerDeviations} player deviation${playerDeviations === 1 ? "" : "s"}.`,
      );
    if (opponentDeviations)
      reasons.push(
        `${opponentDeviations} opponent deviation${opponentDeviations === 1 ? "" : "s"} exposed unscripted play.`,
      );
    if (earlyCritical)
      reasons.push(
        `${earlyCritical} game${earlyCritical === 1 ? "" : "s"} reached a critical moment by ply 20.`,
      );
    if (lowMiddlegame)
      reasons.push(
        `${lowMiddlegame} game${lowMiddlegame === 1 ? "" : "s"} produced weak middlegame handling after this opening.`,
      );
    const transpositionRisk =
      relatedEntries.length > 1 &&
      relatedEntries.some((entry) => entry.moves.length >= 6)
        ? 10
        : 0;
    const severity = clamp(
      branch.risk * 0.44 +
        (100 - branch.recall) * 0.2 +
        (100 - branch.handling) * 0.16 +
        playerDeviations * 5 +
        earlyCritical * 4 +
        transpositionRisk,
    );
    if (severity < 35 && reasons.length < 2) continue;
    pressurePoints.push({
      id: `red-team:${branch.id}`,
      opening: branch.opening,
      line: branch.line,
      severity,
      evidence: relatedGames.length + Math.max(1, relatedEntries.length),
      reasons,
      target:
        branch.recall < branch.handling
          ? "recall and move-order resilience"
          : branch.handling < 60
            ? "post-opening structure handling"
            : "deviation resilience",
      action:
        playerDeviations > 0
          ? "Practice the first unfamiliar move after the saved branch and require a principles-based explanation before revealing engine analysis."
          : branch.recall < 65
            ? "Run spaced recall on anchor positions, then verify with a transposition/novel-deviation test."
            : "Generate adversarial deviations that preserve the opening family but change the move order and resulting structure.",
    });
  }
  pressurePoints.sort((a, b) => b.severity - a.severity);
  const weakBranches = pressurePoints.filter(
    (item) => item.severity >= 60,
  ).length;
  const poorRecall = input.intelligence.filter(
    (item) => item.recall !== null && item.evidence > 0 && item.recall < 65,
  ).length;
  const dangerousDeviations = input.records.filter(
    (record) =>
      record.repertoireStatus === "player-deviation" &&
      (record.firstCriticalPly ?? 999) <= 24,
  ).length;
  const uncomfortableStructures = input.intelligence.filter(
    (item) => item.handling !== null && item.evidence > 0 && item.handling < 60,
  ).length;
  const transpositionRisks = pressurePoints.filter((item) =>
    item.reasons.some((reason) =>
      reason.toLowerCase().includes("opponent deviation"),
    ),
  ).length;
  return {
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    pressurePoints: pressurePoints.slice(0, 12),
    weakBranches,
    poorRecall,
    dangerousDeviations,
    uncomfortableStructures,
    transpositionRisks,
    summary: `Red Team found ${pressurePoints.length} repertoire pressure point${pressurePoints.length === 1 ? "" : "s"}; ${weakBranches} currently meet the high-severity threshold.`,
  };
}
