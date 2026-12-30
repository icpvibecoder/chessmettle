import { EditorialTrustBlock } from "@/components/editorial/EditorialTrustBlock";
import { PageLayout } from "@/components/layout/PageLayout";
import { ContentAdSlot } from "@/components/monetization/ContentAdSlot";
import { getLearnArticle } from "@/data/learn-articles";
import { getLearnUpgrade } from "@/data/learn-upgrades";
import { getWorkedLesson } from "@/data/phase7-worked-lessons";
import { useSeo } from "@/hooks/use-seo";
import {
  articleNode,
  breadcrumbNode,
  faqPageNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function LearnArticlePage() {
  const { slug } = useParams({ strict: false }) as { slug: string };
  const article = getLearnArticle(slug);
  const upgrade = getLearnUpgrade(slug);
  const worked = getWorkedLesson(slug);
  const structured = article
    ? [
        webPageNode({
          path: `/learn/${article.slug}`,
          name: article.title,
          description: article.description,
        }),
        articleNode({
          path: `/learn/${article.slug}`,
          headline: article.title,
          description: article.description,
        }),
        breadcrumbNode([
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: article.title, href: `/learn/${article.slug}` },
        ]),
        ...(article.faqs && article.faqs.length
          ? [faqPageNode(article.faqs)]
          : []),
      ]
    : [];

  useSeo(
    {
      title: article?.title ?? "Chess lesson",
      description: article?.description ?? "ChessMettle learning guide.",
      path: article ? `/learn/${article.slug}` : "/learn",
      noindex: !article,
      type: "article",
    },
    structured,
  );
  if (!article)
    return (
      <PageLayout
        eyebrow="Learning floor"
        title="Lesson not found"
        description="That lesson is not in the published ChessMettle library."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "Not found" },
        ]}
      >
        <Link to="/learn" className="text-primary underline">
          Return to Learn
        </Link>
      </PageLayout>
    );
  return (
    <PageLayout
      eyebrow="Learning floor"
      title={article.title}
      description={article.intro}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Learn", href: "/learn" },
        { label: article.title },
      ]}
    >
      <article className="space-y-7">
        {article.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-2xl font-bold uppercase">
              {section.heading}
            </h2>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              {section.body}
            </p>
          </section>
        ))}
        {worked ? (
          <section className="surface-forged rounded-sm p-5">
            <p className="label-eyebrow">Worked lesson</p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              {worked.title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {worked.setup}
            </p>
            <ol className="mt-3 space-y-1 font-mono text-sm">
              {worked.sequence.map((move) => (
                <li key={move}>{move}</li>
              ))}
            </ol>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              <strong className="text-foreground">Why it works:</strong>{" "}
              {worked.explanation}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              <strong className="text-foreground">Common error:</strong>{" "}
              {worked.commonError}
            </p>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              <strong className="text-foreground">Exercise:</strong>{" "}
              {worked.exercise}
            </p>
            <a
              href={worked.practiceHref}
              className="mt-4 inline-block font-mono text-xs font-semibold uppercase text-primary underline"
            >
              Open the practice surface
            </a>
          </section>
        ) : null}
        {upgrade ? (
          <section>
            <h2 className="font-display text-2xl font-bold uppercase">
              {upgrade.section.heading}
            </h2>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              {upgrade.section.body}
            </p>
            <p className="mt-4">
              <Link
                to={upgrade.practiceHref}
                className="font-mono text-xs font-semibold uppercase text-primary underline"
              >
                Put this idea on the board
              </Link>
            </p>
          </section>
        ) : null}
      </article>
      {article.examples && article.examples.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl font-bold uppercase">
            Example positions
          </h2>
          <div className="mt-4 space-y-6">
            {article.examples.map((ex) => (
              <div key={ex.fen} className="rounded border border-border p-4">
                <p className="font-semibold">{ex.caption}</p>
                {ex.note ? (
                  <p className="mt-1 text-sm text-muted-foreground">{ex.note}</p>
                ) : null}
                <p className="mt-2 font-mono text-xs break-all">{ex.fen}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link
                    to={`/analysis?fen=${encodeURIComponent(ex.fen)}`}
                    className="font-mono text-xs font-semibold uppercase text-primary underline"
                  >
                    Analyze this position
                  </Link>
                  <Link
                    to={`/tools/fen-viewer?fen=${encodeURIComponent(ex.fen)}`}
                    className="font-mono text-xs font-semibold uppercase text-primary underline"
                  >
                    Open in FEN viewer
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
            {article.faqs && article.faqs.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl font-bold uppercase">
            Frequently asked questions
          </h2>
          <dl className="mt-4 space-y-4">
            {article.faqs.map((faq) => (
              <div key={faq.q}>
                <dt className="font-semibold">{faq.q}</dt>
                <dd className="mt-1 text-muted-foreground">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
            <EditorialTrustBlock />
      <ContentAdSlot placement="content" />
      <aside className="mt-10 border-t-2 border-border pt-6">
        <p className="label-eyebrow">Put it on the board</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {article.related.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider transition-snap hover:bg-secondary"
            >
              {item.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ))}
        </div>
      </aside>
    </PageLayout>
  );
}
