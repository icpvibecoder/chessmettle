/**
 * `useGameHistory` hook coverage.
 *
 * The page persists finished games through this hook, not through the storage
 * module directly, so the accepted behavior — a finished game is saved, read
 * back, and survives a reload — is asserted at the hook seam. The storage
 * module's own edge cases (capping, malformed JSON) are covered separately in
 * `game-history.test.ts`.
 */

import { useGameHistory } from "@/hooks/use-game-history";
import type { StoredGame } from "@/lib/persistence/types";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

function makeGame(overrides: Partial<Omit<StoredGame, "id">> = {}) {
  return {
    finishedAt: "2026-09-29T12:00:00.000Z",
    opponent: "Casual (1200)",
    playerColor: "white" as const,
    result: "white" as const,
    outcome: "win" as const,
    moveCount: 20,
    finalFen: "4k3/8/8/8/8/8/8/4K3 w - - 0 1",
    history: [],
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("useGameHistory", () => {
  it("starts empty", () => {
    const { result } = renderHook(() => useGameHistory());
    expect(result.current.games).toEqual([]);
  });

  it("saves a finished game and exposes it in state", () => {
    const { result } = renderHook(() => useGameHistory());
    act(() => {
      result.current.saveGame(makeGame());
    });
    expect(result.current.games).toHaveLength(1);
    expect(result.current.games[0].opponent).toBe("Casual (1200)");
    expect(result.current.games[0].id).toBeTruthy();
  });

  it("survives a simulated reload through a fresh hook instance", () => {
    const first = renderHook(() => useGameHistory());
    act(() => {
      first.result.current.saveGame(makeGame({ opponent: "Persisted" }));
    });
    first.unmount();

    // A reload mounts a fresh hook that re-reads the same localStorage.
    const second = renderHook(() => useGameHistory());
    expect(second.result.current.games).toHaveLength(1);
    expect(second.result.current.games[0].opponent).toBe("Persisted");
  });

  it("deletes a game by id", () => {
    const { result } = renderHook(() => useGameHistory());
    let id = "";
    act(() => {
      id = result.current.saveGame(makeGame()).id;
    });
    expect(id).toBeTruthy();
    act(() => {
      result.current.deleteGame(id);
    });
    expect(result.current.games).toEqual([]);
  });

  it("clears all history", () => {
    const { result } = renderHook(() => useGameHistory());
    act(() => {
      result.current.saveGame(makeGame());
      result.current.saveGame(makeGame({ opponent: "Second" }));
    });
    expect(result.current.games).toHaveLength(2);
    act(() => {
      result.current.clear();
    });
    expect(result.current.games).toEqual([]);
  });
});
