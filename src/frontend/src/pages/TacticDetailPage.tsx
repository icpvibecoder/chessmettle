import { ChessBoard } from "@/components/chess/ChessBoard";
import { PageLayout } from "@/components/layout/PageLayout";
import { ProductFunnelCta } from "@/components/marketing/ProductFunnelCta";
import { Button } from "@/components/ui/button";
import { TACTICS, getTactic } from "@/data/tactics";
import { useSeo } from "@/hooks/use-seo";
import { createInitialState } from "@/lib/chess/game-controller";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";

export function TacticDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const tactic = getTactic(slug);
  const [revealed, setRevealed] = useState(false);
  useSeo(
    {
      title: tactic
        ? `${tactic.title}: pattern, example and training`
        : "Tactic not found",
      description: tactic?.description ?? "This tactical guide does not exist.",
      path: `/tactics/${slug}`,
      noindex: !tactic,
      type: "article",
    },
    tactic
      ? [
          webPageNode({
            path: `/tactics/${tactic.slug}`,
            name: tactic.title,
            description: tactic.description,
          }),
          articleNode({
            path: `/tactics/${tactic.slug}`,
            headline: tactic.title,
            description: tactic.description,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Tactics", href: "/tactics" },
            { label: tactic.title, href: `/tactics/${tactic.slug}` },
          ]),
        ]
      : [],
  );
  if (!tactic)
    return (
      <PageLayout
        title="Tactic not found"
        description="The requested tactical pattern is not published."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tactics", href: "/tactics" },
          { label: "Not found" },
        ]}
      >
        <Link to="/tactics" className="text-primary underline">
          Return to tactics
        </Link>
      </PageLayout>
    );
  const state = createInitialState(tactic.exampleFen);
  const related = TACTICS.filter((item) => item.slug !== tactic.slug).slice(
    0,
    3,
  );
  return (
    <PageLayout
      eyebrow="Tactical pattern"
      title={tactic.title}
      description={tactic.description}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Tactics", href: "/tactics" },
        { label: tactic.title },
      ]}
      width="wide"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,31rem)_1fr]">
        <div>
          <ChessBoard
            board={state.board}
            orientation="white"
            selected={null}
            legalTargets={[]}
            lastMove={null}
            checkSquare={state.checkSquare}
            interactive={false}
            onSelectSquare={() => {}}
          />
          <div className="surface-forged mt-3 rounded-sm p-4">
            <p className="label-eyebrow">Recognition drill</p>
            <p className="mt-2 text-sm leading-6">
              {revealed
                ? tactic.exampleCaption
                : "Study the geometry before revealing the pattern note. Name the forcing targets, defenders and escape squares you see."}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3"
              onClick={() => setRevealed((v) => !v)}
            >
              {revealed ? "Hide note" : "Reveal pattern note"}
            </Button>
          </div>
        </div>
        <div className="space-y-5">
          <section>
            <h2 className="font-display text-xl font-bold uppercase">
              How to recognize it
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {tactic.recognition}
            </p>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold uppercase">
              Why it works
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {tactic.whyItWorks}
            </p>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold uppercase">
              How to defend
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {tactic.defense}
            </p>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold uppercase">
              Common calculation errors
            </h2>
            <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
              {tactic.mistakes.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </section>
          <div className="flex flex-wrap gap-2">
            {tactic.relatedLearn.map((learn) => (
              <Link
                key={learn}
                to="/learn/$slug"
                params={{ slug: learn }}
                className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
              >
                Related lesson
              </Link>
            ))}
            <Link
              to="/puzzles"
              className="rounded-sm bg-primary px-3 py-2 font-mono text-xs font-semibold uppercase text-primary-foreground"
            >
              Practice puzzles
            </Link>
          </div>
        </div>
      </div>
      <section className="mt-9 border-t-2 border-border pt-6">
        <h2 className="font-display text-xl font-bold uppercase">
          Related tactical patterns
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {related.map((item) => (
            <Link
              key={item.slug}
              to="/tactics/$slug"
              params={{ slug: item.slug }}
              className="surface-engraved rounded-sm p-4 hover:border-primary"
            >
              <strong className="font-display uppercase">{item.title}</strong>
              <p className="mt-2 text-sm text-muted-foreground">
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <ProductFunnelCta
        eyebrow="Profile the process, not just the answer"
        title="Profile your calculation"
        body="Use ChessMettle training to connect tactical misses with candidate generation, calculation traces and recurring decision patterns."
        label="Profile your calculation"
        to="/training"
        source="tactic-detail"
      />
    </PageLayout>
  );
}
