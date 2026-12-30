/**
 * Centralized SEO metadata helpers. Phase 47 extends the existing contract
 * with locale-aware HTML language, reciprocal hreflang and localized OG
 * locale values while keeping legacy English routes compatible.
 */

import { LOCALE_CONFIG, type SupportedLocale } from "@/i18n/locales";
import {
  SITE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
  SITE_SOCIAL_IMAGE,
  SITE_TAGLINE,
  canonicalUrl,
} from "@/lib/site-config";

export interface SeoAlternate {
  hreflang: string;
  href: string;
}

export interface SeoMeta {
  /** Page title without the brand suffix; the helper appends it. */
  title: string;
  /** Meta description. Falls back to the site description. */
  description?: string;
  /** Root-relative canonical path. */
  path: string;
  /** When true, emit `noindex, nofollow` and skip canonical/hreflang. */
  noindex?: boolean;
  /** Optional social image override (absolute URL). */
  image?: string;
  /** Open Graph type; defaults to "website". */
  type?: "website" | "article";
  /** Phase 47 locale. Omit for legacy English app routes. */
  locale?: SupportedLocale;
  /** Reciprocal localized alternates, including x-default when available. */
  alternates?: SeoAlternate[];
}

/** Compose the full `<title>` value, avoiding a doubled brand suffix. */
export function formatTitle(title: string): string {
  if (!title) return `${SITE_NAME} — ${SITE_TAGLINE}`;
  if (title.includes(SITE_NAME)) return title;
  return `${title} — ${SITE_NAME}`;
}

/** Resolve a `SeoMeta` into the concrete tag values the head needs. */
export function resolveSeo(meta: SeoMeta) {
  const title = formatTitle(meta.title);
  const description = meta.description?.trim() || SITE_DESCRIPTION;
  const canonical = canonicalUrl(meta.path);
  const image = meta.image ?? SITE_SOCIAL_IMAGE;
  const locale =
    meta.locale && LOCALE_CONFIG[meta.locale]
      ? {
          htmlLang: LOCALE_CONFIG[meta.locale].htmlLang,
          ogLocale: LOCALE_CONFIG[meta.locale].ogLocale,
          dir: LOCALE_CONFIG[meta.locale].dir,
        }
      : { htmlLang: "en", ogLocale: SITE_LOCALE, dir: "ltr" as const };
  return {
    title,
    description,
    canonical,
    image,
    type: meta.type ?? "website",
    locale: locale.ogLocale,
    htmlLang: locale.htmlLang,
    dir: locale.dir,
    siteName: SITE_NAME,
    noindex: meta.noindex ?? false,
    alternates: meta.alternates ?? [],
  };
}

type ResolvedSeo = ReturnType<typeof resolveSeo>;

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function removeLink(rel: string) {
  document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)?.remove();
}

function clearHreflang() {
  for (const node of document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="alternate"][data-chessanvil-hreflang="true"]',
  )) {
    node.remove();
  }
}

function appendHreflang(hreflang: string, href: string) {
  const el = document.createElement("link");
  el.rel = "alternate";
  el.hreflang = hreflang;
  el.href = href;
  el.dataset.chessanvilHreflang = "true";
  document.head.appendChild(el);
}

/**
 * Apply resolved SEO values to the live document head. Idempotent: repeated
 * calls update existing singletons and rebuild the locale alternate cluster.
 */
export function applySeo(seo: ResolvedSeo): void {
  document.title = seo.title;
  document.documentElement.lang = seo.htmlLang;

  upsertMeta("name", "description", seo.description);
  upsertMeta(
    "name",
    "robots",
    seo.noindex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large",
  );

  upsertMeta("property", "og:title", seo.title);
  upsertMeta("property", "og:description", seo.description);
  upsertMeta("property", "og:type", seo.type);
  upsertMeta("property", "og:url", seo.canonical);
  upsertMeta("property", "og:image", seo.image);
  upsertMeta("property", "og:image:alt", `${seo.siteName} — ${SITE_TAGLINE}`);
  upsertMeta("property", "og:site_name", seo.siteName);
  upsertMeta("property", "og:locale", seo.locale);

  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", seo.title);
  upsertMeta("name", "twitter:description", seo.description);
  upsertMeta("name", "twitter:image", seo.image);

  clearHreflang();
  if (seo.noindex) {
    removeLink("canonical");
    return;
  }

  upsertLink("canonical", seo.canonical);
  for (const alternate of seo.alternates) {
    appendHreflang(alternate.hreflang, alternate.href);
  }
}
