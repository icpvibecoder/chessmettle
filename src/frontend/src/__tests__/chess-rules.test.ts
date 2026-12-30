/**
 * Chess rules engine coverage.
 *
 * Exercises the pure controller in `@/lib/chess/game-controller` against the
 * accepted rules: legal/illegal move filtering, castling, en passant,
 * promotion, check, checkmate, stalemate, and the claimable fifty-move draw and automatic seventy-five-move draw. These are
 * the invariants the board UI depends on, so they are asserted at the domain
 * seam rather than through the DOM.
 */

import { START_FEN, parseFen } from "@/lib/chess/fen";
import {
  allLegalMoves,
  applyGameMove,
  createInitialState,
  legalMovesFrom,
  uciToMove,
} from "@/lib/chess/game-controller";
import type { GameState, Move } from "@/lib/chess/types";
import { describe, expect, it } from "vitest";

/** Play a sequence of UCI moves from the standard start, asserting legality. */
function playUci(moves: string[]): GameState {
  let state = createInitialState(START_FEN);
  for (const uci of moves) {
    const move = uciToMove(uci);
    if (!move) throw new Error(`bad uci ${uci}`);
    const next = applyGameMove(state, move);
    if (next === state) throw new Error(`illegal move in sequence: ${uci}`);
    state = next;
  }
  return state;
}

function movesFrom(state: GameState, square: string): string[] {
  return legalMovesFrom(state.board, square, "-").map(
    (move) => `${move.from}${move.to}${move.promotion ?? ""}`,
  );
}

describe("initial position", () => {
  it("starts from the standard FEN with white to move", () => {
    const state = createInitialState(START_FEN);
    expect(state.turn).toBe("white");
    expect(state.status).toBe("idle");
    expect(state.history).toHaveLength(0);
    expect(state.fen).toBe(START_FEN);
  });

  it("generates the twenty legal opening moves", () => {
    const state = createInitialState(START_FEN);
    expect(allLegalMoves(state.board, "white", "-")).toHaveLength(20);
  });
});

describe("legal and illegal moves", () => {
  it("rejects a move that leaves the king in check", () => {
    // White king e1, white rook e2 pinned by black rook e8; moving the rook
    // off the e-file is illegal.
    const fen = "4r3/8/8/8/8/8/4R3/4K3 w - - 0 1";
    const state = createInitialState(fen);
    const illegal: Move = { from: "e2", to: "a2" };
    expect(applyGameMove(state, illegal)).toBe(state);
  });

  it("rejects moving an opponent piece", () => {
    const state = createInitialState(START_FEN);
    const illegal: Move = { from: "e7", to: "e5" };
    expect(applyGameMove(state, illegal)).toBe(state);
  });

  it("rejects a knight moving like a bishop", () => {
    const state = createInitialState(START_FEN);
    const illegal: Move = { from: "g1", to: "e3" };
    expect(applyGameMove(state, illegal)).toBe(state);
  });

  it("allows a legal pawn advance and flips the turn", () => {
    const state = playUci(["e2e4"]);
    expect(state.turn).toBe("black");
    expect(state.board.e4).toEqual({ color: "white", type: "p" });
    expect(state.board.e2).toBeUndefined();
    expect(state.history[0].san).toBe("e4");
  });

  it("does not let a pawn capture straight ahead", () => {
    const state = createInitialState(START_FEN);
    expect(movesFrom(state, "e2")).not.toContain("e2e3e4");
    expect(movesFrom(state, "e2")).toContain("e2e4");
  });
});

