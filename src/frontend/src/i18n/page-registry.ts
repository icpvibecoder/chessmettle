import registryJson from "@/data/i18n/multilingual-registry.json";
import {
  DEFAULT_LOCALE,
  LOCALE_CONFIG,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  normalizeLocalizedPath,
} from "@/i18n/locales";
import { SITE_ORIGIN } from "@/lib/site-config";

export type PublishingState =
  | "DRAFT"
  | "TRANSLATED"
  | "TERMINOLOGY_CHECKED"
  | "SEO_CHECKED"
  | "CHESS_ACCURACY_CHECKED"
  | "PUBLISHED";

export interface LocalizedFaq {
  q: string;
  a: string;
}
export type LocalizedBreadcrumb = readonly [string, string];

export interface LocalizedChessPageContent {
  route: string;
  localizedSlug: string;
  publicationState: PublishingState;
  seoApproved: boolean;
  chessAccuracyApproved: boolean;
  nativeLanguageApproved: boolean;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  definition: string;
  keyIdeas: string[];
  importantPositions: string[];
  commonMistakes: string[];
  trainingExercises: string[];
  chessAnvilInsights: string[];
  faq: LocalizedFaq[];
  breadcrumbs: LocalizedBreadcrumb[];
  searchAliases: string[];
  cta: { label: string; href: string };
  imageAlt: string;
}

export interface SemanticPage {
  id: string;
  kind: "home" | "hub" | "product" | "feature" | "opening" | "glossary";
  state: PublishingState;
  taskTarget: "play" | "analysis" | "training";
  locales: Record<string, LocalizedChessPageContent | undefined>;
  relatedIds: string[];
}

interface RawRegistry {
  schema: number;
  phase: string | number;
  defaultLocale: string;
  locales: Record<string, unknown>;
  pages: SemanticPage[];
  futureLocales: string[];
}

export const MULTILINGUAL_REGISTRY = registryJson as unknown as RawRegistry;
/** Backward-compatible export name used by earlier validation code. */
export const PHASE47_REGISTRY = MULTILINGUAL_REGISTRY;
export const SEMANTIC_PAGES = MULTILINGUAL_REGISTRY.pages;

export function isPublishableLocalizedContent(
  content: LocalizedChessPageContent | undefined,
): content is LocalizedChessPageContent {
  return Boolean(
    content &&
      content.publicationState === "PUBLISHED" &&
      content.seoApproved &&
      content.chessAccuracyApproved &&
      content.nativeLanguageApproved,
  );
}

const byId = new Map(SEMANTIC_PAGES.map((page) => [page.id, page]));
const byPath = new Map<
  string,
  {
    page: SemanticPage;
    locale: SupportedLocale;
    content: LocalizedChessPageContent;
  }
>();

for (const page of SEMANTIC_PAGES) {
  if (page.state !== "PUBLISHED") continue;
  for (const locale of SUPPORTED_LOCALES) {
    const content = page.locales[locale];
    if (!isPublishableLocalizedContent(content)) continue;
    byPath.set(normalizeLocalizedPath(locale, content.route), {
      page,
      locale,
      content,
    });
  }
}

export function getSemanticPage(id: string): SemanticPage | undefined {
  return byId.get(id);
}

export function getLocalizedContent(
  id: string,
  locale: SupportedLocale,
): LocalizedChessPageContent | undefined {
  const page = byId.get(id);
  if (!page || page.state !== "PUBLISHED") return undefined;
  const content = page.locales[locale];
  return isPublishableLocalizedContent(content) ? content : undefined;
}

export function getLocalizedPath(
  id: string,
  locale: SupportedLocale,
): string | null {
  const content = getLocalizedContent(id, locale);
  return content ? normalizeLocalizedPath(locale, content.route) : null;
}

export function findLocalizedPage(pathname: string) {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return byPath.get(normalized) ?? null;
}

export function getEquivalentPath(
  pathname: string,
  locale: SupportedLocale,
): string | null {
  const found = findLocalizedPage(pathname);
  return found ? getLocalizedPath(found.page.id, locale) : null;
}

export function getAlternates(
  id: string,
): Array<{ hreflang: string; href: string }> {
  const page = byId.get(id);
  if (!page || page.state !== "PUBLISHED") return [];
  const alternates = SUPPORTED_LOCALES.flatMap((locale) => {
    const path = getLocalizedPath(id, locale);
    return path
      ? [
          {
            hreflang: LOCALE_CONFIG[locale].hreflang,
            href: `${SITE_ORIGIN}${path}`,
          },
        ]
      : [];
  });
  const defaultPath = getLocalizedPath(id, DEFAULT_LOCALE);
  if (defaultPath) {
    alternates.push({
      hreflang: "x-default",
      href:
        id === "site.home" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${defaultPath}`,
    });
  }
  return alternates;
}

export function publishedLocalizedRoutes() {
  return [...byPath.entries()].map(([path, value]) => ({ path, ...value }));
}

const navIds = [
  "product.play",
  "hub.analysis",
  "hub.tactics",
  "hub.openings",
  "hub.training",
  "hub.features",
] as const;

export function getLocalizedNavigation(locale: SupportedLocale) {
  const navigation = LOCALE_CONFIG[locale]?.ui.navigation ?? {};
  return navIds.flatMap((id) => {
    const href = getLocalizedPath(id, locale);
    const copy = navigation[id];
    if (!href || !copy) return [];
    return [{ id, href, ...copy }];
  });
}

export const CHROME_COPY = Object.fromEntries(
  SUPPORTED_LOCALES.map((locale) => [locale, LOCALE_CONFIG[locale].ui.chrome]),
) as Record<SupportedLocale, Record<string, string>>;

/** Published same-locale directory used by crawlable hubs and release audits. */
export function publishedPagesForLocale(locale: SupportedLocale) {
  return SEMANTIC_PAGES.flatMap((page) => {
    if (page.state !== "PUBLISHED") return [];
    const content = page.locales[locale];
    if (!isPublishableLocalizedContent(content)) return [];
    const href = getLocalizedPath(page.id, locale);
    return href ? [{ id: page.id, kind: page.kind, href, content }] : [];
  });
}
