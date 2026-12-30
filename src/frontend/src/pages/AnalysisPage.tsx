import {
  EMPTY_PRE_REVEAL_DRAFT,
  type PreRevealDraft,
  RecallBeforeRevealPanel,
} from "@/components/analysis/RecallBeforeRevealPanel";
import { ChessBoard } from "@/components/chess/ChessBoard";
import { PageLayout } from "@/components/layout/PageLayout";
import { ResponsiveDisclosure } from "@/components/layout/ResponsiveDisclosure";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useMistakeLibrary } from "@/hooks/use-mistake-library";
import { useRepertoire } from "@/hooks/use-repertoire";
import { useReviewLedger } from "@/hooks/use-review-ledger";
import { useSeo } from "@/hooks/use-seo";
import { useStockfish } from "@/hooks/use-stockfish";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import { localizedPatternLabel } from "@/i18n/chess-patterns";
import { productHref, useProductLocale, useProductUi } from "@/i18n/product-ui";
import {
  type AnalyzedMove,
  centipawnLoss,
  classifyLoss,
  isObjectiveReviewQualified,
  qualifiedWhitePerspective,
  replayPgn,
} from "@/lib/chess/analysis";
import { detectTacticalMotifs } from "@/lib/chess/analysis-intelligence";
import { requireStrictFen } from "@/lib/chess/fen-validation";
import { createInitialState } from "@/lib/chess/game-controller";
import { buildGameReview } from "@/lib/chess/game-review";
import { explainBlunderCausality } from "@/lib/chess/human-intelligence";
import { recognizeOpening } from "@/lib/chess/opening-recognition";
import { formatEvaluation } from "@/lib/chess/stockfish-adapter";
import type {
  Color,
  EngineEvaluation,
  EngineLevel,
  GameState,
} from "@/lib/chess/types";
import {
  captureCriticalMomentMemory,
  captureRecallBeforeReveal,
  subjectiveGameKey,
} from "@/lib/intelligence/subjective-evidence";
import type { Phase45PositionContext } from "@/lib/phase45/types";
import { buildPlayerIntelligence } from "@/lib/player/player-intelligence";
import { buildReviewLedgerRecord } from "@/lib/player/review-ledger";
import {
  linkOtbRecall,
  markOtbReviewed,
} from "@/lib/preparation/otb-companion";
import {
  trackFirstProductEvent,
  trackProductEvent,
} from "@/lib/product-analytics";
import { repertoireStatus } from "@/lib/repertoire/repertoire";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  BookMarked,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hammer,
  Library,
  Loader2,
  Save,
  Target,
} from "lucide-react";
import { Suspense, lazy, useEffect, useMemo, useState } from "react";

const ANALYSIS_LEVEL: EngineLevel = {
  id: "analysis",
  name: "Analysis",
  description: "Responsive move-by-move review depth.",
  elo: 2200,
  depth: 9,
  moveTimeMs: 220,
  randomness: 0,
};

const MAX_REVIEW_PLIES = 60;
const SAMPLE_PGN = `[Event "ChessMettle demo — punish a blunder"]\n[White "Demo Player"]\n[Black "Demo Opponent"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7# 1-0`;

const DeepAnalysisPanel = lazy(() =>
  import("@/components/analysis/DeepAnalysisPanel").then((module) => ({
    default: module.DeepAnalysisPanel,
  })),
);
const ConversionDefensePanel = lazy(() =>
  import("@/components/analysis/ConversionDefensePanel").then((module) => ({
    default: module.ConversionDefensePanel,
  })),
);

