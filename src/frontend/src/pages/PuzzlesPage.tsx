import { PageLayout } from "@/components/layout/PageLayout";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { PUZZLES, type PuzzleDifficulty, puzzleForDay } from "@/data/puzzles";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useSeo } from "@/hooks/use-seo";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarCheck, Flame, Shuffle, Target } from "lucide-react";
import { useMemo, useState } from "react";

interface DailyState {
  lastCompleted: string | null;
  currentStreak: number;
  bestStreak: number;
  solved: number;
  attempts: number;
}

const EMPTY_DAILY: DailyState = {
  lastCompleted: null,
  currentStreak: 0,
  bestStreak: 0,
  solved: 0,
  attempts: 0,
};

function dateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function previousDateKey(date = new Date()) {
  const previous = new Date(date);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return dateKey(previous);
}

export function PuzzlesPage() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const routePart = pathname.split("/").filter(Boolean)[1] ?? "all";
  const isDaily = routePart === "daily";
  const difficulty = (
    ["beginner", "intermediate", "advanced"] as const
  ).includes(routePart as PuzzleDifficulty)
    ? (routePart as PuzzleDifficulty)
    : null;
  const pool = useMemo(() => {
    if (isDaily) return [puzzleForDay()];
    return difficulty
      ? PUZZLES.filter((puzzle) => puzzle.difficulty === difficulty)
      : PUZZLES;
  }, [difficulty, isDaily]);
  const [index, setIndex] = useState(0);
  const puzzle = pool[index % Math.max(pool.length, 1)] ?? PUZZLES[0];
  const { recordPuzzle, progress } = useTrainingProgress();
  const [daily, setDaily] = useLocalStorage<DailyState>(
    "chessanvil.daily-puzzle.v1",
    EMPTY_DAILY,
  );

  const title = isDaily
    ? "Daily chess puzzle"
    : difficulty
      ? `${difficulty[0].toUpperCase()}${difficulty.slice(1)} chess puzzles`
      : "Chess puzzles";
  const path = isDaily
    ? "/puzzles/daily"
    : difficulty
      ? `/puzzles/${difficulty}`
      : "/puzzles";
  useSeo({
    title,
    description:
      "Train tactical recognition with interactive ChessMettle positions. Make the move on the board, retry errors, and track weak themes locally.",
    path,
  });

  const record = (solved: boolean) => {
    recordPuzzle(puzzle.theme, solved);
    if (!isDaily) return;
    setDaily((current) => {
      const today = dateKey();
      if (current.lastCompleted === today) {
        return {
          ...current,
          attempts: current.attempts + 1,
          solved: current.solved + (solved ? 1 : 0),
        };
      }
      if (!solved) return { ...current, attempts: current.attempts + 1 };
      const streak =
        current.lastCompleted === previousDateKey()
          ? current.currentStreak + 1
          : 1;
      return {
        lastCompleted: today,
        currentStreak: streak,
        bestStreak: Math.max(current.bestStreak, streak),
        solved: current.solved + 1,
        attempts: current.attempts + 1,
      };
    });
  };

  return (
    <PageLayout
      eyebrow="Tactical training"
      title={title}
      description="Solve the position on the board. ChessMettle keeps the feedback immediate and stores your training record on this device."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Puzzles", href: "/puzzles" },
        ...(isDaily || difficulty
          ? [{ label: isDaily ? "Daily" : difficulty! }]
          : []),
      ]}
      width="wide"
      actions={
        !isDaily && pool.length > 1 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setIndex((current) => (current + 1) % pool.length)}
          >
            <Shuffle /> Next position
          </Button>
        ) : undefined
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        <Link
          to="/puzzles"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
        >
          All
        </Link>
        <Link
          to="/puzzles/daily"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
        >
          Daily
        </Link>
        <Link
          to="/puzzles/beginner"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
        >
          Beginner
        </Link>
        <Link
          to="/puzzles/intermediate"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
        >
          Intermediate
        </Link>
        <Link
          to="/puzzles/advanced"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
        >
          Advanced
        </Link>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="surface-engraved rounded-sm p-4">
          <Target className="h-5 w-5 text-primary" />
          <p className="mt-2 label-eyebrow">Theme</p>
          <p className="font-display font-semibold uppercase">{puzzle.theme}</p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <Flame className="h-5 w-5 text-primary" />
          <p className="mt-2 label-eyebrow">Training</p>
          <p className="font-mono text-sm">
            {progress.puzzleSolved}/{progress.puzzleAttempts} solved
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <p className="mt-2 label-eyebrow">Daily streak</p>
          <p className="font-mono text-sm">
            {daily.currentStreak} current · {daily.bestStreak} best
          </p>
        </div>
      </div>

      <PositionTrainer
        key={puzzle.id}
        fen={puzzle.fen}
        solution={puzzle.solution}
        alternativeSolutions={puzzle.alternativeSolutions}
        taskIntent={puzzle.intent}
        title={puzzle.title}
        onAttempt={record}
      />
      <div className="surface-engraved mt-5 rounded-sm p-4">
        <p className="label-eyebrow">Why this matters</p>
        <p className="mt-2 text-sm text-muted-foreground">{puzzle.lesson}</p>
        <p className="mt-3 font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
          Source: {puzzle.source}
        </p>
      </div>
    </PageLayout>
  );
}
