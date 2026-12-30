import type { PositionGenome } from "@/lib/training/player-os";

export type MasterGameRights = "public-domain" | "licensed" | "user-provided";

export interface MasterGamePosition {
  id: string;
  gameId: string;
  title: string;
  fen: string;
  phase: PositionGenome["phase"];
  structure: string;
  tacticalDensity: number;
  transformationProbability: number;
  strategicHorizon: number;
  lesson: string;
  sourceLabel: string;
  sourceUrl?: string;
  rights: MasterGameRights;
}

export interface MasterGameMatch {
  weaknessPositionId: string;
  masterPositionId: string;
  gameId: string;
  title: string;
  similarity: number;
  lesson: string;
  sourceLabel: string;
  sourceUrl?: string;
  rights: MasterGameRights;
  reasons: string[];
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function matchMasterPositions(
  weakness: PositionGenome,
  library: MasterGamePosition[],
  limit = 5,
): MasterGameMatch[] {
  return library
    .filter(
      (item) =>
        item.rights === "public-domain" ||
        item.rights === "licensed" ||
        item.rights === "user-provided",
    )
    .map((item) => {
      const phase = item.phase === weakness.phase ? 22 : 0;
      const structure =
        item.structure.toLowerCase() === weakness.structure.toLowerCase()
          ? 26
          : 0;
      const tactical =
        18 -
        Math.min(
          18,
          Math.abs(item.tacticalDensity - weakness.tacticalDensity) * 0.22,
        );
      const transform =
        18 -
        Math.min(
          18,
          Math.abs(
            item.transformationProbability - weakness.transformationProbability,
          ) * 0.22,
        );
      const horizon =
        16 -
        Math.min(
          16,
          Math.abs(item.strategicHorizon - weakness.strategicHorizon) * 0.2,
        );
      const similarity = clamp(
        phase + structure + tactical + transform + horizon,
      );
      const reasons = [
        item.phase === weakness.phase
          ? `Same ${weakness.phase} phase.`
          : "Different phase; matched on other structural dimensions.",
        item.structure.toLowerCase() === weakness.structure.toLowerCase()
          ? `Same ${weakness.structure} structure.`
          : `Structure differs (${item.structure}).`,
        `Tactical-density gap ${Math.abs(item.tacticalDensity - weakness.tacticalDensity)} points.`,
        `Transformation gap ${Math.abs(item.transformationProbability - weakness.transformationProbability)} points.`,
      ];
      return {
        weaknessPositionId: weakness.id,
        masterPositionId: item.id,
        gameId: item.gameId,
        title: item.title,
        similarity,
        lesson: item.lesson,
        sourceLabel: item.sourceLabel,
        sourceUrl: item.sourceUrl,
        rights: item.rights,
        reasons,
      };
    })
    .filter((item) => item.similarity >= 45)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, Math.max(1, Math.min(12, limit)));
}

export function masterLibraryIsRightsSafe(
  library: MasterGamePosition[],
): boolean {
  return library.every(
    (item) =>
      item.rights === "public-domain" ||
      item.rights === "licensed" ||
      item.rights === "user-provided",
  );
}