function EvalGraph({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const width = 720;
  const height = 160;
  const clamp = (value: number) => Math.max(-600, Math.min(600, value));
  const coords = points
    .map((value, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height / 2 - (clamp(value) / 600) * (height / 2 - 10);
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <div
      className="surface-engraved overflow-hidden rounded-sm p-3"
      aria-label="Evaluation graph"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-40 w-full"
        role="img"
        aria-label="White evaluation over the analyzed moves"
      >
        <line
          x1="0"
          x2={width}
          y1={height / 2}
          y2={height / 2}
          stroke="currentColor"
          opacity="0.2"
        />
        <polyline
          points={coords}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-primary"
        />
      </svg>
    </div>
  );
}

export function AnalysisPage() {
  const locale = useProductLocale();
  const ui = useProductUi().analysis;
  const sharedFen =
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("fen") ?? "").slice(
          0,
          200,
        );
  useSeo({
    title: "Chess game analysis with Stockfish",
    description:
      "Paste a PGN or FEN and review critical moves, MultiPV candidates, position intelligence, exact endgame data, opening statistics and engine-native explanations.",
    path: "/analysis",
    noindex: Boolean(sharedFen),
  });
  const {
    evaluate,
    isReady,
    lastEvaluationProvenance,
    lastEvaluationFallback,
  } = useStockfish();
  const {
    progress: trainingProgress,
    history: trainingHistory,
    addAnalysisMistakes,
  } = useTrainingProgress();
  const mistakeLibrary = useMistakeLibrary();
  const repertoire = useRepertoire();
  const reviewLedger = useReviewLedger();
  const playerModel = useMemo(
    () =>
      buildPlayerIntelligence({
        records: reviewLedger.records,
        mistakes: mistakeLibrary.items,
        progress: trainingProgress,
        history: trainingHistory,
      }),
    [
      reviewLedger.records,
      mistakeLibrary.items,
      trainingProgress,
      trainingHistory,
    ],
  );
  const [pgn, setPgn] = useState("");
  const [fen, setFen] = useState(sharedFen);
  const [analysis, setAnalysis] = useState<AnalyzedMove[]>([]);
  const [baseEval, setBaseEval] = useState<EngineEvaluation | null>(null);
  const [position, setPosition] = useState<GameState>(() =>
    createInitialState(),
  );
  const [phase45BaseContext, setPhase45BaseContext] =
    useState<Phase45PositionContext>(() => ({
      fen: createInitialState().fen,
      origin: "startpos",
      movesUci: [],
      historyComplete: true,
    }));
  const [activePly, setActivePly] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [mode, setMode] = useState<"pgn" | "fen">(sharedFen ? "fen" : "pgn");
  const [reviewColor, setReviewColor] = useState<Color>("white");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [modelNotice, setModelNotice] = useState<string | null>(null);
  const [practice, setPractice] = useState<{
    fen: string;
    solution: string[];
  } | null>(null);
  const [preRevealDraft, setPreRevealDraft] = useState<PreRevealDraft>(
    EMPTY_PRE_REVEAL_DRAFT,
  );
  const [preRevealLocked, setPreRevealLocked] = useState(false);
  const [otbSourceId, setOtbSourceId] = useState<string | null>(null);
  const [reviewEvidenceEligible, setReviewEvidenceEligible] = useState(false);

  useEffect(() => {
    if (sharedFen || typeof window === "undefined") return;
    const imported = window.sessionStorage.getItem("chessanvil.analysis.pgn");
    if (!imported) return;
    setPgn(imported.slice(0, 100_000));
    setMode("pgn");
    const otbId = window.sessionStorage.getItem("chessanvil.analysis.otb-id");
    setOtbSourceId(otbId);
    window.sessionStorage.removeItem("chessanvil.analysis.pgn");
    window.sessionStorage.removeItem("chessanvil.analysis.otb-id");
  }, [sharedFen]);

  const opening = useMemo(
    () => recognizeOpening(analysis.map((item) => item.move)),
    [analysis],
  );
  const review = useMemo(() => buildGameReview(analysis), [analysis]);
  const personalReview = useMemo(
    () => buildGameReview(analysis, reviewColor),
    [analysis, reviewColor],
  );
  const reviewQualified = useMemo(
    () => reviewEvidenceEligible && isObjectiveReviewQualified(analysis),
    [analysis, reviewEvidenceEligible],
  );
  const phaseSignals = useMemo(() => {
    const rated = personalReview.phaseReviews.filter(
      (phase) => phase.moves > 0,
    );
    if (!rated.length) return { strongest: null, weakest: null };
    return {
      strongest: rated.reduce((best, phase) =>
        phase.score > best.score ? phase : best,
      ),
      weakest: rated.reduce((worst, phase) =>
        phase.score < worst.score ? phase : worst,
      ),
    };
  }, [personalReview.phaseReviews]);
  const repertoireReview = useMemo(
    () =>
      repertoireStatus(
        analysis.map((item) => item.move),
        reviewColor,
        repertoire.entries,
      ),
    [analysis, repertoire.entries, reviewColor],
  );
  const points = useMemo(() => {
    const values: number[] = [];
    if (baseEval) {
      const startFen = analysis[0]?.beforeFen ?? createInitialState().fen;
      const value = qualifiedWhitePerspective(startFen, baseEval);
      if (value !== null) values.push(value);
    }
    for (const item of analysis) {
      if (item.afterEvaluation) {
        const value = qualifiedWhitePerspective(
          item.afterFen,
          item.afterEvaluation,
        );
        if (value !== null) values.push(value);
      }
    }
    return values;
  }, [analysis, baseEval]);

  const runAnalysis = async (request?: { demoPgn?: string }) => {
    const analysisMode = request?.demoPgn ? "pgn" : mode;
    const analysisPgn = request?.demoPgn ?? pgn;
    const analysisFen = fen;
    if (request?.demoPgn) {
      setMode("pgn");
      setPgn(request.demoPgn);
      setPreRevealDraft(EMPTY_PRE_REVEAL_DRAFT);
      setPreRevealLocked(false);
      trackProductEvent("onboarding_start", {
        source: "demo-analysis",
        entry: "analysis.demo",
      });
    }
    if (analysisMode === "pgn" && !analysisPgn.trim()) {
      setError(ui.emptyInput ?? "Paste a PGN or run the demo game first.");
      return;
    }
    if (analysisMode === "fen" && !analysisFen.trim()) {
      setError(ui.emptyFen ?? "Paste a FEN before running position analysis.");
      return;
    }
    if (analysisMode === "pgn" && !preRevealLocked) {
      const hasRecall =
        [
          preRevealDraft.whereGameChanged,
          preRevealDraft.worriedMove,
          preRevealDraft.uncertainty,
          preRevealDraft.alternativesConsidered,
          preRevealDraft.intendedPlan,
          preRevealDraft.criticalNote,
        ].some((value) => value.trim().length > 0) ||
        preRevealDraft.tags.length > 0;
      if (hasRecall) {
        const gameKey = subjectiveGameKey(analysisPgn);
        const recall = captureRecallBeforeReveal({
          gameKey,
          whereGameChanged: preRevealDraft.whereGameChanged,
          worriedMove: preRevealDraft.worriedMove,
          uncertainty: preRevealDraft.uncertainty,
          alternativesConsidered: preRevealDraft.alternativesConsidered,
          intendedPlan: preRevealDraft.intendedPlan,
        });
        if (otbSourceId) linkOtbRecall(otbSourceId, recall.id);
        if (preRevealDraft.tags.length || preRevealDraft.criticalNote.trim()) {
          captureCriticalMomentMemory({
            gameKey,
            note: preRevealDraft.criticalNote,
            tags: preRevealDraft.tags,
            captureOrder: "before-engine",
          });
        }
        setPreRevealLocked(true);
      }
    }
    trackProductEvent("task_started", {
      source:
        analysisMode === "fen"
          ? "fen-analysis"
          : request?.demoPgn
            ? "demo-analysis"
            : "pgn-analysis",
      entry:
        analysisMode === "fen"
          ? "analysis.fen"
          : request?.demoPgn
            ? "analysis.demo"
            : "analysis.pgn",
    });
    setRunning(true);
    setError(null);
    setSavedNotice(null);
    setAnalysis([]);
    setReviewEvidenceEligible(false);
    setProgress({ done: 0, total: 0 });
    try {
      if (analysisMode === "fen") {
        const state = createInitialState(requireStrictFen(analysisFen));
        const context: Phase45PositionContext = {
          fen: state.fen,
          origin: "fen",
          baseFen: state.fen,
          movesUci: [],
          // A standalone FEN preserves its six fields but cannot establish
          // repetition history before the import.
          historyComplete: false,
        };
        const evaluation = await evaluate(state.fen, ANALYSIS_LEVEL, {
          mode: "deep",
          context,
        });
        setPhase45BaseContext(context);
        setPosition(state);
        setBaseEval(evaluation);
        setActivePly(0);
        trackProductEvent("analysis_completed", {
          source: "fen-analysis",
          entry: "analysis.fen",
        });
        trackFirstProductEvent("first_analysis", {
          source: "fen-analysis",
          entry: "analysis.fen",
        });
        return;
      }

      const replayed = replayPgn(analysisPgn);
      if (replayed.error) throw new Error(replayed.error);
      setReviewEvidenceEligible(replayed.evidenceEligible);
      const limited = replayed.moves.slice(0, MAX_REVIEW_PLIES);
      setProgress({ done: 0, total: limited.length });
      const initial = limited[0]
        ? createInitialState(limited[0].beforeFen)
        : createInitialState(replayed.baseFen);
      const baseContext: Phase45PositionContext = {
        fen: initial.fen,
        origin: replayed.origin,
        baseFen: replayed.origin === "fen" ? replayed.baseFen : undefined,
        movesUci: [],
        historyComplete: replayed.historyComplete,
      };
      setPhase45BaseContext(baseContext);
      const firstEval = await evaluate(initial.fen, ANALYSIS_LEVEL, {
        mode: "deep",
        context: baseContext,
      });
      if (
        !firstEval ||
        qualifiedWhitePerspective(initial.fen, firstEval) === null
      ) {
        throw new Error(
          "Objective engine analysis is unavailable or unqualified. No review score or learning update was created.",
        );
      }
      setBaseEval(firstEval);
      let previousEval = firstEval;
      const results: AnalyzedMove[] = [];
      for (let index = 0; index < limited.length; index += 1) {
        const item = limited[index];
        const afterContext: Phase45PositionContext = {
          ...baseContext,
          fen: item.afterFen,
          movesUci: limited.slice(0, index + 1).map((move) => move.uci),
        };
        const afterEval = await evaluate(item.afterFen, ANALYSIS_LEVEL, {
          mode: "deep",
          context: afterContext,
        });
        const beforeCp = qualifiedWhitePerspective(
          item.beforeFen,
          previousEval,
        );
        const afterCp = qualifiedWhitePerspective(item.afterFen, afterEval);
        if (!afterEval || beforeCp === null || afterCp === null) {
          throw new Error(
            `Objective engine analysis became unavailable or unqualified at ply ${item.ply}. No partial review score or learning update was created.`,
          );
        }
        const lossCp = centipawnLoss(item.mover, beforeCp, afterCp);
        results.push({
          ...item,
          beforeEvaluation: previousEval,
          afterEvaluation: afterEval,
          lossCp,
          quality: classifyLoss(lossCp),
        });
        previousEval = afterEval;
        setProgress({ done: index + 1, total: limited.length });
      }
      setAnalysis(results);
      trackProductEvent("analysis_completed", {
        source: request?.demoPgn ? "demo-analysis" : "pgn-analysis",
        entry: request?.demoPgn ? "analysis.demo" : "analysis.pgn",
      });
      trackFirstProductEvent("first_analysis", {
        source: request?.demoPgn ? "demo-analysis" : "pgn-analysis",
        entry: request?.demoPgn ? "analysis.demo" : "analysis.pgn",
      });
      setPosition(initial);
      setActivePly(0);
    } catch (caught) {
      setAnalysis([]);
      setBaseEval(null);
      setError(
        caught instanceof Error
          ? caught.message
          : (ui.couldNotAnalyze ?? "Could not analyze this position."),
      );
    } finally {
      setRunning(false);
    }
  };

  const showPly = (ply: number) => {
    setActivePly(ply);
    if (ply === 0) {
      const startFen =
        analysis[0]?.beforeFen ?? (fen.trim() || createInitialState().fen);
      setPosition(createInitialState(startFen));
      return;
    }
    const item = analysis[ply - 1];
    if (item) setPosition(createInitialState(item.afterFen));
  };

  const critical = personalReview.insights.filter(
    (item) => item.quality === "mistake" || item.quality === "blunder",
  );
  const selected = activePly > 0 ? analysis[activePly - 1] : null;
  const selectedInsight = activePly > 0 ? review.insights[activePly - 1] : null;
  const activePhase45Context = useMemo<Phase45PositionContext>(
    () => ({
      ...phase45BaseContext,
      fen: position.fen,
      movesUci:
        mode === "pgn"
          ? analysis.slice(0, activePly).map((item) => item.uci)
          : (phase45BaseContext.movesUci ?? []),
    }),
    [activePly, analysis, mode, phase45BaseContext, position.fen],
  );
  const selectedCausality = useMemo(() => {
    if (!selected || !selectedInsight || selected.lossCp < 40) return null;
    const motifs = selectedInsight.bestMoveUci
      ? detectTacticalMotifs(selected.beforeFen, selectedInsight.bestMoveUci)
      : [];
    return explainBlunderCausality({
      playedMove: selected.san,
      bestMove: selectedInsight.bestMoveSan ?? selectedInsight.bestMoveUci,
      lossCp: selected.lossCp,
      patternLabel: selectedInsight.patternLabel,
      motifs,
      player: playerModel,
    });
  }, [selected, selectedInsight, playerModel]);

  return (
    <PageLayout
      eyebrow={ui.eyebrow}
      title={ui.title}
      description={ui.description}
      breadcrumbs={[
        { label: ui.home ?? "Home", href: `/${locale}` },
        { label: ui.breadcrumb ?? "Analyze" },
      ]}
      actions={
        <a
          href={productHref("/intelligence", locale)}
          className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
        >
          {ui.intelligence ?? "Intelligence"}
        </a>
      }
      width="wide"
    >
      <div className="grid gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <ResponsiveDisclosure
          title={ui.inputTitle ?? "Game / position input"}
          description={
            analysis.length > 0
              ? (ui.inputCollapsedHint ??
                "Results are ready. Reopen this to change the PGN or FEN.")
              : undefined
          }
          mobileDefaultOpen={analysis.length === 0}
          className="min-w-0"
          ocid="analysis.input_disclosure"
        >
          <section className="surface-forged rounded-sm p-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={mode === "pgn" ? "default" : "outline"}
                onClick={() => setMode("pgn")}
              >
                {ui.pgnMode ?? "PGN"}
              </Button>
              <Button
                type="button"
                variant={mode === "fen" ? "default" : "outline"}
                onClick={() => setMode("fen")}
              >
                {ui.fenMode ?? "FEN"}
              </Button>
            </div>
            {analysis.length === 0 && !running ? (
              <div
                className="mt-4 rounded-sm border border-primary/40 bg-primary/5 p-3"
                data-ocid="analysis.demo.panel"
              >
                <p className="label-eyebrow">
                  {ui.demoEyebrow ?? "First review"}
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {ui.demoTitle ?? "See ChessMettle find a real blunder"}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {ui.demoBody ??
                    "Run a short built-in game to see the review flow before importing anything of your own."}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 rounded-sm"
                  disabled={!isReady}
                  onClick={() => void runAnalysis({ demoPgn: SAMPLE_PGN })}
                >
                  {ui.demoButton ?? "Run demo analysis"}
                </Button>
              </div>
            ) : null}
            {!isReady && !running ? (
              <output
                className="mt-3 rounded-sm border border-border bg-secondary/50 p-3 text-xs text-muted-foreground"
                data-ocid="analysis.engine_starting"
              >
                {ui.engineStarting ??
                  "Starting the local analysis engine… You can prepare a PGN or FEN while Stockfish loads."}
              </output>
            ) : null}
            {mode === "pgn" ? (
              <Textarea
                className="mt-4 min-h-28 font-mono text-xs sm:min-h-72"
                value={pgn}
                onChange={(event) => {
                  setPgn(event.target.value);
                  setPreRevealLocked(false);
                  setPreRevealDraft(EMPTY_PRE_REVEAL_DRAFT);
                  setOtbSourceId(null);
                }}
                aria-label={ui.pgnAria}
              />
            ) : (
              <Textarea
                className="mt-4 min-h-24 font-mono text-xs sm:min-h-32"
                value={fen}
                onChange={(event) => setFen(event.target.value)}
                placeholder={ui.fenPlaceholder}
                aria-label={ui.fenAria}
              />
            )}
            {mode === "pgn" ? (
              <ResponsiveDisclosure
                title={ui.recallTitle ?? "Recall before reveal"}
                description={
                  ui.recallHint ??
                  "Optional. Save what you were thinking before the engine reveals anything."
                }
                mobileDefaultOpen={preRevealLocked}
                className="mt-3"
                contentClassName="md:pt-0"
                ocid="analysis.recall_disclosure"
              >
                <RecallBeforeRevealPanel
                  value={preRevealDraft}
                  onChange={setPreRevealDraft}
                  locked={preRevealLocked}
                />
              </ResponsiveDisclosure>
            ) : null}
            <Button
              className="mt-4 w-full"
              type="button"
              onClick={() => void runAnalysis()}
              disabled={running || !isReady}
            >
              {running ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Hammer aria-hidden="true" />
              )}
              {running
                ? `${ui.analyzing} ${progress.done}/${progress.total}`
                : ui.run}
            </Button>
            <p className="mt-3 font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {ui.reviewLimit ??
                `Up to ${MAX_REVIEW_PLIES} plies. Explanations combine local Stockfish 19 with deterministic board detectors.`}
            </p>
            {error ? (
              <div
                className="mt-3 rounded-sm border border-destructive/50 bg-destructive/5 p-3"
                role="alert"
                data-ocid="analysis.error_state"
              >
                <p className="font-semibold text-destructive">
                  {ui.analysisErrorTitle ?? "Analysis could not start"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{error}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void runAnalysis({ demoPgn: SAMPLE_PGN })}
                  >
                    {ui.retryDemo ?? "Try demo game"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setError(null);
                      setPgn("");
                      setFen("");
                    }}
                  >
                    {ui.clearInput ?? "Clear input"}
                  </Button>
                </div>
              </div>
            ) : null}

            {analysis.length > 0 ? (
              <div className="mt-5 border-t-2 border-border pt-4">
                <p className="label-eyebrow">{ui.side}</p>
                <div className="mt-2 flex gap-2">
                  {(["white", "black"] as const).map((color) => (
                    <Button
                      key={color === "white" ? ui.white : ui.black}
                      type="button"
                      size="sm"
                      variant={reviewColor === color ? "default" : "outline"}
                      onClick={() => {
                        setReviewColor(color);
                        setSavedNotice(null);
                      }}
                    >
                      {color === "white" ? ui.white : ui.black}
                    </Button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {ui.sideHint ??
                    "Personal scores, saved mistakes, repertoire feedback and training evidence use this side only."}
                </p>
              </div>
            ) : null}
          </section>
        </ResponsiveDisclosure>

        <section className="space-y-4">
          {analysis.length > 0 ? (
            <section className="surface-forged rounded-sm p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="label-eyebrow">{ui.summary}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold uppercase">
                    {ui.scorePrefix ?? "ChessMettle review score"}{" "}
                    {personalReview.reviewScore}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ui.scoreNote ??
                      "A transparent score derived from average centipawn loss. It is not Chess.com Accuracy."}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={productHref("/training/mistakes", locale)}
                    className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:bg-secondary"
                  >
                    <Library className="h-4 w-4" /> {ui.mistakes}
                  </a>
                  <a
                    href={productHref("/training", locale)}
                    className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase hover:bg-secondary"
                  >
                    <Target className="h-4 w-4" /> {ui.train}
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!reviewQualified}
                    onClick={() => {
                      if (!reviewQualified) return;
                      reviewLedger.upsert(
                        buildReviewLedgerRecord({
                          analysis,
                          summary: personalReview,
                          pgn,
                          playerColor: reviewColor,
                          source: "manual",
                          opening: opening
                            ? { slug: opening.slug, name: opening.name }
                            : null,
                          repertoireStatus: repertoireReview.reason,
                        }),
                      );
                      if (otbSourceId) markOtbReviewed(otbSourceId);
                      setModelNotice(
                        otbSourceId
                          ? (ui.reviewSavedOtb ??
                              "Review saved to your private Player Intelligence history and linked to the OTB workflow.")
                          : (ui.reviewSaved ??
                              "Review saved to your private Player Intelligence history."),
                      );
                    }}
                  >
                    <Brain className="h-4 w-4" />{" "}
                    {ui.addPlayerModel ?? "Add to player model"}
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="surface-engraved rounded-sm p-3">
                  <p className="label-eyebrow">{ui.avgLoss ?? "Avg loss"}</p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {personalReview.averageLossCp}cp
                  </p>
                </div>
                <div className="surface-engraved rounded-sm p-3">
                  <p className="label-eyebrow">{ui.bestGood ?? "Best/good"}</p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {personalReview.qualityCounts.best +
                      personalReview.qualityCounts.good}
                  </p>
                </div>
                <div className="surface-engraved rounded-sm p-3">
                  <p className="label-eyebrow">
                    {ui.inaccuracies ?? "Inaccuracies"}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {personalReview.qualityCounts.inaccuracy}
                  </p>
                </div>
                <div className="surface-engraved rounded-sm p-3">
                  <p className="label-eyebrow">
                    {ui.mistakesCount ?? "Mistakes"}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {personalReview.qualityCounts.mistake}
                  </p>
                </div>
                <div className="surface-engraved rounded-sm p-3">
                  <p className="label-eyebrow">{ui.blunders ?? "Blunders"}</p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {personalReview.qualityCounts.blunder}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {personalReview.phaseReviews.map((phase) => (
                  <div
                    key={phase.phase}
                    className="surface-engraved rounded-sm p-3"
                  >
                    <p className="label-eyebrow">{phase.phase}</p>
                    <p className="mt-1 font-display text-xl font-bold">
                      {phase.moves ? phase.score : "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {phase.moves} plies · {phase.averageLossCp}cp avg loss
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
                <span>
                  {ui.strongestPhase ?? "Strongest phase"}:{" "}
                  {phaseSignals.strongest?.phase ?? "—"}
                </span>
                <span>
                  {ui.trainingFocus ?? "Training focus"}:{" "}
                  {phaseSignals.weakest?.phase ?? "—"}
                </span>
                <span>
                  {ui.turningPoint ?? "Turning point"}:{" "}
                  {personalReview.critical
                    ? `ply ${personalReview.critical.ply} · ${personalReview.critical.san}`
                    : "—"}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {ui.engineEvidence ?? "Engine evidence"}:{" "}
                {lastEvaluationProvenance
                  ? `${lastEvaluationProvenance.engineName ?? lastEvaluationProvenance.providerId} · depth ${lastEvaluationProvenance.completedDepth ?? "—"}`
                  : `Quick local analysis · requested depth ${ANALYSIS_LEVEL.depth}`}
                .
              </p>
              {critical.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-border pt-4">
                  <p className="text-sm">
                    {(
                      ui.saveCriticalPrompt ??
                      "Save {count} critical position(s) to your private mistake library."
                    ).replace("{count}", String(critical.length))}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!reviewQualified}
                    onClick={() => {
                      if (!reviewQualified) {
                        setSavedNotice(
                          "This position can be analyzed, but it is not eligible for real-game learning evidence.",
                        );
                        return;
                      }
                      const stored = mistakeLibrary.addReview(
                        critical,
                        opening
                          ? { slug: opening.slug, name: opening.name }
                          : null,
                      );
                      if (!savedNotice && critical.length) {
                        addAnalysisMistakes(critical.length);
                      }
                      if (stored.length)
                        trackProductEvent("mistake_saved", {
                          source: "analysis-critical-positions",
                          entry: "analysis.save-mistakes",
                        });
                      setSavedNotice(
                        (
                          ui.mistakesStored ??
                          "{count} unique mistake position(s) now stored on this device."
                        ).replace("{count}", String(stored.length)),
                      );
                    }}
                  >
                    <Save className="h-4 w-4" />{" "}
                    {ui.saveCritical ?? "Save critical positions"}
                  </Button>
                </div>
              ) : null}
              {savedNotice ? (
                <output
                  className="mt-3 block text-sm text-primary"
                  aria-live="polite"
                >
                  {savedNotice}
                </output>
              ) : null}
              {modelNotice ? (
                <output
                  className="mt-2 block text-sm text-primary"
                  aria-live="polite"
                >
                  {modelNotice}
                </output>
              ) : null}
            </section>
          ) : null}

          {analysis.length > 0 && repertoire.entries.length > 0 ? (
            <section className="surface-engraved rounded-sm p-4">
              <div className="flex items-start gap-3">
                <BookMarked className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="label-eyebrow">Repertoire check</p>
                  {repertoireReview.entry ? (
                    repertoireReview.reason === "player-deviation" ? (
                      <p className="mt-2 text-sm">
                        You followed{" "}
                        <strong>
                          {repertoireReview.entry.openingName} ·{" "}
                          {repertoireReview.entry.lineName}
                        </strong>{" "}
                        for {repertoireReview.matchedPlies} plies, then left
                        your saved line on ply{" "}
                        {repertoireReview.firstDeviationPly}. Expected{" "}
                        <span className="font-mono">
                          {repertoireReview.expectedMove}
                        </span>
                        ; played{" "}
                        <span className="font-mono">
                          {repertoireReview.actualMove}
                        </span>
                        .
                      </p>
                    ) : repertoireReview.reason === "opponent-deviation" ? (
                      <p className="mt-2 text-sm">
                        Your opponent left{" "}
                        <strong>
                          {repertoireReview.entry.openingName} ·{" "}
                          {repertoireReview.entry.lineName}
                        </strong>{" "}
                        after {repertoireReview.matchedPlies} matching plies.
                        This is not counted as your repertoire error.
                      </p>
                    ) : (
                      <p className="mt-2 text-sm">
                        The game stayed inside{" "}
                        <strong>
                          {repertoireReview.entry.openingName} ·{" "}
                          {repertoireReview.entry.lineName}
                        </strong>{" "}
                        for {repertoireReview.matchedPlies} plies.
                      </p>
                    )
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      No saved {reviewColor} line matched this game.
                    </p>
                  )}
                </div>
              </div>
            </section>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[minmax(0,34rem)_1fr]">
            <ChessBoard
              board={position.board}
              orientation="white"
              selected={null}
              legalTargets={[]}
              lastMove={position.lastMove}
              checkSquare={position.checkSquare}
              interactive={false}
              onSelectSquare={() => {}}
            />
            <div className="surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">
                {ui.whyMove ?? "Why this move mattered"}
              </p>
              {selected && selectedInsight ? (
                <>
                  <h2 className="mt-2 text-xl font-bold uppercase">
                    {selected.san}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-sm border-2 border-border px-2 py-1 font-mono text-xs uppercase">
                      {selected.quality}
                    </span>
                    <span className="rounded-sm border-2 border-border px-2 py-1 font-mono text-xs">
                      −{selected.lossCp} cp
                    </span>
                    <span className="rounded-sm border-2 border-border px-2 py-1 font-mono text-xs uppercase">
                      {localizedPatternLabel(selectedInsight.pattern, locale)}
                    </span>
                  </div>
                  <p className="mt-4 text-sm">
                    {locale === "en"
                      ? selectedInsight.explanation
                      : (
                          ui.nativeInsight ??
                          "{move} lost about {loss}cp. Pattern: {pattern}. Compare with {best}."
                        )
                          .replace("{move}", selected.san)
                          .replace(
                            "{loss}",
                            String(Math.round(selected.lossCp)),
                          )
                          .replace(
                            "{pattern}",
                            localizedPatternLabel(
                              selectedInsight.pattern,
                              locale,
                            ),
                          )
                          .replace(
                            "{best}",
                            selectedInsight.bestMoveSan ??
                              selectedInsight.bestMoveUci ??
                              ui.notReturned ??
                              "not returned",
                          )}
                  </p>
                  {selectedCausality && locale === "en" ? (
                    <div className="mt-4 rounded-sm border-2 border-border bg-background/40 p-3">
                      <p className="label-eyebrow">Blunder causality</p>
                      <p className="mt-2 text-sm">
                        {selectedCausality.immediateCause}
                      </p>
                      {selectedCausality.likelyHumanFactor ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {selectedCausality.likelyHumanFactor}
                        </p>
                      ) : null}
                      <p className="mt-2 font-mono text-xs uppercase text-muted-foreground">
                        Training target: {selectedCausality.trainingTarget}
                      </p>
                    </div>
                  ) : null}
                  <div className="mt-4 rounded-sm border-2 border-border bg-background/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="label-eyebrow">
                        {ui.whyBelieve ?? "Why ChessMettle believes this"}
                      </p>
                      <span className="font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
                        {selectedInsight.confidence === "confirmed"
                          ? (ui.boardConfirmed ?? "Board-confirmed motif")
                          : (ui.engineSupported ??
                            "Engine-supported explanation")}
                      </span>
                    </div>
                    {locale === "en" ? (
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                        {selectedInsight.evidence.map((fact) => (
                          <li key={fact} className="flex gap-2">
                            <span aria-hidden="true">•</span>
                            <span>{fact}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {ui.nativeEvidence ??
                          "Concrete board and engine evidence supports this classification."}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="label-eyebrow">
                      {ui.coachCue ?? "Coach cue"}
                    </p>
                    <p className="mt-2 text-sm">
                      {locale === "en"
                        ? selectedInsight.coachCue
                        : (ui.nativeCoach ?? selectedInsight.coachCue)}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="label-eyebrow">
                      {ui.engineProof ?? "Engine proof"}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {ui.betterMove ?? "Better move"}:{" "}
                      <strong className="text-foreground">
                        {selectedInsight.bestMoveSan ??
                          selectedInsight.bestMoveUci ??
                          ui.notReturned ??
                          "not returned"}
                      </strong>
                    </p>
                    <p className="mt-1 break-words font-mono text-xs text-muted-foreground">
                      PV:{" "}
                      {selectedInsight.engineLine.length
                        ? selectedInsight.engineLine.join(" ")
                        : (ui.noPv ?? "No principal variation returned.")}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    disabled={!selectedInsight.bestMoveUci}
                    onClick={() => {
                      if (selectedInsight.bestMoveUci)
                        setPractice({
                          fen: selected.beforeFen,
                          solution: [selectedInsight.bestMoveUci],
                        });
                    }}
                  >
                    <Activity className="h-4 w-4" />{" "}
                    {ui.retryPosition ?? "Retry this position"}
                  </Button>
                </>
              ) : (
                <div className="mt-3 flex items-start gap-3 text-sm text-muted-foreground">
                  <Brain className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  {ui.emptyInsight ??
                    "Run a review, then step through the moves. ChessMettle explains critical positions from concrete board and engine evidence."}
                </div>
              )}
              {opening ? (
                <p className="mt-5 border-t-2 border-border pt-4 text-sm">
                  {ui.openingMatch ?? "Opening match"}:{" "}
                  <Link
                    to="/openings/$slug"
                    params={{ slug: opening.slug }}
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    {opening.name}
                  </Link>
                </p>
              ) : null}
              {baseEval ? (
                <>
                  <p className="mt-4 font-mono text-xs">
                    {ui.engineScore ?? "Current engine score"}:{" "}
                    {formatEvaluation(selected?.afterEvaluation ?? baseEval)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {ui.objectiveProvider ?? "Objective provider"}:{" "}
                    {lastEvaluationProvenance
                      ? `${lastEvaluationProvenance.engineName ?? lastEvaluationProvenance.providerId} · ${lastEvaluationProvenance.assetVariant}${
                          lastEvaluationProvenance.net
                            ? ` · ${lastEvaluationProvenance.net}`
                            : ""
                        }${
                          lastEvaluationProvenance.actualFallback
                            ? ` · fallback ${lastEvaluationProvenance.actualFallback}`
                            : ""
                        }`
                      : lastEvaluationFallback
                        ? `Lite objective fallback · ${lastEvaluationFallback}`
                        : (ui.awaitingProvider ??
                          "awaiting live provider provenance")}
                  </p>
                </>
              ) : null}
            </div>
          </div>

          <ResponsiveDisclosure
            id="advanced-engine"
            title={ui.advancedEngine ?? "Engine & advanced analysis"}
            description={
              ui.advancedEngineHint ??
              "MultiPV, engine provenance and deeper position evidence."
            }
            lazyMount
            ocid="analysis.advanced_engine_disclosure"
          >
            <Suspense
              fallback={
                <p className="surface-engraved rounded-sm p-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Loading advanced analysis…
                </p>
              }
            >
              <DeepAnalysisPanel
                fen={position.fen}
                context={activePhase45Context}
              />
            </Suspense>
          </ResponsiveDisclosure>

          <ResponsiveDisclosure
            id="conversion-defense"
            title={ui.conversionDefense ?? "Conversion & defense"}
            description={
              ui.conversionDefenseHint ??
              "Open the specialist conversion and defensive review when you need it."
            }
            lazyMount
            ocid="analysis.conversion_defense_disclosure"
          >
            <Suspense
              fallback={
                <p className="surface-engraved rounded-sm p-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Loading conversion and defense…
                </p>
              }
            >
              <ConversionDefensePanel analysis={analysis} />
            </Suspense>
          </ResponsiveDisclosure>

          {practice ? (
            <section className="surface-forged rounded-sm p-4">
              <div className="mb-4">
                <p className="label-eyebrow">
                  {ui.criticalDrill ?? "Critical-position drill"}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold uppercase">
                  {ui.findBetterMove ?? "Find Stockfish’s better move"}
                </h2>
              </div>
              <PositionTrainer
                fen={practice.fen}
                solution={practice.solution}
                title={ui.reviewRetry ?? "Game-review retry"}
              />
            </section>
          ) : null}

          {analysis.length > 0 ? (
            <ResponsiveDisclosure
              id="move-evidence"
              title={ui.moveEvidence ?? "Move-by-move evidence"}
              description={
                ui.moveEvidenceHint ??
                "Evaluation graph, move list and critical-move evidence."
              }
              ocid="analysis.move_evidence_disclosure"
            >
              <div className="space-y-4">
                <EvalGraph points={points} />
                <div className="surface-forged overflow-hidden rounded-sm">
                  <div className="flex items-center justify-between border-b-2 border-border p-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={activePly <= 0}
                      onClick={() => showPly(Math.max(0, activePly - 1))}
                    >
                      <ChevronLeft /> Prev
                    </Button>
                    <span className="font-mono text-xs uppercase">
                      Ply {activePly} / {analysis.length}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={activePly >= analysis.length}
                      onClick={() =>
                        showPly(Math.min(analysis.length, activePly + 1))
                      }
                    >
                      Next <ChevronRight />
                    </Button>
                  </div>
                  <div className="max-h-80 overflow-auto">
                    {analysis.map((item, index) => {
                      const insight = review.insights[index];
                      return (
                        <button
                          key={`${item.ply}-${item.san}`}
                          type="button"
                          onClick={() => showPly(index + 1)}
                          className="grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] gap-3 border-b border-border/60 px-3 py-2 text-left text-sm hover:bg-secondary"
                        >
                          <span className="font-mono text-xs text-muted-foreground">
                            {item.ply}
                          </span>
                          <span className="min-w-0">
                            <span className="font-mono font-semibold">
                              {item.san}
                            </span>
                            <span className="ml-2 text-xs uppercase text-muted-foreground">
                              {insight?.patternLabel}
                            </span>
                          </span>
                          <span className="font-mono text-xs uppercase">
                            {item.quality} · {item.lossCp}cp
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {critical.length > 0 ? (
                  <div className="surface-engraved flex gap-3 rounded-sm p-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                    <p className="text-sm">
                      {critical.length} critical move
                      {critical.length === 1 ? "" : "s"} found. Save them to
                      your mistake library, then let adaptive training schedule
                      the retries.
                    </p>
                  </div>
                ) : (
                  <div className="surface-engraved flex gap-3 rounded-sm p-4">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <p className="text-sm">
                      No mistake or blunder crossed the critical threshold in
                      the analyzed segment.
                    </p>
                  </div>
                )}
              </div>
            </ResponsiveDisclosure>
          ) : null}
        </section>
      </div>
    </PageLayout>
  );
}
