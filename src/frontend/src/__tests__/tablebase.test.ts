import {
  isTablebaseEligible,
  parseTablebasePayload,
  tablebaseMoveOutcomeLabel,
  tablebaseOutcomeLabel,
  tablebasePieceCount,
} from "@/lib/chess/tablebase";
import { describe, expect, it } from "vitest";

describe("Phase 7G Endgame Lab", () => {
  const fen = "4k3/6KP/8/8/8/8/7p/8 w - - 0 1";

  it("limits exact probing to seven-piece positions", () => {
    expect(tablebasePieceCount(fen)).toBe(4);
    expect(isTablebaseEligible(fen)).toBe(true);
    expect(
      isTablebaseEligible(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      ),
    ).toBe(false);
  });

  it("parses only structurally valid tablebase moves", () => {
    const result = parseTablebasePayload({
      category: "win",
      wdl: 2,
      dtz: 1,
      dtm: 17,
      checkmate: false,
      stalemate: false,
      insufficient_material: false,
      moves: [
        {
          uci: "g7f6",
          san: "Kf6",
          category: "loss",
          dtz: -1,
          dtm: -16,
          zeroing: false,
        },
        { uci: "bad", san: "?", category: "unknown" },
      ],
    });
    expect(result.category).toBe("win");
    expect(result.moves).toHaveLength(1);
    expect(result.moves[0].uci).toBe("g7f6");
  });

  it("labels 50-move-rule edge cases explicitly", () => {
    expect(tablebaseOutcomeLabel("cursed-win")).toContain("50-move rule");
    expect(tablebaseOutcomeLabel("blessed-loss")).toContain("50-move rule");
    expect(tablebaseMoveOutcomeLabel("loss")).toBe("Win with perfect play");
  });
});
