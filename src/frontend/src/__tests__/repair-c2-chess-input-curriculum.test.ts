import { ENDGAMES } from "@/data/endgames";
import { PUZZLES } from "@/data/puzzles";
import { parseFen } from "@/lib/chess/fen";
import { validateStrictFen } from "@/lib/chess/fen-validation";
import {
  applyGameMove,
  claimDraw,
  createInitialState,
  legalMovesFrom,
  uciToMove,
} from "@/lib/chess/game-controller";
import {
  matchTrainingLineAtStep,
  validateTrainingLines,
} from "@/lib/training/trainer-integrity";
import { describe, expect, it } from "vitest";

function play(fen: string, moves: string[]) {
  let state = createInitialState(fen);
  for (const uci of moves) {
    const move = uciToMove(uci);
    if (!move) throw new Error(`Invalid UCI ${uci}`);
    const next = applyGameMove(state, move);
    if (next === state)
      throw new Error(`Illegal move ${uci} from ${state.fen}`);
    state = next;
  }
  return state;
}

describe("Repair C2 — strict chess input integrity", () => {
  it.each([
    ["missing kings", "8/8/8/8/8/8/8/8 w - - 0 1"],
    ["adjacent kings", "8/8/8/8/8/8/4k3/4K3 w - - 0 1"],
    ["nine-file rank", "9/8/8/8/8/8/4k3/4K3 w - - 0 1"],
    ["invalid side", "4k3/8/8/8/8/8/8/4K3 z - - 0 1"],
    ["phantom en-passant", "4k3/8/8/8/8/8/8/4K3 w - e6 0 1"],
    ["nonmoving king left in check", "4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1"],
    ["back-rank pawn", "4k3/8/8/8/8/8/8/P3K3 w - - 0 1"],
    ["impossible castling right", "4k3/8/8/8/8/8/8/4K3 w K - 0 1"],
  ])("rejects %s", (_label, fen) => {
    const result = validateStrictFen(fen);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("accepts the standard start and a legitimate en-passant state", () => {
    expect(
      validateStrictFen(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      ).valid,
    ).toBe(true);
    expect(validateStrictFen("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2").valid).toBe(
      true,
    );
  });

  it("never generates a move that captures the opposing king even from an untrusted raw board", () => {
    const parsed = parseFen("4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1");
    const moves = legalMovesFrom(parsed.board, "e7", "-", "-");
    expect(moves.some((move) => move.to === "e8")).toBe(false);
  });
});

describe("Repair C2 — FIDE draw/dead-position semantics", () => {
  it("recognizes same-complex bishops as a dead position regardless of ownership", () => {
    const state = createInitialState("7k/8/8/8/8/4B3/8/2B1K3 w - - 0 1");
    expect(state.status).toBe("draw");
    expect(state.drawReason).toBe("dead-position");
  });

  it("makes threefold claimable, and a valid claim ends the game with the right reason", () => {
    const state = play(createInitialState().fen, [
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
    ]);
    expect(state.result).toBe("ongoing");
    expect(state.drawClaims).toContain("threefold-repetition");
    const claimed = claimDraw(state, "threefold-repetition");
    expect(claimed.result).toBe("draw");
    expect(claimed.drawReason).toBe("claimed-threefold");
  });

  it("automatically draws on the fifth repetition", () => {
    const state = play(createInitialState().fen, [
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
      "g1f3",
      "g8f6",
      "f3g1",
      "f6g8",
    ]);
    expect(state.result).toBe("draw");
    expect(state.drawReason).toBe("fivefold-repetition");
  });

  it("makes fifty moves claimable and seventy-five moves automatic", () => {
    const fifty = play("4k3/8/8/8/8/8/R7/4K3 w - - 99 60", ["a2a3"]);
    expect(fifty.result).toBe("ongoing");
    expect(fifty.drawClaims).toContain("fifty-move");
    expect(claimDraw(fifty, "fifty-move").drawReason).toBe(
      "claimed-fifty-move",
    );

    const seventyFive = play("4k3/8/8/8/8/8/R7/4K3 w - - 149 75", ["a2a3"]);
    expect(seventyFive.result).toBe("draw");
    expect(seventyFive.drawReason).toBe("seventy-five-move");
  });
});

describe("Repair C2 — curriculum integrity", () => {
  it("supports multiple independently verified equivalent solution lines", () => {
    const lines = [["e2e4"], ["d2d4"]];
    const result = validateTrainingLines(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      lines,
    );
    expect(result.valid).toBe(true);
    expect(matchTrainingLineAtStep(lines, 0, "e2e4")).toBe(0);
    expect(matchTrainingLineAtStep(lines, 0, "d2d4")).toBe(1);
    expect(matchTrainingLineAtStep(lines, 0, "e2e5")).toBe(-1);
  });

  it("replaces the audited first-puzzle script with the concrete Nxe5 tactic", () => {
    const puzzle = PUZZLES.find((item) => item.id === "loose-center-01");
    expect(puzzle).toBeDefined();
    expect(puzzle?.solution[0]).toBe("f3e5");
    expect(puzzle?.lesson).toMatch(/Nxe5/);
    expect(
      PUZZLES.some(
        (item) =>
          item.solution[0] === "f1c4" && item.fen.includes("4p3/4P3/5N2"),
      ),
    ).toBe(false);
  });

  it("ships only strict-valid active puzzle/endgame starts with playable complete solutions", () => {
    for (const item of [...PUZZLES, ...ENDGAMES]) {
      const itemId = "id" in item ? item.id : item.slug;
      const validation = validateStrictFen(item.fen);
      expect(
        validation.valid,
        `${itemId}: ${validation.errors.join("; ")}`,
      ).toBe(true);
      const line = validateTrainingLines(item.fen, [
        item.solution,
        ...(item.alternativeSolutions ?? []),
      ]);
      expect(line.valid, `${itemId}: ${line.reason ?? "invalid"}`).toBe(true);
    }
  });

  it("uses a Lucena setup where the attacking king blocks immediate promotion and the bridge is actually built", () => {
    const lucena = ENDGAMES.find((item) => item.slug === "lucena-position");
    expect(lucena).toBeDefined();
    expect(lucena?.fen).toBe("1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1");
    expect(lucena?.solution).toEqual(["c1c8", "d8e7", "c8c4"]);
    expect(lucena?.goal.toLowerCase()).toContain("bridge");
  });

  it("uses a real Philidor third-rank defensive structure with both rooks present", () => {
    const philidor = ENDGAMES.find((item) => item.slug === "philidor-position");
    expect(philidor).toBeDefined();
    expect(philidor?.fen).toBe("8/4k3/r7/4PK2/8/8/8/4R3 b - - 0 1");
    expect(philidor?.solution[0]).toBe("a6c6");
    expect(philidor?.goal.toLowerCase()).toContain("third rank");
  });
});
