/**
 * Phase 6A engine coverage: UCI handshakes, strength commands, legal-move
 * validation, deterministic fallback behavior, and evaluation helpers.
 */

import {
  DEFAULT_ENGINE_LEVEL_ID,
  ENGINE_LEVELS,
  getEngineLevel,
} from "@/lib/chess/engine-levels";
import { START_FEN, parseFen } from "@/lib/chess/fen";
import { allLegalMoves, moveToUci } from "@/lib/chess/game-controller";
import {
  STOCKFISH_WORKER_URL,
  StockfishAdapter,
  evaluationToFraction,
  formatEvaluation,
  sideToMove,
} from "@/lib/chess/stockfish-adapter";
import type { EngineEvaluation } from "@/lib/chess/types";
import { describe, expect, it } from "vitest";

class FakeUciWorker {
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null = null;
  readonly commands: string[] = [];
  terminated = false;
  bestMove = "e2e4";

  postMessage(command: string): void {
    this.commands.push(command);
    queueMicrotask(() => {
      if (this.terminated) return;
      if (command === "uci") {
        this.emit("id name Stockfish 19 Lite WASM");
        this.emit("uciok");
      } else if (command === "isready") {
        this.emit("readyok");
      } else if (command.startsWith("go ")) {
        this.emit(`info depth 8 score cp 34 pv ${this.bestMove} e7e5`);
        this.emit(`bestmove ${this.bestMove}`);
      }
    });
  }

  terminate(): void {
    this.terminated = true;
  }

  private emit(line: string): void {
    this.onmessage?.(new MessageEvent("message", { data: line }));
  }
}

function unavailableAdapter(): StockfishAdapter {
  return new StockfishAdapter(STOCKFISH_WORKER_URL, () => {
    throw new Error("worker unavailable");
  });
}

function legalUci(fen: string): string[] {
  const parsed = parseFen(fen);
  return allLegalMoves(
    parsed.board,
    parsed.turn,
    parsed.enPassant,
    parsed.castling,
  ).map(moveToUci);
}

describe("engine levels", () => {
  it("exposes a ladder ordered weakest to strongest", () => {
    expect(ENGINE_LEVELS.length).toBeGreaterThanOrEqual(5);
    const elos = ENGINE_LEVELS.map((level) => level.elo);
    expect([...elos].sort((a, b) => a - b)).toEqual(elos);
  });

  it("gives every level unique human-facing metadata", () => {
    const ids = ENGINE_LEVELS.map((level) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const level of ENGINE_LEVELS) {
      expect(level.name.length).toBeGreaterThan(0);
      expect(level.description.length).toBeGreaterThan(0);
      expect(level.depth).toBeGreaterThan(0);
      expect(level.moveTimeMs).toBeGreaterThan(0);
      expect(level.randomness).toBeGreaterThanOrEqual(0);
    }
  });

  it("keeps beginner tiers on native Skill Level and maximum at full strength", () => {
    expect(getEngineLevel("apprentice").skillLevel).toBe(0);
    expect(getEngineLevel("journeyman").skillLevel).toBe(0);
    expect(getEngineLevel("maximum").fullStrength).toBe(true);
  });

  it("resolves known ids and safely defaults unknown ids", () => {
    expect(getEngineLevel("journeyman").id).toBe("journeyman");
    expect(getEngineLevel("does-not-exist").id).toBe(DEFAULT_ENGINE_LEVEL_ID);
  });
});

