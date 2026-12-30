import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { INDEPENDENT_BENCHMARKS } from "@/data/independent-benchmarks";
import { useStockfish } from "@/hooks/use-stockfish";
import type { EngineLevel } from "@/lib/chess/types";
import {
  readBenchmarkAttempts,
  readBenchmarkExposures,
  saveBenchmarkAttempt,
  saveBenchmarkExposure,
} from "@/lib/intelligence/generalization";
import {
  type ConfidenceBand,
  captureConfidenceDecision,
} from "@/lib/intelligence/subjective-evidence";
import type { TrainingEvidenceEvent } from "@/lib/training/attempt-ledger";
import {
  AlertTriangle,
  FlaskConical,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

const BENCHMARK_LEVEL: EngineLevel = {
  id: "benchmark",
  name: "Benchmark",
  description: "Independent skill benchmark evaluation.",
  elo: 2400,
  depth: 10,
  moveTimeMs: 280,
  randomness: 0,
};

function eventId(prefix: string, benchmarkId: string): string {
  return `${prefix}:${benchmarkId}:${Date.now().toString(36)}`;
}

export function IndependentBenchmarkPanel({
  onAttemptRecorded,
}: { onAttemptRecorded?: () => void }) {
  const { evaluate, isReady } = useStockfish();
  const [index, setIndex] = useState<number | null>(null);
  const [solution, setSolution] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [confidence, setConfidence] = useState<ConfidenceBand | null>(null);
  const [confidenceLocked, setConfidenceLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptsVersion, setAttemptsVersion] = useState(0);
  const revealedAtRef = useRef<string | null>(null);
  const previouslyExposedRef = useRef(false);

  const attempts = useMemo(() => {
    void attemptsVersion;
    return readBenchmarkAttempts();
  }, [attemptsVersion]);
  const item =
    index === null
      ? null
      : INDEPENDENT_BENCHMARKS[index % INDEPENDENT_BENCHMARKS.length];

  const start = async () => {
    if (!isReady || loading) return;
    setError(null);
    const exposures = readBenchmarkExposures();
    const exposedIds = new Set(
      exposures
        .filter((event) => event.kind === "presented")
        .map((event) => event.benchmarkId),
    );
    let nextIndex = INDEPENDENT_BENCHMARKS.findIndex(
      (candidate) => !exposedIds.has(candidate.id),
    );
    if (nextIndex < 0)
      nextIndex = attempts.length % INDEPENDENT_BENCHMARKS.length;
    const next = INDEPENDENT_BENCHMARKS[nextIndex];
    previouslyExposedRef.current = exposedIds.has(next.id);
    setLoading(true);
    try {
      const result = await evaluate(next.positionId, BENCHMARK_LEVEL);
      if (!result?.bestMove) {
        setError(
          "Benchmark unavailable: the engine did not return a legal scored move. No attempt was recorded.",
        );
        return;
      }
      const now = new Date().toISOString();
      saveBenchmarkExposure({
        id: eventId("benchmark-presented", next.id),
        benchmarkId: next.id,
        positionId: next.positionId,
        itemVersion: next.version,
        kind: "presented",
        occurredAt: now,
      });
      revealedAtRef.current = null;
      setConfidenceLocked(false);
      setIndex(nextIndex);
      setSolution([result.bestMove]);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Benchmark engine evaluation is unavailable. No attempt was recorded.",
      );
    } finally {
      setLoading(false);
    }
  };

  const recordAttemptEvent = (event: TrainingEvidenceEvent) => {
    if (!item || event.kind !== "attempt" || !event.outcome) return;
    const solved = event.outcome === "success";
    const now = event.occurredAt;
    saveBenchmarkAttempt({
      id: `benchmark-attempt:${item.id}:${Date.now().toString(36)}:${event.outcome}`,
      benchmarkId: item.id,
      skillId: item.skillId,
      score: solved ? 100 : 0,
      attemptedAt: now,
      revealedToTrainingAt: revealedAtRef.current,
      positionId: item.positionId,
      itemVersion: item.version,
      assisted: event.assisted,
      firstAttempt: event.firstAttempt && !previouslyExposedRef.current,
      attemptOrdinal: event.retryCount + 1,
      actualMoves: [...event.actualMoves],
      startedAt: event.startedAt,
    });
    if (
      confidence &&
      !event.assisted &&
      event.firstAttempt &&
      !previouslyExposedRef.current
    ) {
      captureConfidenceDecision({
        positionId: item.id,
        confidence,
        quality: solved ? 100 : 0,
        engineRevealed: false,
      });
    }
    setAttemptsVersion((value) => value + 1);
    onAttemptRecorded?.();
    setConfidenceLocked(true);
    if (solved) {
      setConfidence(null);
      setIndex(null);
      setSolution([]);
    }
  };

  return (
    <section className="surface-forged rounded-sm p-5">
      <div className="flex items-start gap-3">
        <FlaskConical
          className="mt-0.5 h-5 w-5 text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="label-eyebrow">Independent Skill Benchmarks</p>
          <h3 className="mt-1 font-display text-xl font-bold uppercase">
            Test transfer away from the training set
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Only the first blind attempt on a distinct held-out position can
            count as independent transfer. Reveals and repeats remain useful
            practice, but never inflate transfer confidence.
          </p>
        </div>
      </div>
      {error ? (
        <div className="mt-4 flex gap-2 rounded-sm border border-destructive/40 p-3 text-sm text-destructive">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      ) : null}
      {item && solution.length ? (
        <div className="mt-4">
          <div className="mb-3 rounded-sm border border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wide">
              Optional confidence before the decision
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                ["guessing", "unsure", "fairly-confident", "certain"] as const
              ).map((band) => (
                <Button
                  key={band}
                  type="button"
                  size="sm"
                  variant={confidence === band ? "default" : "outline"}
                  onClick={() => setConfidence(band)}
                  aria-pressed={confidence === band}
                  disabled={confidenceLocked}
                >
                  {band === "fairly-confident"
                    ? "Fairly confident"
                    : band.charAt(0).toUpperCase() + band.slice(1)}
                </Button>
              ))}
              {confidence && !confidenceLocked ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfidence(null)}
                >
                  Skip
                </Button>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Confidence locks when the task starts and cannot be changed after
              a move or reveal.
            </p>
          </div>
          <PositionTrainer
            fen={item.positionId}
            solution={solution}
            taskId={`independent-benchmark:${item.id}`}
            taskVersion={item.version}
            title={`Independent benchmark · ${item.skillId}`}
            onStart={() => setConfidenceLocked(true)}
            onReveal={() => {
              setConfidenceLocked(true);
              if (!revealedAtRef.current) {
                const now = new Date().toISOString();
                revealedAtRef.current = now;
                saveBenchmarkExposure({
                  id: eventId("benchmark-revealed", item.id),
                  benchmarkId: item.id,
                  positionId: item.positionId,
                  itemVersion: item.version,
                  kind: "revealed",
                  occurredAt: now,
                });
              }
            }}
            onAttemptEvent={recordAttemptEvent}
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={start} disabled={!isReady || loading}>
            {loading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck aria-hidden="true" />
            )}
            Start isolated benchmark
          </Button>
          <span className="text-xs text-muted-foreground">
            {attempts.length} recorded attempt event
            {attempts.length === 1 ? "" : "s"}. Repeats are not independent
            evidence.
          </span>
        </div>
      )}
    </section>
  );
}
