import {
  DEFAULT_LOCALE,
  LOCALE_CONFIG,
  type SupportedLocale,
} from "@/i18n/locales";
import { Link } from "@tanstack/react-router";

export function EditorialTrustBlock({
  locale = DEFAULT_LOCALE,
}: { locale?: SupportedLocale }) {
  const fallback = LOCALE_CONFIG[DEFAULT_LOCALE]?.ui.editorial;
  const copy = LOCALE_CONFIG[locale]?.ui.editorial ?? fallback;
  if (!copy) return null;
  return (
    <aside
      className="surface-engraved mt-8 rounded-sm p-5"
      aria-label={copy.eyebrow}
    >
      <p className="label-eyebrow">{copy.eyebrow}</p>
      <h2 className="mt-1 font-display text-lg font-bold uppercase">
        {copy.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {copy.body}
      </p>
      <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs uppercase tracking-wider">
        <Link to="/methodology" className="text-primary underline">
          {copy.methodology}
        </Link>
        <Link to="/editorial-policy" className="text-primary underline">
          {copy.policy}
        </Link>
        <Link to="/contact" className="text-primary underline">
          {copy.correction}
        </Link>
      </div>
    </aside>
  );
}
