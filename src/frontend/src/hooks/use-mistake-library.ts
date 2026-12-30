import type { MoveReviewInsight } from "@/lib/chess/game-review";
import {
  type StoredMistake,
  dueMistakes,
  mergeMistakes,
  mistakesFromReview,
  readMistakeLibrary,
  scheduleAttempt,
  writeMistakeLibrary,
} from "@/lib/training/mistake-library";
import { useCallback, useMemo, useState } from "react";

export function useMistakeLibrary() {
  const [items, setItems] = useState<StoredMistake[]>(() =>
    readMistakeLibrary(),
  );

  const persist = useCallback((next: StoredMistake[]) => {
    const stored = writeMistakeLibrary(next);
    setItems(stored);
    return stored;
  }, []);

  const addReview = useCallback(
    (
      insights: MoveReviewInsight[],
      opening: { slug: string; name: string } | null,
    ) => {
      const incoming = mistakesFromReview(insights, opening);
      return persist(mergeMistakes(readMistakeLibrary(), incoming));
    },
    [persist],
  );

  const recordAttempt = useCallback(
    (id: string, solved: boolean) => {
      return persist(
        readMistakeLibrary().map((item) =>
          item.id === id ? scheduleAttempt(item, solved) : item,
        ),
      );
    },
    [persist],
  );

  const remove = useCallback(
    (id: string) =>
      persist(readMistakeLibrary().filter((item) => item.id !== id)),
    [persist],
  );

  const clear = useCallback(() => persist([]), [persist]);
  const due = useMemo(() => dueMistakes(items), [items]);

  return { items, due, addReview, recordAttempt, remove, clear };
}
