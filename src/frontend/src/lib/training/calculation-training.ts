import type { CandidateLine } from "@/lib/chess/multipv";

export interface CalculationGrade {
  solution: string[];
  attempted: string[];
  correctPrefix: number;
  total: number;
  score: number;
  firstErrorAt: number | null;
  solved: boolean;
  message: string;
}

export function calculationSolution(
  lines: CandidateLine[],
  maxPlies = 6,
): string[] {
  const first = [...lines]
    .filter((line) => line.source === "stockfish" && line.evaluation?.pv.length)
    .sort((a, b) => a.rank - b.rank)[0];
  return (
    first?.evaluation?.pv.slice(0, Math.max(1, Math.min(10, maxPlies))) ?? []
  );
}

export function gradeCalculationLine(
  solution: string[],
  attempted: string[],
): CalculationGrade {
  const total = solution.length;
  let correctPrefix = 0;
  for (
    let index = 0;
    index < Math.min(solution.length, attempted.length);
    index += 1
  ) {
    if (solution[index] !== attempted[index]) break;
    correctPrefix += 1;
  }
  const solved = total > 0 && correctPrefix === total;
  const firstErrorAt =
    solved || correctPrefix === attempted.length ? null : correctPrefix + 1;
  const score = total ? Math.round((correctPrefix / total) * 100) : 0;
  return {
    solution,
    attempted,
    correctPrefix,
    total,
    score,
    firstErrorAt,
    solved,
    message: solved
      ? `Full line solved: ${total} plies visualized correctly.`
      : correctPrefix
        ? `You held the line for ${correctPrefix} plies before the first deviation.`
        : "The first move diverged from the Stockfish principal variation.",
  };
}
