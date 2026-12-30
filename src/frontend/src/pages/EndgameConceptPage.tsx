import { PageLayout } from "@/components/layout/PageLayout";
import { ENDGAME_CONCEPTS, getEndgameConcept } from "@/data/endgame-concepts";
import { useSeo } from "@/hooks/use-seo";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";

export function EndgameConceptPage() {
  const { concept = "" } = useParams({ strict: false }) as { concept?: string };
  const item = getEndgameConcept(concept);
  useSeo(
    {
      title: item
        ? `${item.name}: endgame method and recognition`
        : "Endgame concept not found",
      description: item?.summary ?? "This endgame concept does not exist.",
      path: `/endgames/concepts/${concept}`,
      noindex: !item,
      type: "article",
    },
    item
      ? [
          webPageNode({
            path: `/endgames/concepts/${item.slug}`,
            name: item.name,
            description: item.summary,
          }),
          articleNode({
            path: `/endgames/concepts/${item.slug}`,
            headline: item.name,
            description: item.summary,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Endgames", href: "/endgames" },
            { label: item.name, href: `/endgames/concepts/${item.slug}` },
          ]),
        ]
      : [],
  );
  if (!item)
    return (
      <PageLayout
        title="Endgame concept not found"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Endgames", href: "/endgames" },
          { label: "Not found" },
        ]}
      >
        <Link to="/endgames" className="text-primary underline">
          Return to endgames
        </Link>
      </PageLayout>
    );
  const related = ENDGAME_CONCEPTS.filter((x) => x.slug !== item.slug).slice(
    0,
    3,
  );
  return (
    <PageLayout
      eyebrow="Endgame encyclopedia"
      title={item.name}
      description={item.summary}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Endgames", href: "/endgames" },
        { label: item.name },
      ]}
      width="wide"
    >
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          ["Recognition", item.recognition],
          ["Method", item.method],
          ["Common mistakes", item.mistakes],
        ].map(([title, rows]) => (
          <section
            key={title as string}
            className="surface-engraved rounded-sm p-5"
          >
            <h2 className="font-display text-lg font-bold uppercase">
              {title}
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
              {(rows as string[]).map((row) => (
                <li key={row}>• {row}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="surface-forged mt-6 rounded-sm p-5">
        <p className="label-eyebrow">Recognition test</p>
        <p className="mt-2 text-lg">{item.testQuestion}</p>
      </section>
      <section className="mt-7">
        <h2 className="font-display text-xl font-bold uppercase">
          Related interactive endgames
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.related.map((slug) => (
            <Link
              key={slug}
              to="/endgames/$slug"
              params={{ slug }}
              className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:border-primary"
            >
              {slug.replaceAll("-", " ")}
            </Link>
          ))}
        </div>
      </section>
      <section className="mt-8 border-t-2 border-border pt-6">
        <h2 className="font-display text-xl font-bold uppercase">
          Continue the endgame map
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {related.map((x) => (
            <Link
              key={x.slug}
              to="/endgames/concepts/$concept"
              params={{ concept: x.slug }}
              className="surface-engraved rounded-sm p-4 hover:border-primary"
            >
              <strong className="font-display uppercase">{x.name}</strong>
              <p className="mt-2 text-sm text-muted-foreground">{x.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </PageLayout>
  );
}
