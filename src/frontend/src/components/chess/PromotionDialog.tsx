/**
 * PromotionDialog — the piece picker shown when a pawn reaches the last rank.
 * Uses the shadcn Dialog primitive with focus trapping, Escape-to-close, and
 * an explicit cancel path.
 */

import { ChessPiece } from "@/components/chess/ChessPiece";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PIECE_NAMES } from "@/lib/chess/fen";
import type { Color, PieceType, PromotionChoice } from "@/lib/chess/types";

const PROMOTION_PIECES: PieceType[] = ["q", "r", "b", "n"];

interface PromotionDialogProps {
  choice: PromotionChoice | null;
  onChoose: (piece: PieceType) => void;
  onCancel: () => void;
}

export function PromotionDialog({
  choice,
  onChoose,
  onCancel,
}: PromotionDialogProps) {
  const color: Color = choice?.color ?? "white";

  return (
    <Dialog open={Boolean(choice)} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        className="surface-forged max-w-sm rounded-sm border-2"
        data-ocid="promotion.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg uppercase tracking-wide">
            Promote pawn
          </DialogTitle>
          <DialogDescription>
            Choose the piece your pawn becomes on{" "}
            {choice?.to ?? "the last rank"}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-4 gap-2">
          {PROMOTION_PIECES.map((piece) => (
            <button
              key={piece}
              type="button"
              onClick={() => onChoose(piece)}
              data-ocid={`promotion.${piece}_button`}
              className="surface-engraved flex aspect-square items-center justify-center rounded-sm p-2 transition-snap hover:border-primary hover:bg-primary/10"
              aria-label={`Promote to ${PIECE_NAMES[piece]}`}
            >
              <span className="h-10 w-10">
                <ChessPiece color={color} type={piece} />
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          data-ocid="promotion.cancel_button"
          className="label-eyebrow self-start transition-snap hover:text-foreground"
        >
          Cancel
        </button>
      </DialogContent>
    </Dialog>
  );
}