describe("castling", () => {
  it("castles kingside and moves the rook", () => {
    const state = createInitialState("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const castled = applyGameMove(state, { from: "e1", to: "g1" });
    expect(castled.board.g1).toEqual({ color: "white", type: "k" });
    expect(castled.board.f1).toEqual({ color: "white", type: "r" });
    expect(castled.board.h1).toBeUndefined();
    expect(castled.history.at(-1)?.san).toBe("O-O");
  });

  it("castles queenside and moves the rook", () => {
    const state = createInitialState("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const castled = applyGameMove(state, { from: "e1", to: "c1" });
    expect(castled.board.c1).toEqual({ color: "white", type: "k" });
    expect(castled.board.d1).toEqual({ color: "white", type: "r" });
    expect(castled.board.a1).toBeUndefined();
    expect(castled.history.at(-1)?.san).toBe("O-O-O");
  });

  it("forbids castling through an attacked square", () => {
    // Black rook on f8 attacks f1, so white may not castle kingside.
    const fen = "4kr2/8/8/8/8/8/8/4K2R w K - 0 1";
    const state = createInitialState(fen);
    expect(movesFrom(state, "e1")).not.toContain("e1g1");
  });

  it("forbids castling once the king has moved", () => {
    const state = playUci(["e2e4", "e7e5", "e1e2", "e8e7", "e2e1", "e7e8"]);
    expect(movesFrom(state, "e1")).not.toContain("e1g1");
  });
});

describe("en passant", () => {
  it("captures a pawn that just advanced two squares", () => {
    // White pawn e5, black pawn d7; black plays d7-d5, white captures d6 e.p.
    const fen = "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1";
    const afterBlack = applyGameMove(createInitialState(fen), {
      from: "d7",
      to: "d5",
    });
    expect(afterBlack.fen.split(" ")[3]).toBe("d6");
    const capture = applyGameMove(afterBlack, { from: "e5", to: "d6" });
    expect(capture.board.d6).toEqual({ color: "white", type: "p" });
    expect(capture.board.d5).toBeUndefined();
    expect(capture.history.at(-1)?.san).toBe("exd6");
  });

  it("does not offer en passant when no pawn just advanced", () => {
    const state = createInitialState("4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1");
    expect(movesFrom(state, "e5")).not.toContain("e5d6");
  });
});

describe("promotion", () => {
  it("promotes a pawn to a queen and records the SAN", () => {
    const state = createInitialState("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const promoted = applyGameMove(state, {
      from: "a7",
      to: "a8",
      promotion: "q",
    });
    expect(promoted.board.a8).toEqual({ color: "white", type: "q" });
    expect(promoted.history.at(-1)?.san).toBe("a8=Q+");
  });

  it("offers all four promotion pieces", () => {
    const state = createInitialState("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const promos = legalMovesFrom(state.board, "a7", "-")
      .filter((move) => move.to === "a8")
      .map((move) => move.promotion)
      .sort();
    expect(promos).toEqual(["b", "n", "q", "r"]);
  });

  it("promotes on a capture", () => {
    const state = createInitialState("1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const promoted = applyGameMove(state, {
      from: "a7",
      to: "b8",
      promotion: "n",
    });
    expect(promoted.board.b8).toEqual({ color: "white", type: "n" });
    expect(promoted.history.at(-1)?.san).toBe("axb8=N");
  });
});

describe("check, checkmate, and stalemate", () => {
  it("flags check and exposes the checked king square", () => {
    // Black king e8 is checked by the white rook on a8 but can step aside.
    const state = createInitialState("R3k3/8/8/8/8/8/8/4K3 b - - 0 1");
    expect(state.status).toBe("check");
    expect(state.checkSquare).toBe("e8");
  });

  it("detects checkmate and awards the win to the mover", () => {
    // Fool's mate.
    const state = playUci(["f2f3", "e7e5", "g2g4", "d8h4"]);
    expect(state.status).toBe("checkmate");
    expect(state.result).toBe("black");
    expect(state.history.at(-1)?.san).toBe("Qh4#");
  });

  it("detects stalemate as a draw", () => {
    // Black king a8, white queen c7, white king c6: black has no legal move
    // and is not in check.
    const state = createInitialState("k7/2Q5/2K5/8/8/8/8/8 b - - 0 1");
    expect(state.status).toBe("stalemate");
  });

  it("does not allow a king to step into check", () => {
    // Black rook e8 checks the white king on e1; e2 stays on the e-file.
    const state = createInitialState("4r3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(movesFrom(state, "e1")).not.toContain("e1e2");
    expect(movesFrom(state, "e1")).toContain("e1d1");
  });
});

describe("fifty/75-move rules", () => {
  it("makes the fifty-move condition claimable at 100 halfmoves", () => {
    const state = createInitialState("4k3/8/8/8/8/8/R7/4K3 w - - 99 60");
    const next = applyGameMove(state, { from: "a2", to: "a3" });
    expect(next.halfmoveClock).toBe(100);
    expect(next.result).toBe("ongoing");
    expect(next.drawClaims).toContain("fifty-move");
  });

  it("automatically draws at 150 halfmoves when the move is not checkmate", () => {
    const state = createInitialState("4k3/8/8/8/8/8/R7/4K3 w - - 149 75");
    const next = applyGameMove(state, { from: "a2", to: "a3" });
    expect(next.halfmoveClock).toBe(150);
    expect(next.status).toBe("draw");
    expect(next.drawReason).toBe("seventy-five-move");
  });

  it("resets the halfmove clock on a pawn move", () => {
    const state = createInitialState("4k3/8/8/8/8/8/P7/4K3 w - - 40 30");
    const next = applyGameMove(state, { from: "a2", to: "a3" });
    expect(next.halfmoveClock).toBe(0);
  });
});

describe("insufficient material", () => {
  it("declares a draw for king versus king", () => {
    // A quiet king move leaves only the two kings on the board.
    const state = createInitialState("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    const next = applyGameMove(state, { from: "e1", to: "e2" });
    expect(next.status).toBe("draw");
    expect(next.result).toBe("draw");
  });

  it("declares a draw for king and bishop versus king", () => {
    const state = createInitialState("4k3/8/8/8/8/8/8/2B1K3 w - - 0 1");
    const next = applyGameMove(state, { from: "e1", to: "e2" });
    expect(next.status).toBe("draw");
    expect(next.result).toBe("draw");
  });

  it("does not declare a draw while a pawn can still promote", () => {
    const state = createInitialState("4k3/8/8/8/8/8/P7/4K3 w - - 0 1");
    const next = applyGameMove(state, { from: "a2", to: "a3" });
    expect(next.status).not.toBe("draw");
    expect(next.result).toBe("ongoing");
  });
});

describe("repetition draws", () => {
  it("makes a draw claim available when the same position occurs three times", () => {
    // Knights shuffle out and back twice; the start position is the third
    // occurrence of the placement after white's second return.
    const state = playUci([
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
  });

  it("automatically draws on the fifth occurrence", () => {
    const state = playUci([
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
    expect(state.status).toBe("draw");
    expect(state.drawReason).toBe("fivefold-repetition");
  });

  it("does not offer a claim before the third occurrence", () => {
    const state = playUci(["g1f3", "g8f6", "f3g1", "f6g8"]);
    expect(state.status).not.toBe("draw");
    expect(state.result).toBe("ongoing");
    expect(state.drawClaims ?? []).not.toContain("threefold-repetition");
  });
});

describe("FEN maintenance through play", () => {
  it("keeps a valid FEN whose side-to-move matches the turn", () => {
    const state = playUci(["e2e4", "c7c5", "g1f3"]);
    const parsed = parseFen(state.fen);
    expect(parsed.turn).toBe("black");
    expect(state.turn).toBe("black");
    expect(state.fen.split(" ")).toHaveLength(6);
  });

  it("records the resulting FEN on every move record", () => {
    const state = playUci(["e2e4", "e7e5"]);
    expect(state.history).toHaveLength(2);
    expect(state.history[0].fen).not.toBe(state.history[1].fen);
    expect(parseFen(state.history[1].fen).turn).toBe("white");
  });
});
