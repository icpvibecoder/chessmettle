import runtimeJson from "@/data/i18n/runtime-locales.json";
import type { SupportedLocale } from "@/i18n/locales";
import { runtimeLocalizedPath } from "@/i18n/runtime-navigation";

type TaskTarget = "play" | "analysis" | "training";
const taskById = new Map(
  Object.entries(
    (runtimeJson as { taskTargets: Record<string, TaskTarget | null> })
      .taskTargets,
  ),
);

/** Registry-backed handoff from localized discovery pages to real product tasks. */
export function localizedTaskHref(
  id: string,
  locale: SupportedLocale,
): string | null {
  const lang = encodeURIComponent(locale);
  const target = taskById.get(id);
  if (target === "play") return `/play/computer?lang=${lang}&from=localized`;
  if (target === "analysis") return `/analysis?lang=${lang}&from=localized`;
  if (target === "training") return `/training?lang=${lang}&from=localized`;
  return null;
}

export function localizedNavigationHref(
  id: string,
  locale: SupportedLocale,
): string {
  return (
    localizedTaskHref(id, locale) ??
    runtimeLocalizedPath(id, locale) ??
    `/${locale}`
  );
}
