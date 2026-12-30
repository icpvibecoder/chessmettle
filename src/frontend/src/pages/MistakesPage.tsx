import { PageLayout } from "@/components/layout/PageLayout";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { useMistakeLibrary } from "@/hooks/use-mistake-library";
import { useSeo } from "@/hooks/use-seo";
import {
  type StoredMistake,
  mistakePatternCounts,
} from "@/lib/training/mistake-library";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock3,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

export function MistakesPage() {
  useSeo({
    title: "Personal mistake library",
    description:
      "Private, device-local chess positions extracted from your own game reviews and scheduled for repeat practice.",
    path: "/training/mistakes",
    noindex: true,
  });
  const library = useMistakeLibrary();
  const [active, setActive] = useState<StoredMistake | null>(
    () => library.due[0] ?? library.items[0] ?? null,
  );
  const patterns = useMemo(
    () => mistakePatternCounts(library.items),
    [library.items],
  );
  const accuracy = library.items.reduce((sum, item) => sum + item.successes, 0);
  const attempts = library.items.reduce((sum, item) => sum + item.attempts, 0);

  return (
    <PageLayout
      eyebrow="Personal training"
      title="Mistake library"
      description="Every saved position came from your own Stockfish review. Revisit recurring errors until the right move becomes automatic. This page is private and excluded from search indexing."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Training", href: "/training" },
        { label: "Mistakes" },
      ]}
      width="wide"
      actions={
        <Link
          to="/training"
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
        >
          Today's training
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Saved positions</p>
          <p className="mt-2 font-display text-3xl font-bold">
            {library.items.length}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Due now</p>
          <p className="mt-2 font-display text-3xl font-bold">
            {library.due.length}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Practice accuracy</p>
          <p className="mt-2 font-display text-3xl font-bold">
            {attempts ? Math.round((accuracy / attempts) * 100) : 0}%
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Main pattern</p>
          <p className="mt-2 font-display text-lg font-bold uppercase">
            {patterns[0]?.label ?? "Still learning"}
          </p>
        </div>
      </div>

      {patterns.length > 0 ? (
        <section className="mt-6 surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold uppercase">
              Recurring patterns
            </h2>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {patterns.slice(0, 6).map((pattern) => (
              <div
                key={pattern.pattern}
                className="surface-engraved rounded-sm p-3"
              >
                <p className="font-display font-semibold uppercase">
                  {pattern.label}
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {pattern.count} occurrence{pattern.count === 1 ? "" : "s"}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {active ? (
        <section className="mt-6 surface-forged rounded-sm p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-eyebrow">Active drill</p>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase">
                {active.patternLabel}
              </h2>
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
                {active.explanation}
              </p>
            </div>
            <span className="rounded-sm border-2 border-border px-2 py-1 font-mono text-xs uppercase">
              {active.quality} · {Math.round(active.lossCp)}cp
            </span>
          </div>
          <PositionTrainer
            key={`${active.id}-${active.attempts}`}
            fen={active.fen}
            solution={[active.bestMove]}
            title={`${active.patternLabel} retry`}
            onAttempt={(solved) => {
              library.recordAttempt(active.id, solved);
            }}
          />
        </section>
      ) : (
        <section className="mt-6 surface-forged rounded-sm p-6 text-center">
          <CheckCircle2
            className="mx-auto h-8 w-8 text-primary"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-2xl font-bold uppercase">
            Library is empty
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Analyze a game. ChessMettle can save the critical positions as
            private training material on this device.
          </p>
          <Link
            to="/analysis"
            className="mt-4 inline-block font-mono text-xs uppercase text-primary underline"
          >
            Analyze a game
          </Link>
        </section>
      )}

      {library.items.length > 0 ? (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="label-eyebrow">Position archive</p>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase">
                Your mistakes
              </h2>
            </div>
          </div>
          <div className="space-y-3">
            {library.items.map((item) => {
              const due = Date.parse(item.nextReviewAt) <= Date.now();
              return (
                <article
                  key={item.id}
                  className="surface-engraved rounded-sm p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => setActive(item)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-semibold uppercase">
                          {item.patternLabel}
                        </span>
                        {due ? (
                          <span className="inline-flex items-center gap-1 rounded-sm border border-primary px-2 py-0.5 font-mono text-[0.625rem] uppercase text-primary">
                            <Clock3 className="h-3 w-3" /> Due
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Played {item.playedMove}; better{" "}
                        {item.bestMoveSan ?? item.bestMove}. Seen{" "}
                        {item.occurrences} time
                        {item.occurrences === 1 ? "" : "s"}.
                      </p>
                    </button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove ${item.patternLabel} position`}
                      onClick={() => {
                        library.remove(item.id);
                        if (active?.id === item.id) setActive(null);
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                  {item.openingName ? (
                    <p className="mt-2 font-mono text-[0.625rem] uppercase text-muted-foreground">
                      Opening: {item.openingName}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Mistakes are bounded to the latest 120 unique positions and stay on
            this device. The current cloud snapshot deliberately excludes the
            position library to keep sync small and predictable.
          </div>
        </section>
      ) : null}
    </PageLayout>
  );
}
