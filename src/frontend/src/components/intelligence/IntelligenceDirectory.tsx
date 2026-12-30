import { Input } from "@/components/ui/input";
import {
  INTELLIGENCE_CATEGORIES,
  INTELLIGENCE_DIRECTORY,
  type IntelligenceCategory,
} from "@/data/intelligence-directory";
import { intelligenceUi } from "@/i18n/intelligence-ui";
import { productHref, useProductLocale } from "@/i18n/product-ui";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  BrainCircuit,
  ChartNoAxesCombined,
  FlaskConical,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { useMemo, useState } from "react";

const CATEGORY_ICONS = {
  diagnose: ChartNoAxesCombined,
  plan: BrainCircuit,
  train: Target,
  prepare: ShieldCheck,
  evidence: FlaskConical,
} satisfies Record<IntelligenceCategory, typeof BrainCircuit>;

function destination(
  href: string,
  locale: ReturnType<typeof useProductLocale>,
) {
  if (
    href.startsWith("/training") ||
    href.startsWith("/analysis") ||
    href.startsWith("/intelligence") ||
    href.startsWith("/reference")
  ) {
    return productHref(href, locale);
  }
  return href;
}

export function IntelligenceDirectory({
  compact = false,
}: { compact?: boolean }) {
  const locale = useProductLocale();
  const ui = intelligenceUi(locale);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | IntelligenceCategory>("all");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return INTELLIGENCE_DIRECTORY.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!needle) return true;
      return [
        item.title,
        item.shortTitle,
        item.summary,
        item.category,
        ...item.tags,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [category, query]);

  return (
    <section
      id="system-directory"
      className="scroll-mt-24 surface-forged rounded-sm p-4 sm:p-5"
      data-ocid="intelligence.directory"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">{ui.directoryEyebrow}</p>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold uppercase sm:text-2xl">
            {ui.directoryTitle}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {ui.directoryBody}
          </p>
        </div>
        <span className="rounded-sm border-2 border-border px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
          {results.length}/{INTELLIGENCE_DIRECTORY.length} {ui.shown}
        </span>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="relative block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />

          <Input
            aria-label={ui.searchLabel}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ui.searchPlaceholder}
            className="h-11 border-2 pl-10"
            data-ocid="intelligence.directory.search"
          />
        </div>
        <div
          className="mobile-action-rail flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:justify-end lg:overflow-visible lg:pb-0"
          aria-label={ui.filterLabel}
        >
          {INTELLIGENCE_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={cn(
                "shrink-0 rounded-sm border-2 px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-wider transition-snap",
                category === item.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
              aria-pressed={category === item.id}
            >
              {item.id === "all"
                ? ui.categoryAll
                : item.id === "diagnose"
                  ? ui.categoryDiagnose
                  : item.id === "plan"
                    ? ui.categoryPlan
                    : item.id === "train"
                      ? ui.categoryTrain
                      : item.id === "prepare"
                        ? ui.categoryPrepare
                        : ui.categoryEvidence}
            </button>
          ))}
        </div>
      </div>

      <div
        className={cn(
          "mt-4 grid gap-3",
          compact
            ? "md:grid-cols-2 xl:grid-cols-3"
            : "md:grid-cols-2 xl:grid-cols-4",
        )}
      >
        {results.map((item) => {
          const Icon = CATEGORY_ICONS[item.category];
          return (
            <a
              key={item.id}
              href={destination(item.href, locale)}
              className="surface-engraved group flex min-h-48 flex-col rounded-sm p-4 transition-snap hover:border-primary"
              data-feature-id={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <span className="font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
                  {item.category === "diagnose"
                    ? ui.categoryDiagnose
                    : item.category === "plan"
                      ? ui.categoryPlan
                      : item.category === "train"
                        ? ui.categoryTrain
                        : item.category === "prepare"
                          ? ui.categoryPrepare
                          : ui.categoryEvidence}
                </span>
              </div>
              <h3 className="mt-4 font-display text-base font-semibold uppercase">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-xs leading-5 text-muted-foreground">
                {locale === "en"
                  ? item.summary
                  : ui.categoryDescriptions[item.category]}
              </p>
              {locale === "en" ? (
                <p className="mt-3 border-t border-border/70 pt-3 text-[0.6875rem] leading-5 text-muted-foreground">
                  {item.evidenceNote}
                </p>
              ) : null}
              <span className="mt-3 inline-flex items-center gap-2 font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-primary">
                {ui.openSystem}{" "}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </a>
          );
        })}
      </div>

      {!results.length ? (
        <div className="mt-4 rounded-sm border-2 border-dashed border-border p-5 text-sm text-muted-foreground">
          {ui.empty}
        </div>
      ) : null}
    </section>
  );
}
