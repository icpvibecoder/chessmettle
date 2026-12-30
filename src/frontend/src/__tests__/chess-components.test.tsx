/**
 * Chess component contract coverage.
 *
 * These render the presentational chess components directly with typed props to
 * pin the accepted UI contracts: the promotion picker offers all four pieces
 * and reports the choice, the status bar surfaces check and the local-engine
 * fallback notice, and the game-over panel announces checkmate, stalemate, and
 * resignation outcomes. No engine or router is involved.
 */

import { GameOverPanel } from "@/components/chess/GameOverPanel";
import { GameStatusBar } from "@/components/chess/GameStatusBar";
import { PromotionDialog } from "@/components/chess/PromotionDialog";
import { createInitialState } from "@/lib/chess/game-controller";
import type { GameState } from "@/lib/chess/types";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

function stateFrom(fen: string): GameState {
  return createInitialState(fen);
}

describe("PromotionDialog", () => {
  it("offers all four promotion pieces", () => {
    render(
      <PromotionDialog
        choice={{ from: "a7", to: "a8", color: "white" }}
        onChoose={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByTestId("promotion.q_button")).toBeInTheDocument();
    expect(screen.getByTestId("promotion.r_button")).toBeInTheDocument();
    expect(screen.getByTestId("promotion.b_button")).toBeInTheDocument();
    expect(screen.getByTestId("promotion.n_button")).toBeInTheDocument();
  });

  it("reports the chosen piece", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(
      <PromotionDialog
        choice={{ from: "a7", to: "a8", color: "white" }}
        onChoose={onChoose}
        onCancel={() => {}}
      />,
    );
    await user.click(screen.getByTestId("promotion.n_button"));
    expect(onChoose).toHaveBeenCalledWith("n");
  });

  it("stays closed when there is no pending promotion", () => {
    render(
      <PromotionDialog choice={null} onChoose={() => {}} onCancel={() => {}} />,
    );
    expect(screen.queryByTestId("promotion.dialog")).not.toBeInTheDocument();
  });
});

describe("GameStatusBar", () => {
  it("announces whose turn it is", () => {
    render(
      <GameStatusBar
        state={stateFrom("4k3/8/8/8/8/8/8/R3K3 w - - 0 1")}
        turn="white"
        isThinking={false}
        usingFallback={false}
      />,
    );
    expect(screen.getByTestId("game.status_bar")).toHaveTextContent(
      /white to move/i,
    );
  });

  it("surfaces a check indicator", () => {
    render(
      <GameStatusBar
        state={stateFrom("R3k3/8/8/8/8/8/8/4K3 b - - 0 1")}
        turn="black"
        isThinking={false}
        usingFallback={false}
      />,
    );
    expect(screen.getByTestId("game.status_bar")).toHaveTextContent(/check/i);
  });

  it("shows the local-engine fallback notice instead of a broken board", () => {
    render(
      <GameStatusBar
        state={stateFrom("4k3/8/8/8/8/8/8/4K3 w - - 0 1")}
        turn="white"
        isThinking={false}
        usingFallback
      />,
    );
    expect(screen.getByTestId("engine.fallback_notice")).toHaveTextContent(
      /local engine/i,
    );
  });

  it("announces checkmate with the winner", () => {
    render(
      <GameStatusBar
        state={stateFrom(
          "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3",
        )}
        turn="white"
        isThinking={false}
        usingFallback={false}
      />,
    );
    expect(screen.getByTestId("game.status_bar")).toHaveTextContent(
      /checkmate — black wins/i,
    );
  });
});

describe("GameOverPanel", () => {
  it("announces a checkmate victory for the player", () => {
    render(
      <GameOverPanel
        state={stateFrom(
          "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3",
        )}
        playerColor="black"
        onNewGame={() => {}}
        onReview={() => {}}
      />,
    );
    expect(screen.getByTestId("gameover.panel")).toHaveTextContent(/victory/i);
    expect(screen.getByTestId("gameover.panel")).toHaveTextContent(
      /by checkmate/i,
    );
  });

  it("announces a stalemate draw", () => {
    render(
      <GameOverPanel
        state={stateFrom("k7/2Q5/2K5/8/8/8/8/8 b - - 0 1")}
        playerColor="white"
        onNewGame={() => {}}
        onReview={() => {}}
      />,
    );
    expect(screen.getByTestId("gameover.panel")).toHaveTextContent(/draw/i);
  });

  it("announces a resignation defeat", () => {
    const resigned: GameState = {
      ...stateFrom("4k3/8/8/8/8/8/8/4K3 w - - 0 1"),
      status: "resigned",
      result: "black",
    };
    render(
      <GameOverPanel
        state={resigned}
        playerColor="white"
        onNewGame={() => {}}
        onReview={() => {}}
      />,
    );
    expect(screen.getByTestId("gameover.panel")).toHaveTextContent(/defeat/i);
    expect(screen.getByTestId("gameover.panel")).toHaveTextContent(
      /by resignation/i,
    );
  });
});
