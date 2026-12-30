/**
 * PGN reader/writer coverage.
 *
 * PGN is the export/import interchange format, so the accepted behavior is:
 * parse headers and SAN move text (stripping comments, variations, NAGs, and
 * move numbers), and render move records back into a valid PGN block.
 */

import {
  oppositeColor,
  parsePgn,
  resultFromHeaders,
  toMoveRows,
  toPgn,
  toPgnMovetext,
} from "@/lib/chess/pgn";
import type { MoveRecord } from "@/lib/chess/types";
import { describe, expect, it } from "vitest";

const SAMPLE_PGN = `[Event "Casual Game"]
[Site "ChessMettle"]
[Date "2026.09.29"]
[Round "-"]
[White "Player"]
[Black "Engine"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 1-0
`;

function record(
  moveNumber: number,
  color: "white" | "black",
  san: string,
): MoveRecord {
  return {
    moveNumber,
    color,
    san,
    from: "a2",
    to: "a3",
    fen: "4k3/8/8/8/8/8/8/4K3 w - - 0 1",
  };
}

describe("parsePgn", () => {
  it("reads the seven-tag roster", () => {
    const { headers } = parsePgn(SAMPLE_PGN);
    expect(headers.Event).toBe("Casual Game");
    expect(headers.White).toBe("Player");
    expect(headers.Black).toBe("Engine");
    expect(headers.Result).toBe("1-0");
  });

  it("extracts SAN moves without move numbers or the result token", () => {
    const { moves } = parsePgn(SAMPLE_PGN);
    expect(moves).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
      "Ba4",
      "Nf6",
      "O-O",
      "Be7",
    ]);
  });

  it("strips comments, variations, and NAGs", () => {
    const pgn = `[Result "*"]

1. e4 {King's pawn} e5 (1... c5 2. Nf3) 2. Nf3 $1 Nc6 *`;
    const { moves } = parsePgn(pgn);
    expect(moves).toEqual(["e4", "e5", "Nf3", "Nc6"]);
  });

  it("returns an empty move list for a headers-only PGN", () => {
    const { moves } = parsePgn('[Result "*"]\n\n*');
    expect(moves).toEqual([]);
  });
});

describe("resultFromHeaders", () => {
  it("returns the Result tag when present", () => {
    expect(resultFromHeaders({ Result: "0-1" })).toBe("0-1");
  });

  it("falls back to '*' when absent", () => {
    expect(resultFromHeaders({})).toBe("*");
  });
});

describe("toPgnMovetext", () => {
  it("numbers white moves and pairs black moves", () => {
    const text = toPgnMovetext([
      record(1, "white", "e4"),
      record(1, "black", "e5"),
      record(2, "white", "Nf3"),
    ]);
    expect(text).toBe("1. e4 e5 2. Nf3");
  });

  it("uses ellipsis when black moves first", () => {
    const text = toPgnMovetext([record(1, "black", "e5")]);
    expect(text).toBe("1... e5");
  });
});

describe("toPgn", () => {
  it("emits a valid PGN with the default roster and result", () => {
    const pgn = toPgn([record(1, "white", "e4"), record(1, "black", "e5")]);
    expect(pgn).toContain('[Event "ChessMettle Casual Game"]');
    expect(pgn).toContain('[White "Player"]');
    expect(pgn).toContain('[Black "Engine"]');
    expect(pgn).toContain("1. e4 e5 *");
  });

  it("honors header overrides including the result", () => {
    const pgn = toPgn([record(1, "white", "e4")], {
      White: "Ada",
      Black: "Stockfish",
      Result: "1-0",
    });
    expect(pgn).toContain('[White "Ada"]');
    expect(pgn).toContain('[Black "Stockfish"]');
    expect(pgn).toContain("1. e4 1-0");
  });

  it("round-trips through parsePgn", () => {
    const history = [
      record(1, "white", "e4"),
      record(1, "black", "e5"),
      record(2, "white", "Nf3"),
    ];
    const parsed = parsePgn(toPgn(history, { Result: "1-0" }));
    expect(parsed.moves).toEqual(["e4", "e5", "Nf3"]);
    expect(parsed.headers.Result).toBe("1-0");
  });
});

describe("toMoveRows", () => {
  it("groups white and black moves into numbered rows", () => {
    const rows = toMoveRows([
      record(1, "white", "e4"),
      record(1, "black", "e5"),
      record(2, "white", "Nf3"),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0].white?.san).toBe("e4");
    expect(rows[0].black?.san).toBe("e5");
    expect(rows[1].white?.san).toBe("Nf3");
    expect(rows[1].black).toBeUndefined();
  });
});

describe("oppositeColor", () => {
  it("flips the color", () => {
    expect(oppositeColor("white")).toBe("black");
    expect(oppositeColor("black")).toBe("white");
  });
});
