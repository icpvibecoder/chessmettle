import { EditorialTrustBlock } from "@/components/editorial/EditorialTrustBlock";
import { PageLayout } from "@/components/layout/PageLayout";
import { ContentAdSlot } from "@/components/monetization/ContentAdSlot";
import { getResearchNote } from "@/data/research";
import { useSeo } from "@/hooks/use-seo";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";

export function ResearchDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const item = getResearchNote(slug);
  useSeo(
    {
      title: item?.title ?? "Research note not found",
      description: item?.description ?? "This research note does not exist.",
      path: `/research/${slug}`,
      noindex: !item,
      type: "article",
    },
    item
      ? [
          webPageNode({
            path: `/research/${item.slug}`,
            name: item.title,
            description: item.description,
          }),
          articleNode({
            path: `/research/${item.slug}`,
            headline: item.title,
            description: item.description,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Research", href: "/research" },
            { label: item.title, href: `/research/${item.slug}` },
          ]),
        ]
      : [],
  );
  if (!item)
    return (
      <PageLayout
        title="Research note not found"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Research", href: "/research" },
          { label: "Not found" },
        ]}
      >
        <Link to="/research" className="text-primary underline">
          Return to research
        </Link>
      </PageLayout>
    );
  const blocks = [
    ["Question", [item.question]],
    ["Method", item.method],
    ["Findings", item.findings],
    ["Limits", item.limits],
  ] as const;
  return (
    <PageLayout
      eyebrow="Research note"
      title={item.title}
      description={item.description}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Research", href: "/research" },
        { label: item.title },
      ]}
      width="wide"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        {blocks.map(([title, rows]) => (
          <section key={title} className="surface-engraved rounded-sm p-5">
            <h2 className="font-display text-xl font-bold uppercase">
              {title}
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-7 text-muted-foreground">
              {rows.map((row) => (
                <li key={row}>• {row}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <EditorialTrustBlock />
      <ContentAdSlot placement="summary" />
      <nav aria-label="Related" className="mt-7 flex flex-wrap gap-2">
        {item.related.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </PageLayout>
  );
}
