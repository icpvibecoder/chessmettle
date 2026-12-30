import { PageLayout } from "@/components/layout/PageLayout";
import { LEARN_ARTICLES } from "@/data/learn-articles";
import { useSeo } from "@/hooks/use-seo";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import { recommendationsFor } from "@/lib/training/progress";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Crosshair, Crown, Hammer } from "lucide-react";

export function LearnPage() {
  useSeo({
    title: "Learn chess through positions and practice",
    description:
      "Build chess skill through openings, tactics, endgames and training recommendations based on your local ChessMettle activity.",
    path: "/learn",
  });
  const { progress } = useTrainingProgress();
  const recommendations = recommendationsFor(progress);
  const sections = [
    {
      title: "Openings",
      href: "/openings",
      icon: BookOpen,
      body: "Understand plans and practice the moves from both sides.",
    },
    {
      title: "Tactics",
      href: "/tactics",
      icon: Crosshair,
      body: "Train recurring patterns instead of memorizing isolated answers.",
    },
    {
      title: "Endgames",
      href: "/endgames",
      icon: Crown,
      body: "Build exact technique from king-and-pawn endings upward.",
    },
    {
      title: "Pawn structures",
      href: "/pawn-structures",
      icon: BookOpen,
      body: "Learn plans, breaks and piece placement from recurring pawn skeletons.",
    },
    {
      title: "Analyze",
      href: "/analysis",
      icon: Hammer,
      body: "Turn your own games into a list of positions worth revisiting.",
    },
  ];
  return (
    <PageLayout
      eyebrow="Training floor"
      title="Learn by doing"
      description="ChessMettle links explanation directly to board work. Study a concept, play the position, then return to the themes that keep costing you moves."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Learn" }]}
      width="wide"
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            to={section.href}
            className="surface-engraved group rounded-sm p-5"
          >
            <section.icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-display text-xl font-bold uppercase">
              {section.title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{section.body}</p>
            <span className="mt-4 inline-flex items-center gap-2 font-mono text-xs uppercase text-primary">
              Enter section{" "}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
      <section className="mt-8">
        <p className="label-eyebrow">Recommended next</p>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase">
          Your local training queue
        </h2>
        <div className="mobile-card-rail mt-4 grid gap-3 md:grid-cols-2">
          {recommendations.map((item) => (
            <Link
              key={item.id}
              to={item.href}
              className="surface-forged rounded-sm p-4"
            >
              <h3 className="font-display font-semibold uppercase">
                {item.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.detail}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <p className="label-eyebrow">Reference bench</p>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase">
          Rules and concepts worth knowing exactly
        </h2>
        <div className="mobile-card-rail mt-4 grid gap-3 md:grid-cols-2">
          {LEARN_ARTICLES.map((article) => (
            <Link
              key={article.slug}
              to="/learn/$slug"
              params={{ slug: article.slug }}
              className="surface-engraved rounded-sm p-4"
            >
              <h3 className="font-display font-semibold uppercase">
                {article.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {article.description}
              </p>
            </Link>
          ))}
        </div>
        <Link
          to="/games"
          className="mt-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-primary"
        >
          How to study instructive games <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </PageLayout>
  );
}
