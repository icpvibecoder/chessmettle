import { PageLayout } from "@/components/layout/PageLayout";
import { ResponsiveDisclosure } from "@/components/layout/ResponsiveDisclosure";
import { CalculationTrainerV2 } from "@/components/training/CalculationTrainerV2";
import { GameImportPanel } from "@/components/training/GameImportPanel";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useMistakeLibrary } from "@/hooks/use-mistake-library";
import { useReviewLedger } from "@/hooks/use-review-ledger";
import { useSeo } from "@/hooks/use-seo";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import { localizedPatternLabel } from "@/i18n/chess-patterns";
import { productHref, useProductLocale, useProductUi } from "@/i18n/product-ui";
import { findSimilarMistakes } from "@/lib/player/personal-chess-brain";
import {
  trackFirstProductEvent,
  trackProductEvent,
} from "@/lib/product-analytics";
import { buildAdaptiveTrainingPlan } from "@/lib/training/adaptive-training";
import type { StoredMistake } from "@/lib/training/mistake-library";
import {
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  Target,
} from "lucide-react";
import { Suspense, lazy, useMemo, useState } from "react";

const AdvancedTrainingWorkspace = lazy(
  () => import("@/components/training/AdvancedTrainingWorkspace"),
);

const STARTER_DRILL = {
  fen: "6k1/6pp/7Q/8/8/2B5/6PP/6K1 w - - 0 1",
  solution: ["h6g7"],
} as const;

function dueHeading(
  locale: string,
  count: number,
  ui: Record<string, string>,
): string {
  if (count === 0) return ui.queueClear ?? "Queue clear";
  if (locale === "fr")
    return `${count} position${count === 1 ? "" : "s"} à revoir`;
  if (locale === "ru")
    return `${count} ${count === 1 ? "позиция" : count < 5 ? "позиции" : "позиций"} к повторению`;
  if (locale === "zh-hans") return `${count} 个待复习局面`;
  return `${count} position${count === 1 ? "" : "s"} due`;
}

function planMessage(
  locale: string,
  plan: ReturnType<typeof buildAdaptiveTrainingPlan>,
  ui: Record<string, string>,
): string {
  const focus = plan.focusPattern?.label;
  if (plan.totalDue > 0 && focus) {
    const localized = localizedPatternLabel(
      plan.focusPattern?.pattern ?? "calculation",
      locale,
    );
    return (
      ui.planDueMessage ?? "{count} positions are due. Current focus: {focus}."
    )
      .replace("{count}", String(plan.totalDue))
      .replace("{focus}", localized);
  }
  if (focus) {
    return (
      ui.planFocusMessage ??
      "Current focus: {focus}. The next personal position will appear when due."
    ).replace(
      "{focus}",
      localizedPatternLabel(
        plan.focusPattern?.pattern ?? "calculation",
        locale,
      ),
    );
  }
  return (
    ui.planEmptyMessage ??
    "No personal positions are due yet. Start with the sample drill, then import or analyze a game to personalize the queue."
  );
}

