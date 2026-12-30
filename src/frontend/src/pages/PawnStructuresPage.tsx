import { PageLayout } from "@/components/layout/PageLayout";
import { PAWN_STRUCTURES } from "@/data/pawn-structures";
import { useSeo } from "@/hooks/use-seo";
import { breadcrumbNode, webPageNode } from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";

export function PawnStructuresPage() {
  useSeo(
    {
      title: "Chess pawn structures: plans, breaks and piece placement",
      description:
        "Study major chess pawn structures with recognition cues, plans for both sides, thematic pawn breaks, piece placement and training questions.",
      path: "/pawn-structures",
    },
    [
      webPageNode({
        path: "/pawn-structures",
        name: "Chess pawn structures",
        description:
          "A practical pawn-structure reference with plans, breaks, piece placement and training questions.",
      }),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Pawn structures", href: "/pawn-structures" },
      ]),
    ],
  );

  return (
    <PageLayout
      eyebrow="Strategic reference"
      title="Chess pawn structures"
      description="Recognize the skeleton first, then ask which break, piece placement and transformation matters. These guides are designed to connect structure to actual decisions on the board."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Pawn structures" }]}
      width="wide"
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PAWN_STRUCTURES.map((item) => (
          <Link
            key={item.slug}
            to="/pawn-structures/$slug"
            params={{ slug: item.slug }}
            className="surface-engraved rounded-sm p-5 hover:border-primary"
          >
            <p className="label-eyebrow">Structure</p>
            <h2 className="mt-2 font-display text-xl font-bold uppercase">
              {item.name}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {item.summary}
            </p>
            <p className="mt-4 font-mono text-xs uppercase text-primary">
              Study plans and breaks →
            </p>
          </Link>
        ))}
      </div>
      <section className="surface-forged mt-8 rounded-sm p-5">
        <h2 className="font-display text-xl font-bold uppercase">
          How to study a pawn structure
        </h2>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          Start with recognition, then identify the natural pawn breaks, best
          and worst pieces, and the transformation each side wants. Use the
          structure as a planning framework rather than a replacement for
          concrete calculation.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/analysis"
            className="rounded-sm bg-primary px-3 py-2 font-mono text-xs font-semibold uppercase text-primary-foreground"
          >
            Analyze a position
          </Link>
          <Link
            to="/learn"
            className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
          >
            Browse lessons
          </Link>
        </div>
      </section>
    </PageLayout>
  );
}
