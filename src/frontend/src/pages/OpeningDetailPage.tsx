import { EditorialTrustBlock } from "@/components/editorial/EditorialTrustBlock";
import { PageLayout } from "@/components/layout/PageLayout";
import { ProductFunnelCta } from "@/components/marketing/ProductFunnelCta";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { variationsForOpening } from "@/data/opening-variations";
import { getOpening } from "@/data/openings";
import { getOpeningWorkedLesson } from "@/data/phase7-opening-lessons";
import { useRepertoire } from "@/hooks/use-repertoire";
import { useSeo } from "@/hooks/use-seo";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import { START_FEN } from "@/lib/chess/fen";
import type { Color } from "@/lib/chess/types";
import { entryForLine } from "@/lib/repertoire/repertoire";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";
import { BookMarked, Plus } from "lucide-react";
import { useState } from "react";

export function OpeningDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const opening = getOpening(slug);
  const deepVariations = variationsForOpening(slug);
  const workedLesson = getOpeningWorkedLesson(slug);
  const repertoire = useRepertoire();
  const [practiceColor, setPracticeColor] = useState<Color>("white");
  const { recordOpening } = useTrainingProgress();

  useSeo(
    {
      title: opening
        ? `${opening.name}: moves, plans and trainer`
        : "Opening not found",
      description: opening?.summary ?? "This opening guide does not exist.",
      path: `/openings/${slug}`,
      noindex: !opening,
      type: "article",
    },
    opening
      ? [
          webPageNode({
            path: `/openings/${opening.slug}`,
            name: opening.name,
            description: opening.summary,
          }),
          articleNode({
            path: `/openings/${opening.slug}`,
            headline: opening.name,
            description: opening.summary,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Openings", href: "/openings" },
            { label: opening.name, href: `/openings/${opening.slug}` },
          ]),
        ]
      : [],
  );

  if (!opening) {
    return (
      <PageLayout
        title="Opening not found"
        description="The requested opening is not in the ChessMettle opening set."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Openings", href: "/openings" },
          { label: "Not found" },
        ]}
      >
        <Link to="/openings" className="text-primary underline">
          Return to openings
        </Link>
      </PageLayout>
    );
  }

  const mainForWhite = entryForLine(opening, opening.mainLine, "white", "main");
  const mainForBlack = entryForLine(opening, opening.mainLine, "black", "main");
  const hasWhite = repertoire.entries.some(
    (entry) => entry.id === mainForWhite.id,
  );
  const hasBlack = repertoire.entries.some(
    (entry) => entry.id === mainForBlack.id,
  );

  return (
    <PageLayout
      eyebrow={opening.eco}
      title={opening.name}
      description={opening.summary}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Openings", href: "/openings" },
        { label: opening.name },
      ]}
      width="wide"
      actions={
        <Link
          to="/openings/repertoire"
          className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
        >
          <BookMarked className="h-4 w-4" /> My repertoire
        </Link>
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="surface-engraved rounded-sm p-5">
          <p className="label-eyebrow">White's work</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {opening.plansWhite.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </section>
        <section className="surface-engraved rounded-sm p-5">
          <p className="label-eyebrow">Black's work</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {opening.plansBlack.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </section>
        <section className="surface-engraved rounded-sm p-5">
          <p className="label-eyebrow">Motifs</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {opening.motifs.map((item) => (
              <span
                key={item}
                className="rounded-sm border border-border px-2 py-1 font-mono text-xs"
              >
                {item}
              </span>
            ))}
          </div>
        </section>
      </div>

      {workedLesson ? (
        <section className="mt-6 surface-engraved rounded-sm p-5">
          <p className="label-eyebrow">Move-by-move checkpoint</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Understand the line before drilling it
          </h2>
          <ol className="mt-4 space-y-4">
            {workedLesson.checkpoints.map((step) => (
              <li key={step.moves} className="border-l-2 border-primary pl-4">
                <p className="font-mono text-sm font-semibold">{step.moves}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {step.explanation}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            <strong className="text-foreground">Common mistake:</strong>{" "}
            {workedLesson.mistake}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            <strong className="text-foreground">Exercise:</strong>{" "}
            {workedLesson.exercise}
          </p>
        </section>
      ) : null}

      <section className="mt-6 surface-forged rounded-sm p-5">
        <p className="label-eyebrow">Repertoire builder</p>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase">
          Save the main line by side
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Repertoire entries are private training choices. White and Black are
          tracked separately so ChessMettle can later detect when your own move
          leaves a chosen line.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant={hasWhite ? "secondary" : "default"}
            disabled={hasWhite}
            onClick={() => repertoire.upsert(mainForWhite)}
          >
            <Plus className="h-4 w-4" />{" "}
            {hasWhite ? "White line saved" : "Add for White"}
          </Button>
          <Button
            type="button"
            variant={hasBlack ? "secondary" : "outline"}
            disabled={hasBlack}
            onClick={() => repertoire.upsert(mainForBlack)}
          >
            <Plus className="h-4 w-4" />{" "}
            {hasBlack ? "Black line saved" : "Add for Black"}
          </Button>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label-eyebrow">Interactive trainer</p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              {opening.mainLine.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {opening.mainLine.note}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={practiceColor === "white" ? "default" : "outline"}
              onClick={() => setPracticeColor("white")}
            >
              As White
            </Button>
            <Button
              type="button"
              variant={practiceColor === "black" ? "default" : "outline"}
              onClick={() => setPracticeColor("black")}
            >
              As Black
            </Button>
          </div>
        </div>
        <PositionTrainer
          key={`${opening.slug}-${practiceColor}`}
          fen={START_FEN}
          solution={opening.mainLine.moves}
          userColor={practiceColor}
          orientation={practiceColor}
          title={`${opening.name} main line`}
          onAttempt={(solved) => recordOpening(opening.slug, solved)}
        />
      </section>

      <section className="mt-8">
        <p className="label-eyebrow">Variation guides</p>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase">
          Study this opening one branch at a time
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {deepVariations.map((variation) => (
            <Link
              key={variation.slug}
              to="/openings/$slug/$variation"
              params={{ slug: opening.slug, variation: variation.slug }}
              className="surface-engraved rounded-sm p-4 hover:border-primary"
            >
              <p className="font-display font-semibold uppercase">
                {variation.name}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {variation.summary}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="surface-forged rounded-sm p-5">
          <p className="label-eyebrow">Common mistakes</p>
          <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
            {opening.mistakes.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
        <div className="surface-forged rounded-sm p-5">
          <p className="label-eyebrow">Key variations</p>
          {opening.variations.map((line) => (
            <div key={line.name} className="mt-3 border-t border-border pt-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display font-semibold uppercase">
                    {line.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {line.note}
                  </p>
                </div>
                <div className="flex gap-2">
                  {(["white", "black"] as const).map((color) => {
                    const entry = entryForLine(
                      opening,
                      line,
                      color,
                      "variation",
                    );
                    const saved = repertoire.entries.some(
                      (item) => item.id === entry.id,
                    );
                    return (
                      <Button
                        key={color}
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={saved}
                        onClick={() => repertoire.upsert(entry)}
                      >
                        {saved ? `${color} saved` : `+ ${color}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                {line.moves.join(" ")}
              </p>
            </div>
          ))}
        </div>
      </section>

      <EditorialTrustBlock />

      <ProductFunnelCta
        eyebrow="Take the opening into your own games"
        title="Analyze this opening in context"
        body="Import a game or position and let ChessMettle connect the opening to Stockfish review, repertoire evidence and your longer-term player model."
        label="Analyze this opening"
        to="/analysis"
        source="opening-detail"
      />
    </PageLayout>
  );
}
