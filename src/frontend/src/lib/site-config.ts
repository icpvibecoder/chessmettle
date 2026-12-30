import site from "@/config/site.json";

/**
 * Canonical site identity is read from the single production configuration.
 * Keep derived URLs here so metadata, JSON-LD and sitemap helpers agree.
 */
export const SITE_ORIGIN = site.productionOrigin.replace(/\/+$/, "");
export const SITE_NAME = site.name;
export const SITE_TAGLINE = site.tagline;
// Preserve the established fallback description; changing it would affect
// every page that intentionally omits a page-specific description.
export const SITE_DESCRIPTION =
  "ChessMettle studies your games, finds recurring patterns, builds a persistent model of your chess and turns that evidence into personalized training.";
export const SITE_SOCIAL_IMAGE = absoluteUrl(site.socialImagePath);
export const SITE_LOCALE = "en";

export const AVAILABLE_NAV = [
  { href: "/", label: "Home" },
  { href: "/learn", label: "Learn" },
  { href: "/play", label: "Play" },
  { href: "/analysis", label: "Analysis" },
  { href: "/openings", label: "Openings" },
] as const;

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export function canonicalUrl(path: string): string {
  const url = new URL(absoluteUrl(path));
  url.search = "";
  url.hash = "";
  const pathname = url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "");
  return `${SITE_ORIGIN}${pathname}`;
}
