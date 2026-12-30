import type { StoredMistake } from "@/lib/training/mistake-library";
export type RetentionState =
  | "learning"
  | "improving"
  | "stable"
  | "mastered"
  | "unstable"
  | "relapsing"
  | "retraining";
export interface RetentionItem {
  id: string;
  label: string;
  probability: number;
  level: 1 | 2 | 3 | 4 | 5;
  state: RetentionState;
  nextReviewAt: string;
  reason: string;
}
const DAY = 86_400_000;
export function buildRetentionModel(
  mistakes: StoredMistake[],
  now = Date.now(),
): RetentionItem[] {
  return mistakes
    .map((item) => {
      const attempts = Math.max(1, item.attempts);
      const successRate = item.successes / attempts;
      const elapsed = item.lastAttemptAt
        ? Math.max(0, (now - Date.parse(item.lastAttemptAt)) / DAY)
        : 30;
      const halfLife = Math.max(
        1,
        2 + item.intervalDays + item.streak * 2 + successRate * 12,
      );
      const probability = Math.max(
        1,
        Math.min(99, Math.round(100 * 0.5 ** (elapsed / halfLife))),
      );
      let state: RetentionState =
        item.attempts < 2
          ? "learning"
          : successRate >= 0.85 && item.streak >= 4
            ? "mastered"
            : successRate >= 0.7
              ? "stable"
              : successRate >= 0.5
                ? "improving"
                : "unstable";
      if (item.streak === 0 && item.attempts >= 4) state = "relapsing";
      if (probability < 45 && item.attempts >= 2) state = "retraining";
      const level = (
        item.streak >= 6
          ? 5
          : item.streak >= 4
            ? 4
            : item.streak >= 3
              ? 3
              : item.streak >= 1
                ? 2
                : 1
      ) as 1 | 2 | 3 | 4 | 5;
      // C1: the deadline is an event-derived persisted fact. Merely viewing the model later must never move it forward.
      const persistedDue = Number.isFinite(Date.parse(item.nextReviewAt))
        ? item.nextReviewAt
        : new Date(
            Date.parse(
              item.lastAttemptAt ?? item.lastSeenAt ?? item.createdAt,
            ) +
              Math.max(1, item.intervalDays) * DAY,
          ).toISOString();
      const overdue = Date.parse(persistedDue) <= now;
      return {
        id: item.id,
        label: item.patternLabel,
        probability,
        level,
        state,
        nextReviewAt: persistedDue,
        reason: `${probability}% heuristic retention estimate; ${overdue ? "review is due/overdue" : "review remains scheduled from the last qualified practice event"}.`,
      };
    })
    .sort(
      (a, b) =>
        Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt) ||
        a.probability - b.probability,
    );
}
