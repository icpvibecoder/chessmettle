import { EditorialTrustBlock } from "@/components/editorial/EditorialTrustBlock";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { PageLayout } from "@/components/layout/PageLayout";
import { ResponsiveDisclosure } from "@/components/layout/ResponsiveDisclosure";
import { ContentAdSlot } from "@/components/monetization/ContentAdSlot";
import { useSeo } from "@/hooks/use-seo";
import { LOCALE_CONFIG } from "@/i18n/locales";
import {
  findLocalizedPage,
  getAlternates,
  getLocalizedContent,
  getLocalizedPath,
  publishedPagesForLocale,
} from "@/i18n/page-registry";
import { localizedTaskHref } from "@/i18n/product-handoff";
import { trackProductEvent } from "@/lib/product-analytics";
import {
  type JsonLdNode,
  articleNode,
  breadcrumbNode,
  collectionPageNode,
  faqPageNode,
  organizationNode,
  webPageNode,
  websiteNode,
} from "@/lib/structured-data";
import { NotFoundPage } from "@/routes/not-found";
import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";

function BulletSection({
  title,
  items,
  mobileDefaultOpen = false,
}: { title: string; items: string[]; mobileDefaultOpen?: boolean }) {
  if (items.length === 0) return null;
  return (
    <ResponsiveDisclosure title={title} mobileDefaultOpen={mobileDefaultOpen}>
      <section className="surface-engraved rounded-sm p-5 sm:p-6">
        <h2 className="hidden font-display text-xl font-bold uppercase tracking-tight md:block">
          {title}
        </h2>
        <ul className="space-y-3 md:mt-4">
          {items.map((item) => (
            <li
              key={item}
              className="flex gap-3 text-sm leading-6 text-muted-foreground sm:text-base"
            >
              <span
                className="mt-2 h-2 w-2 shrink-0 rotate-45 bg-primary"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </ResponsiveDisclosure>
  );
}

export function LocalizedSeoPage() {
  const location = useLocation();
  const found = findLocalizedPage(location.pathname);

  if (!found) return <NotFoundPage />;

  return <PublishedLocalizedSeoPage found={found} />;
}

function PublishedLocalizedSeoPage({
  found,
}: {
  found: NonNullable<ReturnType<typeof findLocalizedPage>>;
}) {
  const { page, locale, content } = found;
  const pathname = getLocalizedPath(page.id, locale) ?? content.route;
  useEffect(() => {
    trackProductEvent("landing_view", {
      source: "localized-seo",
      entry: `seo.${page.id}`,
      locale,
    });
  }, [locale, page.id]);
  const language = LOCALE_CONFIG[locale].hreflang;
  const alternates = getAlternates(page.id);
  const crumbs = content.breadcrumbs.map(([label, href]) => ({ label, href }));

  const nodes: JsonLdNode[] = [
    organizationNode(),
    websiteNode(language),
    breadcrumbNode(crumbs),
    faqPageNode(content.faq),
  ];

  if (page.kind === "hub") {
    nodes.push(
      collectionPageNode({
        path: pathname,
        name: content.h1,
        description: content.metaDescription,
        inLanguage: language,
      }),
    );
  } else if (["feature", "opening", "glossary"].includes(page.kind)) {
    nodes.push(
      webPageNode({
        path: pathname,
        name: content.h1,
        description: content.metaDescription,
        inLanguage: language,
      }),
      articleNode({
        path: pathname,
        headline: content.h1,
        description: content.metaDescription,
        inLanguage: language,
      }),
    );
  } else {
    nodes.push(
      webPageNode({
        path: pathname,
        name: content.h1,
        description: content.metaDescription,
        inLanguage: language,
      }),
    );
  }

  useSeo(
    {
      title: content.seoTitle,
      description: content.metaDescription,
      path: pathname,
      locale,
      alternates,
      type: ["feature", "opening", "glossary"].includes(page.kind)
        ? "article"
        : "website",
    },
    nodes,
  );

  const labels = LOCALE_CONFIG[locale].ui.sections;
  const related = page.relatedIds.flatMap((id) => {
    const relatedContent = getLocalizedContent(id, locale);
    const href = getLocalizedPath(id, locale);
    return relatedContent && href
      ? [
          {
            id,
            href,
            title: relatedContent.h1,
            description: relatedContent.metaDescription,
          },
        ]
      : [];
  });

  const localeDirectory = publishedPagesForLocale(locale);
  const directoryChildren =
    page.id === "site.home"
      ? localeDirectory.filter(
          (item) => item.kind === "hub" || item.kind === "product",
        )
      : page.kind === "hub"
        ? localeDirectory.filter((item) => {
            const semantic = item.id;
            const parentByRoute = item.content.route.startsWith(
              `${content.route}/`,
            );
            const relatedToHub =
              findLocalizedPage(item.href)?.page.relatedIds.includes(page.id) ??
              false;
            return semantic !== page.id && (parentByRoute || relatedToHub);
          })
        : [];

  const taskHref =
    localizedTaskHref(page.id, locale) ??
    localizedTaskHref("hub.analysis", locale) ??
    "/analysis";
  const studyFen = content.importantPositions
    .map((item) => item.match(/FEN\s+([\s\S]+)$/)?.[1]?.trim())
    .find(Boolean);

  return (
    <PageLayout
      eyebrow={`ChessMettle · ${LOCALE_CONFIG[locale].nativeLabel}`}
      title={content.h1}
      description={content.intro}
      breadcrumbs={crumbs}
      actions={<LanguageSwitcher />}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-engraved rounded-sm p-5 sm:p-6 lg:col-span-2">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight">
            {labels.definition}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-7 text-muted-foreground">
            {content.definition}
          </p>
        </section>
        <BulletSection
          title={labels.ideas}
          items={content.keyIdeas}
          mobileDefaultOpen
        />
        <BulletSection
          title={labels.positions}
          items={content.importantPositions}
        />
        <BulletSection title={labels.mistakes} items={content.commonMistakes} />
        <BulletSection
          title={labels.exercises}
          items={content.trainingExercises}
        />
        <BulletSection
          title={labels.insights}
          items={content.chessAnvilInsights}
        />

        {studyFen ? (
          <section className="surface-engraved rounded-sm p-5 sm:p-6 lg:col-span-2">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight">
              {labels.positions}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {content.importantPositions[0]?.replace(/\s*FEN\s+[\s\S]+$/, "")}
            </p>
            <code className="mt-3 block overflow-x-auto rounded-sm border border-border bg-background p-3 font-mono text-xs">
              {studyFen}
            </code>
            <a
              href={`/analysis?lang=${encodeURIComponent(locale)}&from=localized-example&fen=${encodeURIComponent(studyFen)}`}
              className="mt-4 inline-flex rounded-sm border-2 border-primary px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-primary transition-snap hover:bg-primary hover:text-primary-foreground"
            >
              {content.cta.label}
            </a>
          </section>
        ) : null}

        <section className="surface-engraved rounded-sm p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight">
            {labels.keywords}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {content.searchAliases.map((keyword) => (
              <span
                key={keyword}
                className="rounded-sm border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground"
              >
                {keyword}
              </span>
            ))}
          </div>
        </section>

        <section className="surface-engraved rounded-sm p-5 sm:p-6 lg:col-span-2">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight">
            {labels.faq}
          </h2>
          <div className="mobile-card-rail mt-4 grid gap-4 md:grid-cols-2">
            {content.faq.map((item) => (
              <article key={item.q} className="border-l-2 border-primary pl-4">
                <h3 className="font-display text-base font-semibold">
                  {item.q}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.a}
                </p>
              </article>
            ))}
          </div>
        </section>

        {["feature", "opening", "glossary"].includes(page.kind) ? (
          <div className="lg:col-span-2">
            <ContentAdSlot placement="between-modules" locale={locale} />
          </div>
        ) : null}

        {["feature", "opening", "glossary"].includes(page.kind) ? (
          <div className="lg:col-span-2">
            <EditorialTrustBlock locale={locale} />
          </div>
        ) : null}

        {directoryChildren.length > 0 ? (
          <section className="surface-engraved rounded-sm p-5 sm:p-6 lg:col-span-2">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight">
              {labels.related}
            </h2>
            <div className="mobile-card-rail mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {directoryChildren.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  className="rounded-sm border border-border bg-background p-4 transition-snap hover:border-primary"
                >
                  <strong className="font-display uppercase">
                    {item.content.h1}
                  </strong>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.content.metaDescription}
                  </p>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="lg:col-span-2">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight">
              {labels.related}
            </h2>
            <div className="mobile-card-rail mt-4 grid gap-3 md:grid-cols-3">
              {related.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  className="surface-engraved rounded-sm p-4 transition-snap hover:border-primary"
                >
                  <strong className="font-display uppercase">
                    {item.title}
                  </strong>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        <section className="border-t-2 border-border pt-6 lg:col-span-2">
          <a
            href={taskHref}
            className="inline-flex rounded-sm bg-primary px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground shadow-forged-sm transition-snap hover:bg-primary/90"
          >
            {content.cta.label}
          </a>
        </section>
      </div>
    </PageLayout>
  );
}
