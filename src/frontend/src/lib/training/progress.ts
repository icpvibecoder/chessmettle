export interface TrainingProgress {
  puzzleAttempts: number;
  puzzleSolved: number;
  puzzleThemeMisses: Record<string, number>;
  openingAttempts: Record<string, number>;
  openingSuccesses: Record<string, number>;
  endgameAttempts: Record<string, number>;
  endgameSuccesses: Record<string, number>;
  analysisMistakes: number;
}

export type TrainingEventKind = "puzzle" | "opening" | "endgame" | "analysis";

export interface TrainingEvent {
  id: string;
  kind: TrainingEventKind;
  label: string;
  success: boolean;
  occurredAt: string;
  /** C4 qualification metadata. Legacy activity events omit these and remain practice-only. */
  evidenceKind?:
    | "practice"
    | "blind-transfer"
    | "delayed-transfer"
    | "intervention-outcome";
  sourceEventId?: string;
  taskId?: string;
  assisted?: boolean;
  interventionId?: string | null;
  assignment?: "intervention" | "comparison";
  outcomeStage?: "immediate" | "transfer" | "delayed";
  outcomeScore?: number | null;
}

export const MAX_TRAINING_EVENTS = 100;

export const EMPTY_TRAINING_PROGRESS: TrainingProgress = {
  puzzleAttempts: 0,
  puzzleSolved: 0,
  puzzleThemeMisses: {},
  openingAttempts: {},
  openingSuccesses: {},
  endgameAttempts: {},
  endgameSuccesses: {},
  analysisMistakes: 0,
};

export interface TrainingRecommendation {
  id: string;
  title: string;
  detail: string;
  href: string;
}

export function recommendationsFor(
  progress: TrainingProgress,
): TrainingRecommendation[] {
  const recommendations: TrainingRecommendation[] = [];
  const weakestTheme = Object.entries(progress.puzzleThemeMisses).sort(
    (a, b) => b[1] - a[1],
  )[0];
  if (weakestTheme && weakestTheme[1] > 0) {
    recommendations.push({
      id: `theme-${weakestTheme[0]}`,
      title: `Practice ${weakestTheme[0]}`,
      detail: `${weakestTheme[1]} recent miss${weakestTheme[1] === 1 ? "" : "es"} make this your clearest tactical target.`,
      href: "/puzzles",
    });
  }

  const weakOpening = Object.keys(progress.openingAttempts)
    .map((slug) => ({
      slug,
      attempts: progress.openingAttempts[slug] ?? 0,
      successes: progress.openingSuccesses[slug] ?? 0,
    }))
    .filter((item) => item.attempts > 0)
    .sort((a, b) => a.successes / a.attempts - b.successes / b.attempts)[0];
  if (weakOpening && weakOpening.successes < weakOpening.attempts) {
    recommendations.push({
      id: `opening-${weakOpening.slug}`,
      title: "Review a weak opening line",
      detail: `Your current success rate is ${Math.round((weakOpening.successes / weakOpening.attempts) * 100)}%. Run the line again before adding another variation.`,
      href: `/openings/${weakOpening.slug}`,
    });
  }

  const weakEndgame = Object.keys(progress.endgameAttempts)
    .map((slug) => ({
      slug,
      attempts: progress.endgameAttempts[slug] ?? 0,
      successes: progress.endgameSuccesses[slug] ?? 0,
    }))
    .filter((item) => item.attempts > 0 && item.successes < item.attempts)
    .sort((a, b) => b.attempts - b.successes - (a.attempts - a.successes))[0];
  if (weakEndgame) {
    recommendations.push({
      id: `endgame-${weakEndgame.slug}`,
      title: "Retry a difficult ending",
      detail:
        "Repeat the position until the first move and underlying idea are automatic.",
      href: `/endgames/${weakEndgame.slug}`,
    });
  }

  if (progress.analysisMistakes > 0) {
    recommendations.push({
      id: "analysis-review",
      title: "Revisit critical positions",
      detail: `${progress.analysisMistakes} analysis mistake${progress.analysisMistakes === 1 ? "" : "s"} were marked for follow-up.`,
      href: "/training/mistakes",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "daily",
      title: "Keep the forge hot",
      detail:
        "Solve the daily position, then review one opening line to keep recall sharp.",
      href: "/puzzles/daily",
    });
  }
  return recommendations.slice(0, 4);
}
