import {
  importedGameFromPgn,
  mergeImportQueue,
  parseImportedGames,
  splitPgnGames,
} from "@/lib/import/game-import";
import { describe, expect, it } from "vitest";

const ONE = `[Event "One"]\n[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0`;
const TWO = `[Event "Two"]\n[White "Carol"]\n[Black "Dave"]\n[Result "*"]\n\n1. d4 d5 2. c4 e6 *`;

describe("Phase 8D game import", () => {
  it("splits and validates a bounded PGN batch", () => {
    expect(splitPgnGames(`${ONE}\n\n${TWO}`)).toHaveLength(2);
    const games = parseImportedGames(`${ONE}\n\n${TWO}`, "paste");
    expect(games).toHaveLength(2);
    expect(games[0].plies).toBe(4);
  });

  it("infers the public account side when the username matches a PGN player", () => {
    const game = importedGameFromPgn(ONE, "lichess", "alice");
    expect(game?.playerColor).toBe("white");
  });

  it("deduplicates the local import queue by stable game id", () => {
    const game = importedGameFromPgn(ONE, "paste");
    expect(game).not.toBeNull();
    if (!game) return;
    expect(mergeImportQueue([game], [game])).toHaveLength(1);
  });
});