describe("StockfishAdapter UCI integration", () => {
  it("does not report ready until a real UCI handshake completes", async () => {
    const worker = new FakeUciWorker();
    const adapter = new StockfishAdapter(STOCKFISH_WORKER_URL, () => worker);
    expect(adapter.isReady).toBe(false);
    await expect(adapter.init()).resolves.toBe(true);
    expect(adapter.isReady).toBe(true);
    expect(adapter.name).toBe("Stockfish 19 Lite WASM");
    expect(worker.commands.slice(0, 2)).toEqual(["uci", "isready"]);
    adapter.destroy();
  });

  it("uses UCI_LimitStrength/UCI_Elo for supported rating tiers", async () => {
    const worker = new FakeUciWorker();
    const adapter = new StockfishAdapter(STOCKFISH_WORKER_URL, () => worker);
    const response = await adapter.findBestMove({
      fen: START_FEN,
      level: getEngineLevel("smith"),
    });

    expect(response.fallback).toBe(false);
    expect(response.bestMove).toBe("e2e4");
    expect(response.engineName).toContain("Stockfish");
    expect(worker.commands).toContain(
      "setoption name UCI_LimitStrength value true",
    );
    expect(worker.commands).toContain("setoption name UCI_Elo value 1600");
    adapter.destroy();
  });

  it("uses the weakest native skill setting for sub-floor beginner targets", async () => {
    const worker = new FakeUciWorker();
    const adapter = new StockfishAdapter(STOCKFISH_WORKER_URL, () => worker);
    await adapter.findBestMove({
      fen: START_FEN,
      level: getEngineLevel("apprentice"),
    });

    expect(worker.commands).toContain(
      "setoption name UCI_LimitStrength value false",
    );
    expect(worker.commands).toContain("setoption name Skill Level value 0");
    adapter.destroy();
  });

  it("disables strength limiting for Maximum", async () => {
    const worker = new FakeUciWorker();
    const adapter = new StockfishAdapter(STOCKFISH_WORKER_URL, () => worker);
    await adapter.findBestMove({
      fen: START_FEN,
      level: getEngineLevel("maximum"),
    });

    expect(worker.commands).toContain(
      "setoption name UCI_LimitStrength value false",
    );
    expect(worker.commands).toContain("setoption name Skill Level value 20");
    adapter.destroy();
  });

  it("rejects an illegal engine bestmove and falls back to a legal move", async () => {
    const worker = new FakeUciWorker();
    worker.bestMove = "a1a8";
    const adapter = new StockfishAdapter(STOCKFISH_WORKER_URL, () => worker);
    const response = await adapter.findBestMove({
      fen: START_FEN,
      level: getEngineLevel("smith"),
    });

    expect(response.fallback).toBe(true);
    expect(response.fallbackReason).toBe("stockfish-returned-illegal-move");
    expect(legalUci(START_FEN)).toContain(response.bestMove);
    adapter.destroy();
  });
});

describe("StockfishAdapter deterministic fallback", () => {
  it("returns a deterministic legal move when Stockfish cannot boot", async () => {
    const level = getEngineLevel("apprentice");
    const first = await unavailableAdapter().findBestMove({
      fen: START_FEN,
      level,
    });
    const second = await unavailableAdapter().findBestMove({
      fen: START_FEN,
      level,
    });

    expect(first.fallback).toBe(true);
    expect(first.fallbackReason).toBe("stockfish-unavailable");
    expect(first.bestMove).toBe(second.bestMove);
    expect(legalUci(START_FEN)).toContain(first.bestMove);
    expect(first.evaluation.depth).toBe(0);
  });

  it("respects FEN castling/en-passant fields when generating fallback moves", async () => {
    const fen = "r3k2r/8/8/3pP3/8/8/8/R3K2R w KQkq d6 0 1";
    const response = await unavailableAdapter().findBestMove({
      fen,
      level: getEngineLevel("apprentice"),
    });
    const legal = legalUci(fen);

    expect(legal).toContain("e5d6");
    expect(legal).toContain("e1g1");
    expect(legal).toContain("e1c1");
    expect(legal).toContain(response.bestMove);
  });

  it("returns null when the side to move has no legal moves", async () => {
    const fen = "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1";
    const response = await unavailableAdapter().findBestMove({
      fen,
      level: getEngineLevel("apprentice"),
    });
    expect(response.fallback).toBe(true);
    expect(response.bestMove).toBeNull();
  });
});

describe("evaluation formatting", () => {
  const base: EngineEvaluation = {
    scoreCp: 0,
    mateIn: null,
    depth: 10,
    bestMove: null,
    pv: [],
  };

  it("formats centipawns and signed mate distances", () => {
    expect(formatEvaluation({ ...base, scoreCp: 150 })).toBe("+1.5");
    expect(formatEvaluation({ ...base, scoreCp: -80 })).toBe("−0.8");
    expect(formatEvaluation({ ...base, mateIn: 3 })).toBe("M3");
    expect(formatEvaluation({ ...base, mateIn: -2 })).toBe("−M2");
  });

  it("maps centipawns to a bounded 0-1 fraction", () => {
    expect(evaluationToFraction(0)).toBeCloseTo(0.5, 5);
    expect(evaluationToFraction(10000)).toBeLessThanOrEqual(1);
    expect(evaluationToFraction(-10000)).toBeGreaterThanOrEqual(0);
    expect(evaluationToFraction(200)).toBeGreaterThan(0.5);
  });
});

describe("sideToMove", () => {
  it("reads the side to move from a FEN", () => {
    expect(sideToMove(START_FEN)).toBe("white");
    expect(sideToMove("4k3/8/8/8/8/8/8/4K3 b - - 0 1")).toBe("black");
  });
});
