import { PageLayout } from "@/components/layout/PageLayout";
import { ENDGAME_CONCEPTS } from "@/data/endgame-concepts";
import { ENDGAMES } from "@/data/endgames";
import { useSeo } from "@/hooks/use-seo";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Crown } from "lucide-react";

export function EndgamesPage() {
  useSeo({
    title: "Chess endgames and interactive practice",
    description:
      "Practice essential king, pawn, rook and queen endings with interactive positions and concise principles.",
    path: "/endgames",
  });
  return (
    <PageLayout
      eyebrow="Endgame training"
      title="Chess endgames"
      description="Endgames reward exact technique. Start with the position, learn the principle, then make the first move yourself."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Endgames" }]}
      width="wide"
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ENDGAMES.map((item) => (
          <article key={item.slug} className="surface-engraved rounded-sm p-5">
            <Crown className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-display text-lg font-bold uppercase">
              {item.name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
            <Link
              to="/endgames/$slug"
              params={{ slug: item.slug }}
              className="mt-4 inline-flex items-center gap-2 font-mono text-xs uppercase text-primary hover:underline"
            >
              Practice <ChevronRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
      <section className="mt-10 border-t-2 border-border pt-7">
        <p className="label-eyebrow">Endgame encyclopedia</p>
        <h2 className="mt-2 font-display text-2xl font-bold uppercase">
          Concepts beyond the drill board
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">
          Recognize the ideas that connect many different endings: opposition,
          triangulation, rook activity, passed-pawn technique and defensive
          drawing mechanisms.
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ENDGAME_CONCEPTS.map((item) => (
            <Link
              key={item.slug}
              to="/endgames/concepts/$concept"
              params={{ concept: item.slug }}
              className="surface-engraved rounded-sm p-4 hover:border-primary"
            >
              <strong className="font-display uppercase">{item.name}</strong>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {item.summary}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </PageLayout>
  );
}
