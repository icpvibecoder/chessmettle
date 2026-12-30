/**
 * Canonical `/play/computer/` route and interchange coverage.
 *
 * The acceptance contract names `/play/computer/` as the canonical game URL,
 * so it must render the same interactive board as the `/play` alias. These
 * journeys also exercise the FEN import validation path (a legal position
 * loads, a malformed one surfaces an error instead of resetting the board) and
 * the PGN/FEN copy buttons, which are the export surface for a finished game.
 *
 * The engine worker is the jsdom stub from the shared setup, so no real
 * Stockfish binary runs here; the board is driven through the human's moves.
 */

import { router } from "@/routes/route-tree";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithAppProviders } from "./test-render";

function renderAt(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const testRouter = createRouter({ routeTree: router.routeTree, history });
  return renderWithAppProviders(<RouterProvider router={testRouter} />);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  document.head.innerHTML = "";
  vi.restoreAllMocks();
});

describe("/play/computer canonical route", () => {
  it("renders the interactive board at /play/computer", async () => {
    renderAt("/play/computer");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /play the computer/i,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("board.canvas")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^board\.square\./)).toHaveLength(64);
  }, 20_000);

  it("renders the same board at the /play alias", async () => {
    renderAt("/play");
    expect(await screen.findByTestId("board.canvas")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^board\.square\./)).toHaveLength(64);
  });
});

describe("FEN import", () => {
  it("loads a legal position and reflects it on the board", async () => {
    const user = userEvent.setup();
    renderAt("/play/computer");
    await screen.findByTestId("board.canvas");

    const input = screen.getByTestId("interchange.fen_input");
    await user.clear(input);
    // A legal mid-game position: black king e8, white king e1, white rook a1.
    await user.type(input, "4k3/8/8/8/8/8/8/R3K3 w - - 0 1");
    await user.click(screen.getByTestId("interchange.load_fen_button"));

    await waitFor(() => {
      expect(screen.getByTestId("board.square.a1")).toHaveAccessibleName(
        /white r/i,
      );
    });
    expect(
      screen.queryByTestId("interchange.fen_error"),
    ).not.toBeInTheDocument();
  });

  it("rejects a malformed FEN with an error instead of resetting the board", async () => {
    const user = userEvent.setup();
    renderAt("/play/computer");
    await screen.findByTestId("board.canvas");

    const input = screen.getByTestId("interchange.fen_input");
    await user.clear(input);
    await user.type(input, "not-a-fen");
    await user.click(screen.getByTestId("interchange.load_fen_button"));

    expect(
      await screen.findByTestId("interchange.fen_error"),
    ).toHaveTextContent(/fen: invalid position/i);
    // The board still shows the untouched starting position.
    expect(screen.getByTestId("board.square.e2")).toHaveAccessibleName(
      /white p/i,
    );
  });

  it("rejects a FEN whose side that just moved is left in check", async () => {
    const user = userEvent.setup();
    renderAt("/play/computer");
    await screen.findByTestId("board.canvas");

    const input = screen.getByTestId("interchange.fen_input");
    await user.clear(input);
    // Black to move, but white's king on e1 is attacked by the rook on e8 —
    // an impossible position, since white just moved into check.
    await user.type(input, "4r3/8/8/8/8/8/8/4K3 b - - 0 1");
    await user.click(screen.getByTestId("interchange.load_fen_button"));

    expect(
      await screen.findByTestId("interchange.fen_error"),
    ).toBeInTheDocument();
  });
});

describe("interchange copy buttons", () => {
  it("copies the current FEN to the clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderAt("/play/computer");
    await screen.findByTestId("board.canvas");
    await user.click(screen.getByTestId("interchange.copy_fen_button"));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      );
    });
  });

  it("copies a valid PGN after a move has been played", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderAt("/play/computer");
    await screen.findByTestId("board.canvas");
    await user.click(screen.getByTestId("board.square.e2"));
    await user.click(screen.getByTestId("board.square.e4"));
    await waitFor(() => {
      expect(screen.getByTestId("moves.item.1")).toHaveTextContent("e4");
    });

    await user.click(screen.getByTestId("interchange.copy_pgn_button"));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });
    const pgn = writeText.mock.calls.at(-1)?.[0] as string;
    expect(pgn).toContain('[Event "ChessMettle Casual Game"]');
    expect(pgn).toContain("1. e4");
  });
});

describe("evaluation bar", () => {
  it("renders the evaluation readout and depth", async () => {
    renderAt("/play/computer");
    const panel = await screen.findByTestId("evaluation.panel");
    expect(within(panel).getByTestId("evaluation.value")).toBeInTheDocument();
    expect(panel).toHaveTextContent(/depth/i);
  });
});
