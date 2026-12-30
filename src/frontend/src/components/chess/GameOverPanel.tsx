/**
 * GameOverPanel — the end-of-game summary shown over the board. Announces the
 * result, the reason, and offers the recovery paths: play again, review the
 * moves, and copy the finished game out as PGN or FEN.
 */

import { Button } from "@/components/ui/button";
import { useProductUi } from "@/i18n/product-ui";
import type { Color, GameState } from "@/lib/chess/types";
import { cn } from "@/lib/utils";
import { Check, ClipboardCopy, RotateCcw, Swords } from "lucide-react";
import { useState } from "react";

interface GameOverPanelProps {
  state: GameState;
  playerColor: Color;
  onNewGame: () => void;
  onReview: () => void;
  /** PGN for the finished game, when available. */
  pgn?: string;
  className?: string;
}

function resultCopy(state: GameState, playerColor: Color) {
  const ui = useProductUi().play;
  if (state.status === "stalemate" || state.status === "draw") {
    const detail =
      state.drawReason === "stalemate"
        ? ui.stalemate
        : state.drawReason === "dead-position"
          ? (ui.deadPosition ??
            "Dead position — neither side can possibly checkmate.")
          : state.drawReason === "fivefold-repetition"
            ? (ui.fivefold ?? "Automatic draw by fivefold repetition.")
            : state.drawReason === "seventy-five-move"
              ? (ui.seventyFive ??
                "Automatic draw by the seventy-five-move rule.")
              : state.drawReason === "claimed-threefold"
                ? (ui.claimedThreefold ??
                  "Draw claimed by threefold repetition.")
                : state.drawReason === "claimed-fifty-move"
                  ? (ui.claimedFifty ?? "Draw claimed by the fifty-move rule.")
                  : ui.neither;
    return { headline: ui.draw, detail };
  }
  const winner = state.result === "white" ? ui.white : ui.black;
  const playerWon = state.result === playerColor;
  const reason =
    state.status === "resigned" ? ui.byResignation : ui.byCheckmate;
  return {
    headline: playerWon ? ui.victory : ui.defeat,
    detail: `${winner} ${ui.wins} ${reason}.`,
  };
}

export function GameOverPanel({
  state,
  playerColor,
  onNewGame,
  onReview,
  pgn,
  className,
}: GameOverPanelProps) {
  const ui = useProductUi().play;
  const { headline, detail } = resultCopy(state, playerColor);
  const [copied, setCopied] = useState<"pgn" | "fen" | null>(null);

  const copy = async (kind: "pgn" | "fen", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div
      className={cn(
        "surface-forged animate-stamp rounded-sm border-2 border-primary p-4",
        className,
      )}
      data-ocid="gameover.panel"
      role="alertdialog"
      aria-label={`${ui.gameOver}: ${headline}`}
    >
      <p className="label-eyebrow text-primary">{ui.gameOver}</p>
      <h3 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight">
        {headline}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={onNewGame}
          data-ocid="gameover.new_game_button"
          className="rounded-sm shadow-forged-sm uppercase tracking-wider"
        >
          <Swords aria-hidden="true" />
          {ui.playAgain}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onReview}
          data-ocid="gameover.review_button"
          className="rounded-sm uppercase tracking-wider"
        >
          <RotateCcw aria-hidden="true" />
          {ui.reviewMoves}
        </Button>
        {pgn ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void copy("pgn", pgn)}
            data-ocid="gameover.copy_pgn_button"
            className="rounded-sm uppercase tracking-wider"
          >
            {copied === "pgn" ? (
              <Check aria-hidden="true" />
            ) : (
              <ClipboardCopy aria-hidden="true" />
            )}
            {copied === "pgn" ? `PGN ${ui.copied}` : `${ui.copy} PGN`}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={() => void copy("fen", state.fen)}
          data-ocid="gameover.copy_fen_button"
          className="rounded-sm uppercase tracking-wider"
        >
          {copied === "fen" ? (
            <Check aria-hidden="true" />
          ) : (
            <ClipboardCopy aria-hidden="true" />
          )}
          {copied === "fen" ? `FEN ${ui.copied}` : `${ui.copy} FEN`}
        </Button>
      </div>
    </div>
  );
}
