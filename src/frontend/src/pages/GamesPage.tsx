import { PageLayout } from "@/components/layout/PageLayout";
import { INSTRUCTIVE_GAMES } from "@/data/instructive-games";
import { useSeo } from "@/hooks/use-seo";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function GamesPage() {
  useSeo({
    title: "Instructive chess game studies",
    description:
      "Replay concise ChessMettle model games and mating patterns with original explanations of the decisions worth remembering.",
    path: "/games",
  });
  return (
    <PageLayout
      eyebrow="Game archive"
      title="Study games with a purpose"
      description="ChessMettle keeps this archive selective. Each model exists to teach an opening plan, tactical pattern or decision you can reuse at the board."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Games" }]}
      width="wide"
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {INSTRUCTIVE_GAMES.map((game) => (
          <article
            key={game.slug}
            className="surface-engraved flex flex-col rounded-sm p-5"
          >
            <p className="label-eyebrow">
              {game.kind === "pattern" ? "Pattern" : "Model game"}
            </p>
            <h2 className="mt-2 font-display text-xl font-bold uppercase">
              {game.title}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
              {game.description}
            </p>
            <Link
              to="/games/$slug"
              params={{ slug: game.slug }}
              className="mt-5 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-primary"
            >
              Replay study <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
      <section className="mt-10 border-t-2 border-border pt-7">
        <h2 className="font-display text-2xl font-bold uppercase">
          How to use the archive
        </h2>
        <p className="mt-2 max-w-3xl leading-7 text-muted-foreground">
          Pause before the important move, choose your own continuation, then
          compare the model. For your own games, paste the full PGN into
          analysis and turn the biggest mistake into a training position.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/analysis"
            className="rounded-sm bg-primary px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground"
          >
            Analyze a PGN
          </Link>
          <Link
            to="/openings"
            className="rounded-sm border-2 border-border px-4 py-2 font-mono text-xs uppercase tracking-wider"
          >
            Study openings
          </Link>
        </div>
      </section>
    </PageLayout>
  );
}
