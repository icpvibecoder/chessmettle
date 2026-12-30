import { PageLayout } from "@/components/layout/PageLayout";
import { CHESS_TERMS } from "@/data/chess-terms";
import { useSeo } from "@/hooks/use-seo";
import { breadcrumbNode, webPageNode } from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";
export function ChessTermsPage() {
  useSeo(
    {
      title: "Chess terms and glossary",
      description:
        "Plain-English definitions of practical chess terms, from fianchetto and gambit to fortress and underpromotion.",
      path: "/chess-terms",
    },
    [
      webPageNode({
        path: "/chess-terms",
        name: "Chess terms and glossary",
        description:
          "Practical chess definitions linked to training and lessons.",
      }),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Chess terms", href: "/chess-terms" },
      ]),
    ],
  );
  return (
    <PageLayout
      eyebrow="Reference"
      title="Chess terms"
      description="A compact glossary for terms that deserve their own explanation without duplicating the existing Learn library."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Chess terms" }]}
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2">
        {CHESS_TERMS.map((term) => (
          <Link
            key={term.slug}
            to="/chess-terms/$slug"
            params={{ slug: term.slug }}
            className="surface-forged rounded-sm p-5 hover:border-primary"
          >
            <h2 className="font-display text-xl font-bold uppercase">
              {term.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {term.description}
            </p>
          </Link>
        ))}
      </div>
      <div className="mt-7">
        <Link
          to="/learn"
          className="font-mono text-xs uppercase text-primary underline"
        >
          Browse the full Learn library
        </Link>
      </div>
    </PageLayout>
  );
}
