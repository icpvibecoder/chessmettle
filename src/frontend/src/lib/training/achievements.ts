import type { TrainingProgress } from "@/lib/training/progress";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export function achievementsFor(
  progress: TrainingProgress,
  savedGames: number,
  repertoireSize: number,
): Achievement[] {
  return [
    {
      id: "first-game",
      title: "First heat",
      description: "Finish and save a game.",
      unlocked: savedGames >= 1,
    },
    {
      id: "ten-games",
      title: "Ten on the anvil",
      description: "Save ten finished games.",
      unlocked: savedGames >= 10,
    },
    {
      id: "first-puzzle",
      title: "Pattern struck",
      description: "Solve your first training puzzle.",
      unlocked: progress.puzzleSolved >= 1,
    },
    {
      id: "twenty-puzzles",
      title: "Tactical temper",
      description: "Solve twenty puzzles.",
      unlocked: progress.puzzleSolved >= 20,
    },
    {
      id: "repertoire",
      title: "Prepared line",
      description: "Save three openings to your repertoire.",
      unlocked: repertoireSize >= 3,
    },
    {
      id: "analysis",
      title: "Cold review",
      description: "Mark a critical analysis mistake for follow-up.",
      unlocked: progress.analysisMistakes >= 1,
    },
  ];
}

export function forgeLevel(
  progress: TrainingProgress,
  savedGames: number,
): { level: number; label: string; points: number } {
  const points =
    savedGames * 8 +
    progress.puzzleSolved * 3 +
    Object.values(progress.openingSuccesses).reduce((a, b) => a + b, 0) * 4 +
    Object.values(progress.endgameSuccesses).reduce((a, b) => a + b, 0) * 5;
  const level = Math.max(1, Math.floor(points / 100) + 1);
  const label =
    level >= 10
      ? "Master Smith"
      : level >= 6
        ? "Senior Smith"
        : level >= 3
          ? "Journeyman"
          : "Apprentice";
  return { level, label, points };
}
