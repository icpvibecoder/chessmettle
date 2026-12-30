import { getOpening } from "@/data/openings";
import {
  entryForLine,
  normalizeRepertoire,
  repertoireStatus,
  upsertRepertoireEntry,
} from "@/lib/repertoire/repertoire";
import { describe, expect, it } from "vitest";

function history(moves: string[]) {
  return moves.map((uci) => ({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? (uci[4] as "q") : undefined,
  }));
}

describe("Phase 7D opening repertoire", () => {
  const sicilian = getOpening("sicilian-defense");
  if (!sicilian) throw new Error("Sicilian fixture missing");
  const white = entryForLine(
    sicilian,
    sicilian.mainLine,
    "white",
    "main",
    "2026-09-30T12:00:00.000Z",
  );

  it("tracks a player's first deviation separately from the opponent's", () => {
    const playerDeviation = repertoireStatus(
      history(["e2e4", "c7c5", "d2d4"]),
      "white",
      [white],
    );
    expect(playerDeviation.reason).toBe("player-deviation");
    expect(playerDeviation.firstDeviationPly).toBe(3);
    expect(playerDeviation.expectedMove).toBe("g1f3");

    const opponentDeviation = repertoireStatus(
      history(["e2e4", "e7e5"]),
      "white",
      [white],
    );
    expect(opponentDeviation.reason).toBe("opponent-deviation");
  });

  it("prefers a still-matching saved branch over a sibling deviation", () => {
    const sideline = {
      ...white,
      id: `${white.id}-sideline`,
      lineName: "Sideline",
      moves: ["e2e4", "c7c5", "d2d4"],
    };
    const status = repertoireStatus(
      history(["e2e4", "c7c5", "g1f3"]),
      "white",
      [sideline, white],
    );
    expect(status.reason).toBe("on-line");
    expect(status.entry?.id).toBe(white.id);
    expect(status.matchedPlies).toBe(3);
  });

  it("upserts without duplicating the same side and line", () => {
    const entries = upsertRepertoireEntry([white], {
      ...white,
      updatedAt: "2026-10-01T00:00:00.000Z",
    });
    expect(entries).toHaveLength(1);
    expect(entries[0].updatedAt).toBe("2026-10-01T00:00:00.000Z");
  });

  it("rejects malformed line data during normalization", () => {
    expect(normalizeRepertoire([{ ...white, moves: ["not-a-move"] }])).toEqual(
      [],
    );
  });
});
