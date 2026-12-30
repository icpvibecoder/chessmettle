import runtimeJson from "@/data/i18n/runtime-locales.json";
import { LOCALE_CONFIG, type SupportedLocale } from "@/i18n/locales";

type RuntimeManifest = {
  paths: Record<string, Record<string, string>>;
  semanticByPath: Record<string, string>;
};
const runtime = runtimeJson as RuntimeManifest;
const navIds = [
  "product.play",
  "hub.analysis",
  "hub.tactics",
  "hub.openings",
  "hub.training",
  "hub.features",
] as const;

export function runtimeLocalizedPath(
  id: string,
  locale: SupportedLocale,
): string | null {
  return runtime.paths[locale]?.[id] ?? null;
}

export function runtimeSemanticId(pathname: string): string | null {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return runtime.semanticByPath[normalized] ?? null;
}

export function runtimeLocalizedNavigation(locale: SupportedLocale) {
  const navigation = LOCALE_CONFIG[locale]?.ui.navigation ?? {};
  return navIds.flatMap((id) => {
    const href = runtimeLocalizedPath(id, locale);
    const copy = navigation[id];
    return href && copy ? [{ id, href, ...copy }] : [];
  });
}

export const RUNTIME_CHROME_COPY = Object.fromEntries(
  Object.keys(LOCALE_CONFIG).map((locale) => [
    locale,
    LOCALE_CONFIG[locale].ui.chrome,
  ]),
) as Record<SupportedLocale, Record<string, string>>;
