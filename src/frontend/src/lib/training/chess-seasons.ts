import type { SkillGeneralizationReport } from "@/lib/intelligence/generalization";
import type { MetaCoachModel } from "@/lib/training/meta-coach";
import type { PlayerOSModel } from "@/lib/training/player-os";

export type SeasonDuration = 30 | 90 | 180;
export type SeasonStatus = "planned" | "active" | "complete";

export interface ChessSeason {
  id: string;
  title: string;
  durationDays: SeasonDuration;
  status: SeasonStatus;
  startedAt: string;
  endsAt: string;
  goal: string;
  baseline: Record<string, number>;
  workloadMinutesPerWeek: number;
  benchmarkSkillIds: string[];
  repertoireMaintenance: string[];
  tournamentTarget: string | null;
  notes: string;
}

export interface ChessSeasonReport {
  seasonId: string;
  generatedAt: string;
  baselineAverage: number;
  currentAverage: number;
  change: number;
  generalizedSkills: number;
  fragileSkills: number;
  workloadRecommendation: string;
  finalVerdict: "insufficient" | "on-track" | "mixed" | "goal-evidence-met";
  summary: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

export function createChessSeason(input: {
  title: string;
  durationDays: SeasonDuration;
  goal: string;
  playerOS: PlayerOSModel;
  meta: MetaCoachModel;
  workloadMinutesPerWeek?: number;
  tournamentTarget?: string | null;
  now?: number;
}): ChessSeason {
  const start = input.now ?? Date.now();
  const baseline = Object.fromEntries(
    input.playerOS.dimensions.map((dimension) => [
      dimension.id,
      dimension.score,
    ]),
  );
  const benchmarkSkillIds = input.meta.skillSignals
    .slice(0, 4)
    .map((signal) => signal.id);
  const maintenance = input.meta.maintenance
    .slice(0, 5)
    .map((item) => `${item.label}: every ${item.cadenceDays} days`);
  return {
    id: `season:${start.toString(36)}`,
    title:
      input.title.trim().slice(0, 100) ||
      `${input.durationDays}-day ChessMettle season`,
    durationDays: input.durationDays,
    status: "active",
    startedAt: new Date(start).toISOString(),
    endsAt: new Date(start + input.durationDays * 86_400_000).toISOString(),
    goal: input.goal.trim().slice(0, 500),
    baseline,
    workloadMinutesPerWeek: Math.max(
      30,
      Math.min(1260, Math.round(input.workloadMinutesPerWeek ?? 210)),
    ),
    benchmarkSkillIds,
    repertoireMaintenance: maintenance,
    tournamentTarget: input.tournamentTarget?.trim().slice(0, 160) || null,
    notes:
      "Baseline is frozen at season creation. Final reports compare current evidence against this snapshot and transfer benchmarks.",
  };
}

export function buildSeasonReport(input: {
  season: ChessSeason;
  playerOS: PlayerOSModel;
  generalization: SkillGeneralizationReport[];
  now?: number;
}): ChessSeasonReport {
  const baselineValues = Object.values(input.season.baseline);
  const currentValues = input.playerOS.dimensions
    .filter((item) => item.id in input.season.baseline)
    .map((item) => item.score);
  const baselineAverage = clamp(mean(baselineValues));
  const currentAverage = clamp(mean(currentValues));
  const change = currentAverage - baselineAverage;
  const generalizedSkills = input.generalization.filter(
    (item) => item.verdict === "generalized" || item.verdict === "robust",
  ).length;
  const fragileSkills = input.generalization.filter(
    (item) => item.verdict === "memorized" || item.verdict === "partial",
  ).length;
  const elapsed = Math.max(
    0,
    (input.now ?? Date.now()) - Date.parse(input.season.startedAt),
  );
  const elapsedRatio = Math.min(
    1,
    elapsed / (input.season.durationDays * 86_400_000),
  );
  const finalVerdict: ChessSeasonReport["finalVerdict"] =
    elapsedRatio < 0.2
      ? "insufficient"
      : change >= 8 && generalizedSkills >= 2
        ? "goal-evidence-met"
        : change >= 3 && fragileSkills <= generalizedSkills + 1
          ? "on-track"
          : "mixed";
  const workloadRecommendation =
    fragileSkills > generalizedSkills
      ? "Shift minutes from repeated trained sets into far/novel transfer and independent benchmarks."
      : input.playerOS.calculationCollapseRisk >= 70
        ? "Keep total volume stable and move more work into short high-quality sessions rather than increasing minutes."
        : "Maintain the current workload unless retention or fatigue evidence worsens.";
  return {
    seasonId: input.season.id,
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    baselineAverage,
    currentAverage,
    change,
    generalizedSkills,
    fragileSkills,
    workloadRecommendation,
    finalVerdict,
    summary: `${input.season.title}: PlayerOS average ${baselineAverage} → ${currentAverage} (${change >= 0 ? "+" : ""}${change}); ${generalizedSkills} skill${generalizedSkills === 1 ? "" : "s"} show generalized transfer.`,
  };
}

export const CHESS_SEASONS_KEY = "chessanvil.chess-seasons.v1";
export const MAX_CHESS_SEASONS = 12;

export function readChessSeasons(): ChessSeason[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(CHESS_SEASONS_KEY) ?? "[]",
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is ChessSeason =>
        Boolean(
          item &&
            typeof item === "object" &&
            "id" in item &&
            "durationDays" in item,
        ),
      )
      .slice(0, MAX_CHESS_SEASONS);
  } catch {
    return [];
  }
}

export function saveChessSeason(season: ChessSeason): ChessSeason[] {
  const current = readChessSeasons().filter((item) => item.id !== season.id);
  const next = [season, ...current].slice(0, MAX_CHESS_SEASONS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CHESS_SEASONS_KEY, JSON.stringify(next));
    } catch {
      // Local-first best effort: failure to persist never blocks training.
    }
  }
  return next;
}
