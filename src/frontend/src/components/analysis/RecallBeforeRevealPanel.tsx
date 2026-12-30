import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CriticalMomentTag } from "@/lib/intelligence/subjective-evidence";
import { Brain, Clock3, EyeOff } from "lucide-react";

export interface PreRevealDraft {
  whereGameChanged: string;
  worriedMove: string;
  uncertainty: string;
  alternativesConsidered: string;
  intendedPlan: string;
  criticalNote: string;
  tags: CriticalMomentTag[];
}

const TAGS: { id: CriticalMomentTag; label: string }[] = [
  { id: "unsure", label: "Unsure" },
  { id: "surprised", label: "Surprised" },
  { id: "calculated-deeply", label: "Calculated deeply" },
  { id: "intuitive-move", label: "Intuitive move" },
  { id: "forgot-preparation", label: "Forgot preparation" },
  { id: "couldnt-find-plan", label: "Couldn't find plan" },
  { id: "time-pressure", label: "Time pressure" },
];

export const EMPTY_PRE_REVEAL_DRAFT: PreRevealDraft = {
  whereGameChanged: "",
  worriedMove: "",
  uncertainty: "",
  alternativesConsidered: "",
  intendedPlan: "",
  criticalNote: "",
  tags: [],
};

export function RecallBeforeRevealPanel({
  value,
  onChange,
  locked,
}: {
  value: PreRevealDraft;
  onChange: (next: PreRevealDraft) => void;
  locked: boolean;
}) {
  const update = (patch: Partial<PreRevealDraft>) =>
    onChange({ ...value, ...patch });
  const toggle = (tag: CriticalMomentTag) =>
    update({
      tags: value.tags.includes(tag)
        ? value.tags.filter((item) => item !== tag)
        : [...value.tags, tag],
    });
  return (
    <section className="mt-4 border-t-2 border-border pt-4">
      <div className="flex items-start gap-2">
        <EyeOff className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
        <div>
          <p className="label-eyebrow">Recall Before Reveal</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Optional. Capture what you thought{" "}
            <strong className="text-foreground">before</strong> Stockfish
            changes your memory of the game. Once analysis starts, this snapshot
            is treated as pre-engine evidence.
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-3">
        <Textarea
          disabled={locked}
          value={value.whereGameChanged}
          onChange={(event) => update({ whereGameChanged: event.target.value })}
          placeholder="Where did the game change?"
          aria-label="Where did the game change?"
          maxLength={600}
        />
        <Textarea
          disabled={locked}
          value={value.worriedMove}
          onChange={(event) => update({ worriedMove: event.target.value })}
          placeholder="Which move worried you, and why?"
          aria-label="Which move worried you?"
          maxLength={600}
        />
        <Textarea
          disabled={locked}
          value={value.uncertainty}
          onChange={(event) => update({ uncertainty: event.target.value })}
          placeholder="Where were you unsure?"
          aria-label="Where were you unsure?"
          maxLength={600}
        />
        <Textarea
          disabled={locked}
          value={value.alternativesConsidered}
          onChange={(event) =>
            update({ alternativesConsidered: event.target.value })
          }
          placeholder="What alternatives did you consider?"
          aria-label="Alternatives considered"
          maxLength={600}
        />
        <Textarea
          disabled={locked}
          value={value.intendedPlan}
          onChange={(event) => update({ intendedPlan: event.target.value })}
          placeholder="What plan were you following?"
          aria-label="Intended plan"
          maxLength={600}
        />
      </div>
      <div className="mt-3">
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="label-eyebrow">Critical-moment memory</p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <Button
              key={tag.id}
              type="button"
              size="sm"
              variant={value.tags.includes(tag.id) ? "default" : "outline"}
              disabled={locked}
              onClick={() => toggle(tag.id)}
            >
              {tag.label}
            </Button>
          ))}
        </div>
        <Textarea
          className="mt-2"
          disabled={locked}
          value={value.criticalNote}
          onChange={(event) => update({ criticalNote: event.target.value })}
          placeholder="Optional note about the moment you most want to revisit."
          aria-label="Critical moment note"
          maxLength={800}
        />
      </div>
      {locked ? (
        <output
          className="mt-3 flex items-center gap-2 text-xs text-primary"
          aria-live="polite"
        >
          <Brain className="h-4 w-4" aria-hidden="true" /> Pre-engine recall
          snapshot captured. Engine analysis cannot overwrite it.
        </output>
      ) : null}
    </section>
  );
}
