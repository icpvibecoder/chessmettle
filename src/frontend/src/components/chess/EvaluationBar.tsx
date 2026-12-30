/**
 * EvaluationBar — a vertical advantage gauge beside the board. The fill height
 * tracks the engine's centipawn score; the numeric readout uses monospace so
 * values stay aligned as they change.
 */

import { evaluationToFraction } from "@/lib/chess/stockfish-adapter";
import type { Color, EngineEvaluation } from "@/lib/chess/types";
import { cn } from "@/lib/utils";

interface EvaluationBarProps {
  evaluation: EngineEvaluation | null;
  label: string;
  /**
   * The side the score is reported from. Stockfish returns centipawns from the
   * side-to-move perspective, so a Black-relative score must be negated before
   * it can be drawn as a White-advantage fraction.
   */
  sideToMove?: Color;
  className?: string;
}

export function EvaluationBar({
  evaluation,
  label,
  sideToMove = "white",
  className,
}: EvaluationBarProps) {
  const whiteScore = evaluation
    ? sideToMove === "white"
      ? evaluation.scoreCp
      : -evaluation.scoreCp
    : 0;
  const fraction = evaluation ? evaluationToFraction(whiteScore) : 0.5;
  const whitePercent = Math.round(fraction * 100);
  const depth = evaluation?.depth ?? 0;
  const leader =
    whitePercent > 50 ? "White" : whitePercent < 50 ? "Black" : "Neither side";

  return (
    <div
      className={cn("surface-engraved flex flex-col rounded-sm p-2", className)}
      data-ocid="evaluation.panel"
    >
      <span className="label-eyebrow mb-2 text-center">Eval</span>
      <div className="relative min-h-24 flex-1 overflow-hidden rounded-sm border-2 border-border bg-[oklch(var(--board-edge))]">
        <meter
          className="absolute inset-0 h-full w-full appearance-none opacity-0"
          min={0}
          max={100}
          value={whitePercent}
          aria-label="Engine evaluation"
          aria-valuetext={`${label}, ${leader} ahead`}
        />
        <div
          className="absolute inset-x-0 bottom-0 bg-[oklch(var(--board-light))] transition-smooth"
          style={{ height: `${whitePercent}%` }}
        />
        <div className="absolute inset-x-0 top-1/2 h-px bg-primary/60" />
      </div>
      <div className="mt-2 text-center">
        <p
          className="font-mono text-sm font-semibold text-foreground tabular"
          data-ocid="evaluation.value"
        >
          {label}
        </p>
        <p className="font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
          Depth {depth}
        </p>
      </div>
    </div>
  );
}
