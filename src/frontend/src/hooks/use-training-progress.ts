import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  EMPTY_TRAINING_PROGRESS,
  MAX_TRAINING_EVENTS,
  type TrainingEvent,
  type TrainingProgress,
} from "@/lib/training/progress";

const HISTORY_KEY = "chessanvil.training.history.v1";

function eventId(kind: TrainingEvent["kind"]): string {
  return `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useTrainingProgress() {
  const [progress, setProgress] = useLocalStorage<TrainingProgress>(
    "chessanvil.training.progress.v1",
    EMPTY_TRAINING_PROGRESS,
  );
  const [history, setHistory] = useLocalStorage<TrainingEvent[]>(
    HISTORY_KEY,
    [],
  );

  const recordEvent = (event: Omit<TrainingEvent, "id" | "occurredAt">) => {
    const next: TrainingEvent = {
      ...event,
      id: eventId(event.kind),
      occurredAt: new Date().toISOString(),
    };
    setHistory((current) => [next, ...current].slice(0, MAX_TRAINING_EVENTS));
  };

  const recordPuzzle = (theme: string, solved: boolean) => {
    setProgress((current) => ({
      ...current,
      puzzleAttempts: current.puzzleAttempts + 1,
      puzzleSolved: current.puzzleSolved + (solved ? 1 : 0),
      puzzleThemeMisses: solved
        ? current.puzzleThemeMisses
        : {
            ...current.puzzleThemeMisses,
            [theme]: (current.puzzleThemeMisses[theme] ?? 0) + 1,
          },
    }));
    recordEvent({ kind: "puzzle", label: theme, success: solved });
  };

  const recordOpening = (slug: string, solved: boolean) => {
    setProgress((current) => ({
      ...current,
      openingAttempts: {
        ...current.openingAttempts,
        [slug]: (current.openingAttempts[slug] ?? 0) + 1,
      },
      openingSuccesses: {
        ...current.openingSuccesses,
        [slug]: (current.openingSuccesses[slug] ?? 0) + (solved ? 1 : 0),
      },
    }));
    recordEvent({ kind: "opening", label: slug, success: solved });
  };

  const recordEndgame = (slug: string, solved: boolean) => {
    setProgress((current) => ({
      ...current,
      endgameAttempts: {
        ...current.endgameAttempts,
        [slug]: (current.endgameAttempts[slug] ?? 0) + 1,
      },
      endgameSuccesses: {
        ...current.endgameSuccesses,
        [slug]: (current.endgameSuccesses[slug] ?? 0) + (solved ? 1 : 0),
      },
    }));
    recordEvent({ kind: "endgame", label: slug, success: solved });
  };

  const addAnalysisMistakes = (count: number) => {
    if (count <= 0) return;
    setProgress((current) => ({
      ...current,
      analysisMistakes: current.analysisMistakes + count,
    }));
    recordEvent({
      kind: "analysis",
      label: `${count} critical move${count === 1 ? "" : "s"}`,
      success: false,
    });
  };

  return {
    progress,
    setProgress,
    history,
    recordPuzzle,
    recordOpening,
    recordEndgame,
    addAnalysisMistakes,
  };
}
