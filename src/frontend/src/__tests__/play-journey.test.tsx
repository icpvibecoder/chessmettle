/**
 * Play-computer journey coverage.
 *
 * These are component/integration journeys over the real `/play` route: the
 * board renders, click-to-move selects a piece and highlights its legal
 * targets, a legal move is committed and recorded, and the difficulty and
 * color selectors expose the accepted options. The engine worker is the jsdom
 * stub from the shared setup, so no real Stockfish binary runs here.
 */

import { router } from "@/routes/route-tree";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderWithAppProviders } from "./test-render";

function renderPlay() {
  const history = createMemoryHistory({ initialEntries: ["/play"] });
  const testRouter = createRouter({ routeTree: router.routeTree, history });
  return renderWithAppProviders(<RouterProvider router={testRouter} />);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  document.head.innerHTML = "";
});

describe("board interaction", () => {
  it("renders all sixty-four squares", async () => {
    renderPlay();
    await screen.findByTestId("board.canvas");
    expect(screen.getAllByTestId(/^board\.square\./)).toHaveLength(64);
  });

  it("selects a piece and highlights its legal targets", async () => {
    const user = userEvent.setup();
    renderPlay();
    const e2 = await screen.findByTestId("board.square.e2");
    await user.click(e2);

    expect(e2).toHaveAttribute("aria-pressed", "true");
    // A pawn on e2 may advance to e3 and e4; both empty squares get a target
    // marker span, while an unselected empty square has none.
    expect(
      screen.getByTestId("board.square.e4").querySelector("span"),
    ).not.toBeNull();
    expect(
      screen.getByTestId("board.square.e3").querySelector("span"),
    ).not.toBeNull();
    expect(
      screen.getByTestId("board.square.d4").querySelector("span"),
    ).toBeNull();
  });

  it("commits a legal move and records it in the move list", async () => {
    const user = userEvent.setup();
    renderPlay();
    await user.click(await screen.findByTestId("board.square.e2"));
    await user.click(screen.getByTestId("board.square.e4"));

    // The move list shows the SAN for the played move.
    await waitFor(() => {
      expect(screen.getByTestId("moves.item.1")).toHaveTextContent("e4");
    });
    // The pawn left e2 and the status bar now reports black to move.
    expect(screen.getByTestId("board.square.e2")).toHaveAccessibleName(
      /empty/i,
    );
    expect(screen.getByTestId("game.status_bar")).toHaveTextContent(
      /black to move/i,
    );
  });

  it("does not move an opponent piece on the player's turn", async () => {
    const user = userEvent.setup();
    renderPlay();
    await user.click(await screen.findByTestId("board.square.e7"));
    expect(screen.getByTestId("board.square.e7")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByTestId("moves.empty_state")).toBeInTheDocument();
  });
});

describe("difficulty selector", () => {
  it("offers the eight accepted levels", async () => {
    renderPlay();
    const panel = await screen.findByTestId("difficulty.panel");
    for (const name of [
      "Beginner",
      "Casual",
      "Club",
      "Intermediate",
      "Advanced",
      "Expert",
      "Master",
      "Maximum",
    ]) {
      expect(within(panel).getByText(name)).toBeInTheDocument();
    }
  });

  it("changes the selected level when a different one is chosen", async () => {
    const user = userEvent.setup();
    renderPlay();
    const panel = await screen.findByTestId("difficulty.panel");
    const options = within(panel).getAllByRole("radio");
    expect(options.length).toBeGreaterThan(1);
    await user.click(options[options.length - 1]);
    expect(options[options.length - 1]).toBeChecked();
  });
});

describe("color selector", () => {
  it("offers White, Black, and Random", async () => {
    renderPlay();
    const panel = await screen.findByTestId("color.panel");
    expect(within(panel).getByText("White")).toBeInTheDocument();
    expect(within(panel).getByText("Black")).toBeInTheDocument();
    expect(within(panel).getByText("Random")).toBeInTheDocument();
  });
});
