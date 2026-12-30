/**
 * ChessBoard — the interactive 8×8 board. It renders squares, pieces, legal
 * move hints, the last move, check, and selection state, and reports square
 * clicks upward. All rules live in the game controller; this component is a
 * pure view plus pointer/keyboard plumbing.
 */

import { BoardCoordinates } from "@/components/chess/BoardCoordinates";
import { ChessPiece } from "@/components/chess/ChessPiece";
import { allSquares, isLightSquare } from "@/lib/chess/fen";
import type { BoardState, Color, Square } from "@/lib/chess/types";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

interface ChessBoardProps {
  board: BoardState;
  orientation: Color;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  interactive: boolean;
  onSelectSquare: (square: Square) => void;
  className?: string;
}

export function ChessBoard({
  board,
  orientation,
  selected,
  legalTargets,
  lastMove,
  checkSquare,
  interactive,
  onSelectSquare,
  className,
}: ChessBoardProps) {
  const squares = useMemo(() => {
    const ordered = allSquares();
    return orientation === "white" ? ordered : [...ordered].reverse();
  }, [orientation]);

  const targetSet = useMemo(() => new Set(legalTargets), [legalTargets]);

  const rows = useMemo(() => {
    const result: Square[][] = [];
    for (let i = 0; i < squares.length; i += 8) {
      result.push(squares.slice(i, i + 8));
    }
    return result;
  }, [squares]);

  return (
    <div className={cn("relative", className)}>
      <table
        className="surface-forged relative grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-sm border-collapse"
        aria-label="Chess board"
        data-ocid="board.canvas"
      >
        <tbody className="contents">
          {rows.map((row) => (
            <tr key={row[0]} className="contents">
              {row.map((square) => {
                const piece = board[square];
                const light = isLightSquare(square);
                const isSelected = selected === square;
                const isTarget = targetSet.has(square);
                const isCapture = isTarget && Boolean(piece);
                const isLast =
                  lastMove?.from === square || lastMove?.to === square;
                const isCheck = checkSquare === square;

                return (
                  <td key={square} className="contents">
                    <button
                      type="button"
                      aria-label={`${square}${piece ? `, ${piece.color} ${piece.type}` : ", empty"}`}
                      aria-pressed={isSelected}
                      disabled={!interactive}
                      onClick={() => onSelectSquare(square)}
                      data-ocid={`board.square.${square}`}
                      className={cn(
                        "relative flex h-full min-h-0 w-full min-w-0 items-center justify-center p-0 transition-snap",
                        light ? "board-light" : "board-dark",
                        interactive && "cursor-pointer hover:brightness-110",
                        !interactive && "cursor-default",
                        isLast &&
                          "after:absolute after:inset-0 after:bg-primary/25",
                        isSelected && "ring-2 ring-inset ring-primary",
                        isCheck &&
                          "bg-destructive/70 [&>svg]:drop-shadow-[0_0_6px_oklch(var(--destructive))]",
                      )}
                    >
                      {piece ? (
                        <span className="relative z-10 h-[78%] w-[78%]">
                          <ChessPiece color={piece.color} type={piece.type} />
                        </span>
                      ) : null}

                      {isTarget && !isCapture ? (
                        <span
                          aria-hidden="true"
                          className="absolute z-20 h-[22%] w-[22%] rounded-full bg-primary/70"
                        />
                      ) : null}

                      {isCapture ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-[6%] z-20 rounded-full border-[3px] border-primary/80"
                        />
                      ) : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <BoardCoordinates orientation={orientation} />
    </div>
  );
}