export function TrainingPage() {
  const locale = useProductLocale();
  const ui = useProductUi().training;
  useSeo({
    title: ui.seoTitle ?? "Adaptive chess training",
    description:
      ui.seoDescription ??
      "A private daily training queue built from your own reviewed chess mistakes, recurring tactical themes and opening practice.",
    path: "/training",
    noindex: true,
  });
  const library = useMistakeLibrary();
  const ledger = useReviewLedger();
  const { progress, addAnalysisMistakes } = useTrainingProgress();
  const plan = useMemo(
    () => buildAdaptiveTrainingPlan(library.items, progress),
    [library.items, progress],
  );
  const [active, setActive] = useState<StoredMistake | null>(
    () => plan.due[0] ?? null,
  );
  const [starterCompleted, setStarterCompleted] = useLocalStorage<boolean>(
    "chessanvil.activation.starter.v1",
    false,
  );
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const hash = window.location.hash.slice(1);
    return new Set([
      "player-intelligence",
      "adaptive-coach",
      "personal-chess-brain",
      "personal-chess-graph",
      "adaptive-mastery",
      "closed-loop-improvement",
      "chess-mri",
      "meta-coach",
      "meta-coach-omega",
      "player-learning-lab",
      "competitive-intelligence",
      "category-expansion",
      "independent-benchmarks",
      "otb-companion",
      "position-dna",
      "thinking-lab",
      "practical-chess-lab",
      "tournament-prep",
    ]).has(hash);
  });
  const similarPositions = useMemo(
    () => (active ? findSimilarMistakes(active.fen, library.items, 4) : []),
    [active, library.items],
  );

  const complete = (id: string, solved: boolean) => {
    if (!solved) {
      library.recordAttempt(id, false);
      return;
    }
    trackProductEvent("training_completed", {
      source: "adaptive-drill-solved",
      entry: "training.adaptive",
    });
    trackFirstProductEvent("first_training_session", {
      source: "completed-adaptive-drill",
      entry: "training.adaptive",
    });
    library.recordAttempt(id, true);
    const next = plan.due.find((item) => item.id !== id) ?? null;
    setActive(next);
  };

  return (
    <PageLayout
      eyebrow={ui.eyebrow}
      title={ui.title}
      description={ui.description}
      breadcrumbs={[
        { label: ui.home ?? "Home", href: `/${locale}` },
        { label: ui.breadcrumb ?? "Training" },
      ]}
      width="wide"
      actions={
        <>
          <a
            href={productHref("/intelligence", locale)}
            className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
          >
            {ui.intelligence ?? "Intelligence"}
          </a>
          <a
            href={productHref("/training/mistakes", locale)}
            className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
          >
            {ui.mistakeLibrary ?? "Mistake library"}
          </a>
        </>
      }
    >
      {active ? (
        <section className="mt-6 surface-forged rounded-sm p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-eyebrow">{ui.due}</p>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase">
                {localizedPatternLabel(active.pattern, locale)}
              </h2>
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
                {locale === "en"
                  ? active.explanation
                  : (ui.personalDrillHint ??
                    "This position comes from your own review. Find the strongest continuation before revealing it.")}
              </p>
            </div>
            <span className="font-mono text-xs uppercase text-muted-foreground">
              {ui.interval ?? "interval"} {active.intervalDays || 0}d ·{" "}
              {ui.streak ?? "streak"} {active.streak}
            </span>
          </div>
          <PositionTrainer
            key={`${active.id}-${active.attempts}`}
            fen={active.fen}
            solution={[active.bestMove]}
            title={ui.drill}
            onStart={() => {
              trackProductEvent("task_started", {
                source: "adaptive-drill",
                entry: "training.adaptive",
              });
              trackProductEvent("training_started", {
                source: "adaptive-drill",
                entry: "training.adaptive",
              });
            }}
            onProgress={(event) => {
              if (!event.correct)
                trackProductEvent("training_attempt_failed", {
                  source: "adaptive-drill",
                  entry: "training.adaptive",
                });
            }}
            onReveal={() =>
              trackProductEvent("training_revealed", {
                source: "adaptive-drill",
                entry: "training.adaptive",
              })
            }
            onAbandon={() =>
              trackProductEvent("training_abandoned", {
                source: "adaptive-drill",
                entry: "training.adaptive",
              })
            }
            onAttempt={(solved) => complete(active.id, solved)}
          />
          {similarPositions.length ? (
            <div className="mt-4">
              <p className="label-eyebrow">
                {ui.similarPositions ?? "Similar positions from your memory"}
              </p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {similarPositions.map(({ item, score, reasons }) => (
                  <button
                    key={item.id}
                    type="button"
                    className="surface-engraved rounded-sm p-3 text-left hover:border-primary"
                    onClick={() => setActive(item)}
                  >
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold">
                        {localizedPatternLabel(item.pattern, locale)}
                      </p>
                      <span className="font-mono text-xs">
                        {score}% {ui.similar ?? "similar"}
                      </span>
                    </div>
                    {locale === "en" ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {reasons.slice(0, 3).join(" · ")}
                      </p>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          className="mt-6 surface-forged rounded-sm p-5"
          data-ocid="training.starter_drill.panel"
        >
          <div className="mb-4 max-w-3xl">
            <p className="label-eyebrow">
              {ui.starterEyebrow ?? "Starter drill"}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              {starterCompleted
                ? (ui.starterSuccessTitle ?? "First drill complete")
                : (ui.starterTitle ??
                  "Win a position before importing anything")}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {starterCompleted
                ? (ui.starterSuccessBody ??
                  "Good. Now personalize the loop with one of your own games.")
                : (ui.starterBody ??
                  "White to move. Find the forced finish. No account, PGN or corpus download is required.")}
            </p>
          </div>
          {!starterCompleted ? (
            <PositionTrainer
              fen={STARTER_DRILL.fen}
              solution={[...STARTER_DRILL.solution]}
              title={ui.starterTrainerTitle ?? ui.drill}
              onStart={() => {
                trackProductEvent("onboarding_start", {
                  source: "starter-drill",
                  entry: "training.starter",
                });
                trackProductEvent("task_started", {
                  source: "starter-drill",
                  entry: "training.starter",
                });
                trackProductEvent("training_started", {
                  source: "starter-drill",
                  entry: "training.starter",
                });
              }}
              onProgress={(event) => {
                if (!event.correct)
                  trackProductEvent("training_attempt_failed", {
                    source: "starter-drill",
                    entry: "training.starter",
                  });
              }}
              onReveal={() =>
                trackProductEvent("training_revealed", {
                  source: "starter-drill",
                  entry: "training.starter",
                })
              }
              onAbandon={() =>
                trackProductEvent("training_abandoned", {
                  source: "starter-drill",
                  entry: "training.starter",
                })
              }
              onAttempt={(solved) => {
                if (!solved) return;
                setStarterCompleted(true);
                trackProductEvent("training_completed", {
                  source: "starter-drill-solved",
                  entry: "training.starter",
                });
                trackFirstProductEvent("first_training_session", {
                  source: "starter-drill-completed",
                  entry: "training.starter",
                });
              }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href={productHref("/analysis", locale)}
                className="surface-engraved rounded-sm p-4 hover:border-primary"
              >
                <p className="label-eyebrow">
                  {ui.nextReviewEyebrow ?? "Next"}
                </p>
                <p className="mt-1 font-display font-bold uppercase">
                  {ui.reviewOwnGame ?? "Review one of your games"}
                </p>
              </a>
              <a
                href={productHref("/play/computer", locale)}
                className="surface-engraved rounded-sm p-4 hover:border-primary"
              >
                <p className="label-eyebrow">{ui.nextPlayEyebrow ?? "Or"}</p>
                <p className="mt-1 font-display font-bold uppercase">
                  {ui.playToGenerate ?? "Play to generate new positions"}
                </p>
              </a>
            </div>
          )}
        </section>
      )}

      <section
        className="mt-6 surface-forged rounded-sm p-4"
        data-ocid="training.daily_plan"
      >
        <div className="flex items-start gap-3">
          <BrainCircuit
            className="mt-0.5 h-6 w-6 text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="label-eyebrow">{ui.dailyPlan ?? "Daily plan"}</p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              {dueHeading(locale, plan.totalDue, ui)}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {planMessage(locale, plan, ui)}
            </p>
          </div>
        </div>
        <div className="training-status-rail mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-engraved rounded-sm p-3">
            <CalendarClock className="h-4 w-4 text-primary" />
            <p className="mt-2 label-eyebrow">{ui.dueCount ?? "Due"}</p>
            <p className="mt-1 font-display text-2xl font-bold">
              {plan.totalDue}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-3">
            <Target className="h-4 w-4 text-primary" />
            <p className="mt-2 label-eyebrow">
              {ui.dailyTarget ?? "Daily target"}
            </p>
            <p className="mt-1 font-display text-2xl font-bold">
              {plan.dailyTarget}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-3">
            <Dumbbell className="h-4 w-4 text-primary" />
            <p className="mt-2 label-eyebrow">
              {ui.primaryWeakness ?? "Primary weakness"}
            </p>
            <p className="mt-1 font-display text-sm font-bold uppercase">
              {plan.focusPattern
                ? localizedPatternLabel(plan.focusPattern.pattern, locale)
                : (ui.notEnoughData ?? "Not enough data")}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-3">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <p className="mt-2 label-eyebrow">
              {ui.puzzleSignal ?? "Puzzle signal"}
            </p>
            <p className="mt-1 font-display text-sm font-bold uppercase">
              {plan.puzzleTheme
                ? locale === "en"
                  ? plan.puzzleTheme.theme
                  : (ui.puzzleWeaknessDetected ??
                    "Weak tactical theme detected")
                : (ui.noWeakTheme ?? "No weak theme")}
            </p>
          </div>
        </div>
      </section>

      {active?.fen ? (
        <ResponsiveDisclosure
          title={ui.calculationProfile ?? "Calculation profile"}
          description={
            ui.calculationProfileHint ??
            "Open the deeper calculation exercise for this position."
          }
          className="mt-6"
          ocid="training.calculation_disclosure"
        >
          <CalculationTrainerV2 key={active.fen} fen={active.fen} />
        </ResponsiveDisclosure>
      ) : null}

      <ResponsiveDisclosure
        title={ui.importGame ?? "Import a game"}
        description={
          ui.importGameHint ??
          "Add PGN evidence when you are ready to personalize the queue."
        }
        className="mt-6"
        ocid="training.import_disclosure"
      >
        <GameImportPanel
          onAddMistakes={library.addReview}
          onAddAnalysisMistakes={addAnalysisMistakes}
          onAddReview={ledger.upsert}
        />
      </ResponsiveDisclosure>

      <ResponsiveDisclosure
        id="advanced-intelligence"
        title={ui.advanced}
        description={ui.advancedHint}
        className="mt-6"
        mobileDefaultOpen={advancedOpen}
        lazyMount
        onOpenChange={(open) => {
          if (open) setAdvancedOpen(true);
        }}
        ocid="training.advanced_disclosure"
      >
        <Suspense
          fallback={
            <p className="surface-engraved rounded-sm p-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              {ui.loadingAdvanced ?? "Loading advanced workspace…"}
            </p>
          }
        >
          <AdvancedTrainingWorkspace
            active={active}
            onSelectActive={setActive}
          />
        </Suspense>
      </ResponsiveDisclosure>

      {plan.due.length > 1 ? (
        <ResponsiveDisclosure
          title={ui.upNext ?? "Up next"}
          description={
            ui.upNextHint ??
            "Choose another due position without extending the main training flow."
          }
          className="mt-6"
          ocid="training.up_next_disclosure"
        >
          <div className="grid gap-3 md:grid-cols-2">
            {plan.due
              .filter((item) => item.id !== active?.id)
              .slice(0, 6)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="surface-engraved rounded-sm p-4 text-left hover:border-primary"
                  onClick={() => setActive(item)}
                >
                  <p className="font-display font-semibold uppercase">
                    {localizedPatternLabel(item.pattern, locale)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {Math.round(item.lossCp)}cp · {ui.seen ?? "seen"}{" "}
                    {item.occurrences}×
                  </p>
                </button>
              ))}
          </div>
        </ResponsiveDisclosure>
      ) : null}
    </PageLayout>
  );
}
