import type { MoveReviewInsight } from "@/lib/chess/game-review";
import {
  type StoredMistake,
  dueMistakes,
  fingerprintForMistake,
  mergeMistakes,
  mistakesFromReview,
  normalizeMistakeLibrary,
  scheduleAttempt,
} from "@/lib/training/mistake-library";
import { describe, expect, it } from "vitest";

const now = new Date("2026-09-30T12:00:00.000Z");

function insight(lossCp = 300): MoveReviewInsight {
  return {
    ply: 12,
    san: "Qh5?",
    mover: "white",
    beforeFen: "4k3/8/8/8/8/8/4P3/4K2Q w - - 0 1",
    afterFen: "4k3/8/8/7Q/8/8/4P3/4K3 b - - 1 1",
    quality: "blunder",
    lossCp,
    phase: "middlegame",
    pattern: "loose-piece",
    patternLabel: "Loose piece",
    bestMoveUci: "h1e4",
    bestMoveSan: "Qe4",
    explanation: "The queen can be captured.",
    evidence: ["The queen is attacked and undefended."],
    coachCue: "Count attackers and defenders before committing the queen.",
    confidence: "confirmed",
    engineLine: ["h1e4"],
  };
}

describe("Phase 7B mistake library", () => {
  it("turns critical review insights into bounded training records", () => {
    const items = mistakesFromReview(
      [insight()],
      { slug: "italian-game", name: "Italian Game" },
      now,
    );
    expect(items).toHaveLength(1);
    expect(items[0].pattern).toBe("loose-piece");
    expect(items[0].openingSlug).toBe("italian-game");
    expect(items[0].nextReviewAt).toBe(now.toISOString());
  });

  it("deduplicates repeated positions and counts recurrence", () => {
    const first = mistakesFromReview([insight()], null, now)[0];
    const later = { ...first, lastSeenAt: "2026-10-01T12:00:00.000Z" };
    const merged = mergeMistakes([first], [later]);
    expect(merged).toHaveLength(1);
    expect(merged[0].occurrences).toBe(2);
  });

  it("schedules success farther out and failure back to one day", () => {
    const item = mistakesFromReview([insight()], null, now)[0];
    const success = scheduleAttempt(item, true, now);
    expect(success.intervalDays).toBe(1);
    expect(success.streak).toBe(1);
    const second = scheduleAttempt(
      success,
      true,
      new Date("2026-10-01T12:00:00.000Z"),
    );
    expect(second.intervalDays).toBeGreaterThan(1);
    const failed = scheduleAttempt(
      second,
      false,
      new Date("2026-10-03T12:00:00.000Z"),
    );
    expect(failed.intervalDays).toBe(1);
    expect(failed.streak).toBe(0);
  });

  it("rejects malformed imported records", () => {
    expect(normalizeMistakeLibrary([{ id: "x", quality: "blunder" }])).toEqual(
      [],
    );
  });

  it("preserves the expanded engine-native motif vocabulary", () => {
    const base = mistakesFromReview(
      [{ ...insight(), pattern: "fork-threat", patternLabel: "Fork allowed" }],
      null,
      now,
    )[0];
    const [item] = normalizeMistakeLibrary([base]);
    expect(item.pattern).toBe("fork-threat");
  });

  it("sanitizes imported pattern and attempt counters", () => {
    const base = mistakesFromReview([insight()], null, now)[0];
    const [item] = normalizeMistakeLibrary([
      { ...base, pattern: "injected-pattern", attempts: 2, successes: 99 },
    ]);
    expect(item.pattern).toBe("calculation");
    expect(item.attempts).toBe(2);
    expect(item.successes).toBe(2);
  });

  it("uses a stable position fingerprint and due ordering", () => {
    const base = mistakesFromReview([insight()], null, now)[0];
    const later: StoredMistake = {
      ...base,
      id: "later",
      fingerprint: "later",
      nextReviewAt: "2026-10-02T00:00:00.000Z",
    };
    expect(
      fingerprintForMistake(base.fen, base.playedMove, base.bestMove),
    ).toBe(base.fingerprint);
    expect(dueMistakes([base, later], now)).toEqual([base]);
  });
});
