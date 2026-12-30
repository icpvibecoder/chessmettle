import { buildTournamentPrep } from "@/lib/preparation/tournament-prep";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import { describe, expect, it } from "vitest";

const pgn = `[Event "Prep"]\n[White "Target"]\n[Black "Other"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 1-0\n\n[Event "Prep 2"]\n[White "Target"]\n[Black "Other2"]\n[Result "0-1"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 0-1`;

const repertoire: RepertoireEntry[] = [
  {
    id: "black:italian",
    openingSlug: "italian-game",
    openingName: "Italian Game",
    eco: "C50",
    color: "black",
    lineName: "Main",
    moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"],
    note: "test",
    source: "main",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("Phase 12 tournament preparation", () => {
  it("profiles a pasted opponent PGN set without network access", () => {
    const report = buildTournamentPrep({
      pgnText: pgn,
      opponentName: "Target",
      repertoire,
    });
    expect(report.games).toBe(2);
    expect(report.whiteGames).toBe(2);
    expect(report.tendencies.length).toBeGreaterThan(0);
    expect(report.repertoireGaps[0]?.colorNeeded).toBe("black");
  });
});
