import {
  parseOpeningExplorerPayload,
  resultPercent,
} from "@/lib/chess/opening-explorer";
import { describe, expect, it } from "vitest";

describe("Phase 7H opening explorer", () => {
  it("keeps counts traceable to the returned master-game sample", () => {
    const result = parseOpeningExplorerPayload({
      white: 50,
      draws: 30,
      black: 20,
      moves: [
        {
          uci: "e2e4",
          san: "e4",
          white: 25,
          draws: 15,
          black: 10,
          averageRating: 2450,
        },
        {
          uci: "d2d4",
          san: "d4",
          white: 20,
          draws: 10,
          black: 10,
          averageRating: 2475,
        },
      ],
    });
    expect(result.total).toBe(100);
    expect(result.moves[0].total).toBe(50);
    expect(result.moves[0].averageRating).toBe(2450);
    expect(resultPercent(25, 50)).toBe(50);
  });

  it("does not invent percentages for an empty sample", () => {
    expect(resultPercent(0, 0)).toBe(0);
  });
});
