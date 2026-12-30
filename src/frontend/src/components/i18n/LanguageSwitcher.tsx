import {
  LOCALE_CONFIG,
  SUPPORTED_LOCALES,
  type SupportedLocale,
  localeFromPath,
} from "@/i18n/locales";
import {
  isSharedProductPath,
  setProductLocale,
  useProductLocale,
} from "@/i18n/product-ui";
import {
  runtimeLocalizedPath,
  runtimeSemanticId,
} from "@/i18n/runtime-navigation";
import { useLocation } from "@tanstack/react-router";
import { Languages } from "lucide-react";

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const location = useLocation();
  const productLocale = useProductLocale();
  const pathLocale = localeFromPath(location.pathname);
  const semanticId =
    runtimeSemanticId(location.pathname) ??
    (location.pathname === "/" ? "site.home" : null);
  const sharedProduct = isSharedProductPath(location.pathname);
  const currentLocale = pathLocale ?? productLocale;

  const switchPersisted = (locale: SupportedLocale) => {
    if (sharedProduct) {
      setProductLocale(locale, true);
      return;
    }
    setProductLocale(locale, false);
  };

  return (
    <div
      className="flex flex-wrap items-center gap-1"
      data-ocid="language_switcher"
    >
      {!compact ? (
        <Languages
          className="mr-1 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
      ) : null}
      {SUPPORTED_LOCALES.map((locale) => {
        const active = locale === currentLocale;
        const label = compact
          ? LOCALE_CONFIG[locale].hreflang.toUpperCase()
          : LOCALE_CONFIG[locale].nativeLabel;
        if (sharedProduct || !semanticId) {
          return (
            <button
              key={locale}
              type="button"
              lang={LOCALE_CONFIG[locale].htmlLang}
              aria-current={active ? "page" : undefined}
              onClick={() => switchPersisted(locale)}
              className={`rounded-sm border px-2 py-1 font-mono text-[0.625rem] uppercase tracking-wider transition-snap ${active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          );
        }
        const href = runtimeLocalizedPath(semanticId, locale);
        if (!href) return null;
        return (
          <a
            key={locale}
            href={href}
            hrefLang={LOCALE_CONFIG[locale].hreflang}
            lang={LOCALE_CONFIG[locale].htmlLang}
            aria-current={active ? "page" : undefined}
            onClick={() => setProductLocale(locale, false)}
            className={`rounded-sm border px-2 py-1 font-mono text-[0.625rem] uppercase tracking-wider transition-snap ${active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </a>
        );
      })}
    </div>
  );
}
