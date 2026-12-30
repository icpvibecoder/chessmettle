import { PageLayout } from "@/components/layout/PageLayout";
import { getChessTerm } from "@/data/chess-terms";
import { useSeo } from "@/hooks/use-seo";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";
export function ChessTermDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const term = getChessTerm(slug);
  useSeo(
    {
      title: term
        ? `${term.title}: chess definition and practical use`
        : "Term not found",
      description: term?.description ?? "This chess term is not published.",
      path: `/chess-terms/${slug}`,
      noindex: !term,
      type: "article",
    },
    term
      ? [
          webPageNode({
            path: `/chess-terms/${term.slug}`,
            name: term.title,
            description: term.description,
          }),
          articleNode({
            path: `/chess-terms/${term.slug}`,
            headline: term.title,
            description: term.description,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Chess terms", href: "/chess-terms" },
            { label: term.title, href: `/chess-terms/${term.slug}` },
          ]),
        ]
      : [],
  );
  if (!term)
    return (
      <PageLayout
        title="Term not found"
        description="That glossary entry is not published."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Chess terms", href: "/chess-terms" },
          { label: "Not found" },
        ]}
      >
        <Link to="/chess-terms" className="text-primary underline">
          Return to the glossary
        </Link>
      </PageLayout>
    );
  return (
    <PageLayout
      eyebrow="Chess glossary"
      title={term.title}
      description={term.description}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Chess terms", href: "/chess-terms" },
        { label: term.title },
      ]}
    >
      {term.sections.map((section) => (
        <section key={section.heading} className="mb-6">
          <h2 className="font-display text-xl font-bold uppercase">
            {section.heading}
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            {section.body}
          </p>
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        {term.related.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </PageLayout>
  );
}
