import {
  DEFAULT_LOCALE,
  LOCALE_CONFIG,
  type SupportedLocale,
  isSupportedLocale,
  localeForBrowserTag,
  localeFromPath,
} from "@/i18n/locales";
import { runtimeLocalizedPath } from "@/i18n/runtime-navigation";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";

function browserSuggestion(): SupportedLocale | null {
  if (typeof navigator === "undefined") return null;
  for (const tag of navigator.languages?.length
    ? navigator.languages
    : [navigator.language]) {
    const locale = localeForBrowserTag(tag);
    if (locale) return locale;
  }
  return null;
}

export function LanguageSuggestionBanner() {
  const location = useLocation();
  const [suggested, setSuggested] = useState<SupportedLocale | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localeFromPath(location.pathname)) {
      setSuggested(null);
      return;
    }
    let stored: SupportedLocale | null = null;
    try {
      const value = localStorage.getItem("chessanvil.locale");
      if (isSupportedLocale(value)) stored = value;
    } catch {
      stored = null;
    }
    const candidate = stored ?? browserSuggestion();
    setSuggested(candidate && candidate !== DEFAULT_LOCALE ? candidate : null);
  }, [location.pathname]);

  if (!suggested || dismissed || localeFromPath(location.pathname)) return null;
  const config = LOCALE_CONFIG[suggested];
  const href =
    runtimeLocalizedPath("site.home", suggested) ?? `/${config.urlPrefix}`;
  const text = config.ui.suggestion;

  return (
    <aside
      className="border-b border-border bg-secondary/60"
      aria-label="Language suggestion"
      data-ocid="language_suggestion"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <span className="text-muted-foreground">{text.text}</span>
        <div className="flex items-center gap-2">
          <a
            href={href}
            hrefLang={config.hreflang}
            onClick={() => {
              try {
                localStorage.setItem("chessanvil.locale", suggested);
              } catch {
                /* optional preference */
              }
            }}
            className="font-mono font-semibold uppercase tracking-wider text-primary hover:underline"
          >
            {text.action}
          </a>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            {text.dismiss}
          </button>
        </div>
      </div>
    </aside>
  );
}
