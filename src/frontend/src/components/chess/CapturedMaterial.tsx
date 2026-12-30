/**
 * CapturedMaterial — the tray of pieces each side has captured, plus the
 * running material balance. Renders compact glyphs so the panel stays dense.
 */

import { ChessPiece } from "@/components/chess/ChessPiece";
import { PIECE_VALUES } from "@/lib/chess/fen";
import type { Color, PieceType } from "@/lib/chess/types";
import { cn } from "@/lib/utils";

interface CapturedMaterialProps {
  /** Pieces captured by the given color, in capture order. */
  captured: Record<Color, PieceType[]>;
  className?: string;
}

const ORDER: PieceType[] = ["q", "r", "b", "n", "p"];

function sortPieces(pieces: PieceType[]): PieceType[] {
  return [...pieces].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

function materialValue(pieces: PieceType[]): number {
  return pieces.reduce((total, piece) => total + PIECE_VALUES[piece], 0);
}

export function CapturedMaterial({
  captured,
  className,
}: CapturedMaterialProps) {
  const whiteValue = materialValue(captured.white);
  const blackValue = materialValue(captured.black);
  const diff = whiteValue - blackValue;

  return (
    <div
      className={cn("surface-engraved rounded-sm px-3 py-2", className)}
      data-ocid="captured.panel"
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label-eyebrow">Material</span>
        <span className="font-mono text-[0.6875rem] text-muted-foreground tabular">
          {diff === 0
            ? "level"
            : diff > 0
              ? `White +${diff}`
              : `Black +${-diff}`}
        </span>
      </div>
      <div className="space-y-1">
        <TrayRow color="white" pieces={captured.white} />
        <TrayRow color="black" pieces={captured.black} />
      </div>
    </div>
  );
}

function TrayRow({ color, pieces }: { color: Color; pieces: PieceType[] }) {
  const sorted = sortPieces(pieces);
  const seen = new Map<PieceType, number>();
  const keyed = sorted.map((piece) => {
    const occurrence = seen.get(piece) ?? 0;
    seen.set(piece, occurrence + 1);
    return { piece, key: `${color}-${piece}-${occurrence}` };
  });
  return (
    <div className="flex min-h-5 items-center gap-1">
      <span className="w-10 shrink-0 font-mono text-[0.625rem] uppercase text-muted-foreground">
        {color === "white" ? "Wht" : "Blk"}
      </span>
      {keyed.length === 0 ? (
        <span className="font-mono text-[0.625rem] text-muted-foreground/50">
          —
        </span>
      ) : (
        keyed.map(({ piece, key }) => (
          <span
            key={key}
            className="h-4 w-4 opacity-90"
            title={piece.toUpperCase()}
          >
            <ChessPiece color={color} type={piece} />
          </span>
        ))
      )}
    </div>
  );
}
