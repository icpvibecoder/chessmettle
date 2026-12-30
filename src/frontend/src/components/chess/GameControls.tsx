/**
 * GameControls — the primary action row beneath the board: new game, undo,
 * resign, and the sound toggle. One primary action per section; the rest are
 * secondary or outline.
 */

import { Button } from "@/components/ui/button";
import { useProductUi } from "@/i18n/product-ui";
import { cn } from "@/lib/utils";
import {
  Flag,
  Handshake,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
} from "lucide-react";

interface GameControlsProps {
  onNewGame: () => void;
  onUndo: () => void;
  onResign: () => void;
  onClaimDraw?: () => void;
  claimDrawLabel?: string;
  onToggleSound: () => void;
  soundEnabled: boolean;
  canUndo: boolean;
  canResign: boolean;
  canClaimDraw?: boolean;
  className?: string;
}

export function GameControls({
  onNewGame,
  onUndo,
  onResign,
  onClaimDraw,
  claimDrawLabel,
  onToggleSound,
  soundEnabled,
  canUndo,
  canResign,
  canClaimDraw = false,
  className,
}: GameControlsProps) {
  const ui = useProductUi().play;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button
        type="button"
        onClick={onNewGame}
        data-ocid="game.new_game_button"
        className="rounded-sm shadow-forged-sm uppercase tracking-wider"
      >
        <Swords aria-hidden="true" />
        {ui.newGame}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onUndo}
        disabled={!canUndo}
        data-ocid="game.undo_button"
        className="rounded-sm uppercase tracking-wider"
      >
        <RotateCcw aria-hidden="true" />
        {ui.undo}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onResign}
        disabled={!canResign}
        data-ocid="game.resign_button"
        className="rounded-sm uppercase tracking-wider"
      >
        <Flag aria-hidden="true" />
        {ui.resign}
      </Button>
      {onClaimDraw ? (
        <Button
          type="button"
          variant="outline"
          onClick={onClaimDraw}
          disabled={!canClaimDraw}
          data-ocid="game.claim_draw_button"
          className="rounded-sm uppercase tracking-wider"
        >
          <Handshake aria-hidden="true" />
          {claimDrawLabel ?? "Claim draw"}
        </Button>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onToggleSound}
        aria-label={soundEnabled ? ui.mute : ui.unmute}
        aria-pressed={soundEnabled}
        data-ocid="game.sound_toggle"
        className="rounded-sm"
      >
        {soundEnabled ? (
          <Volume2 aria-hidden="true" />
        ) : (
          <VolumeX aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
