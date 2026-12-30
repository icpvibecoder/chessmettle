import registryJson from "@/data/i18n/runtime-locales.json";

export type SupportedLocale = string;

export interface LocaleUiCopy {
  navigation: Record<string, { label: string; description: string }>;
  chrome: Record<string, string>;
  sections: Record<string, string>;
  suggestion: { text: string; action: string; dismiss: string };
  editorial?: {
    eyebrow: string;
    title: string;
    body: string;
    methodology: string;
    policy: string;
    correction: string;
  };
  product?: {
    play: Record<string, string>;
    analysis: Record<string, string>;
    training: Record<string, string>;
    trainer: Record<string, string>;
  };
}

export interface LocaleConfig {
  enabled: boolean;
  publicationState: "DRAFT" | "PUBLISHED";
  bcp47: string;
  hreflang: string;
  htmlLang: string;
  urlPrefix: string;
  dir: "ltr" | "rtl";
  ogLocale: string;
  label: string;
  nativeLabel: string;
  seoApproved: boolean;
  chessAccuracyApproved: boolean;
  ui: LocaleUiCopy;
}

const rawLocales = (registryJson as { locales: Record<string, LocaleConfig> })
  .locales;

export const LOCALE_CONFIG = Object.fromEntries(
  Object.entries(rawLocales).filter(
    ([, config]) =>
      config.enabled &&
      config.publicationState === "PUBLISHED" &&
      config.seoApproved &&
      config.chessAccuracyApproved,
  ),
) as Record<SupportedLocale, LocaleConfig>;

/** Runtime-discovered published locales. Never hard-code a language count. */
export const SUPPORTED_LOCALES = Object.keys(
  LOCALE_CONFIG,
) as SupportedLocale[];

const configuredDefault = (registryJson as { defaultLocale?: string })
  .defaultLocale;
export const DEFAULT_LOCALE: SupportedLocale =
  configuredDefault && LOCALE_CONFIG[configuredDefault]
    ? configuredDefault
    : (SUPPORTED_LOCALES[0] ?? "en");

const localeByPrefix = new Map(
  SUPPORTED_LOCALES.map((locale) => [
    LOCALE_CONFIG[locale].urlPrefix.toLowerCase(),
    locale,
  ]),
);

export function isSupportedLocale(
  value: string | undefined | null,
): value is SupportedLocale {
  return Boolean(value && LOCALE_CONFIG[value.toLowerCase()]);
}

export function localeFromPath(pathname: string): SupportedLocale | null {
  const first = pathname.split("/").filter(Boolean)[0]?.toLowerCase();
  return first ? (localeByPrefix.get(first) ?? null) : null;
}

export function localeRoot(locale: SupportedLocale): string {
  return `/${LOCALE_CONFIG[locale].urlPrefix}`;
}

export function normalizeLocalizedPath(
  locale: SupportedLocale,
  relativeRoute: string,
): string {
  const clean = relativeRoute.replace(/^\/+|\/+$/g, "");
  const root = localeRoot(locale);
  return clean ? `${root}/${clean}` : root;
}

export function htmlLang(locale: SupportedLocale): string {
  return LOCALE_CONFIG[locale].htmlLang;
}

export function hreflang(locale: SupportedLocale): string {
  return LOCALE_CONFIG[locale].hreflang;
}

export function textDirection(locale: SupportedLocale): "ltr" | "rtl" {
  return LOCALE_CONFIG[locale].dir;
}

export function localeForBrowserTag(tag: string): SupportedLocale | null {
  const normalized = tag.toLowerCase();
  const exact = SUPPORTED_LOCALES.find(
    (locale) => LOCALE_CONFIG[locale].bcp47.toLowerCase() === normalized,
  );
  if (exact) return exact;
  const base = normalized.split("-")[0];
  return (
    SUPPORTED_LOCALES.find(
      (locale) =>
        LOCALE_CONFIG[locale].bcp47.toLowerCase().split("-")[0] === base,
    ) ?? null
  );
}
