/**
 * DifficultySelector — the engine strength picker. Renders the level ladder as
 * a segmented control with the Elo and character of each level visible.
 */

import { useProductUi } from "@/i18n/product-ui";
import type { EngineLevel } from "@/lib/chess/types";
import { cn } from "@/lib/utils";

interface DifficultySelectorProps {
  levels: EngineLevel[];
  value: string;
  onChange: (levelId: string) => void;
  disabled?: boolean;
  className?: string;
}

export function DifficultySelector({
  levels,
  value,
  onChange,
  disabled = false,
  className,
}: DifficultySelectorProps) {
  const active = levels.find((level) => level.id === value) ?? levels[0];
  const ui = useProductUi().play;

  return (
    <div
      className={cn("surface-engraved rounded-sm p-3", className)}
      data-ocid="difficulty.panel"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="label-eyebrow">{ui.opponent}</span>
        <span className="font-mono text-[0.6875rem] text-muted-foreground tabular">
          {active.fullStrength
            ? ui.fullStrength
            : `~${active.elo} ${ui.target}`}
        </span>
      </div>
      <fieldset
        className="grid grid-cols-4 gap-1"
        aria-label={ui.difficulty}
        disabled={disabled}
      >
        {levels.map((level) => {
          const selected = level.id === value;
          return (
            <label
              key={level.id}
              data-ocid={`difficulty.${level.id}_button`}
              className={cn(
                "cursor-pointer rounded-sm border-2 px-1 py-2 text-center font-mono text-[0.625rem] uppercase tracking-wider transition-snap",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-secondary-foreground hover:border-primary/60",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="radio"
                name="engine-difficulty"
                value={level.id}
                checked={selected}
                disabled={disabled}
                onChange={() => onChange(level.id)}
                className="sr-only"
              />
              {level.name.split(" ")[0]}
            </label>
          );
        })}
      </fieldset>
      <p className="mt-2 text-xs text-muted-foreground">
        {active.description} {ui.strengthNote}
      </p>
    </div>
  );
}
