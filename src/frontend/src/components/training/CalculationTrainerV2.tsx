import { PositionTrainer } from "@/components/training/PositionTrainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { analyzeMultiPv } from "@/lib/chess/multipv";
import { saveCalculationTrace } from "@/lib/training/calculation-profiler";
import {
  calculationSolution,
  gradeCalculationLine,
} from "@/lib/training/calculation-training";
import { BrainCircuit, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

interface CalculationResponseSnapshot {
  candidates: string[];
  expectedReply: string;
  intendedLine: string[];
  evaluation: number;
  confidence: number;
  thinkingSeconds: number | null;
}

export function CalculationTrainerV2({ fen }: { fen: string }) {
  const [solution, setSolution] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempted, setAttempted] = useState<string[]>([]);
  const [lastGrade, setLastGrade] = useState<ReturnType<
    typeof gradeCalculationLine
  > | null>(null);
  const [candidates, setCandidates] = useState("");
  const [expectedReply, setExpectedReply] = useState("");
  const [intendedLine, setIntendedLine] = useState("");
  const [evaluation, setEvaluation] = useState("0");
  const [confidence, setConfidence] = useState("50");
  const [thinkingSeconds, setThinkingSeconds] = useState("");
  const [engineEvaluationCp, setEngineEvaluationCp] = useState<number | null>(
    null,
  );
  const [responseLocked, setResponseLocked] = useState(false);
  const [acceptableCandidates, setAcceptableCandidates] = useState<string[]>(
    [],
  );
  const qualifiedAttemptRef = useRef<boolean | null>(null);
  const snapshotRef = useRef<CalculationResponseSnapshot | null>(null);
  const captureSnapshot = () => {
    if (snapshotRef.current) return snapshotRef.current;
    const snapshot: CalculationResponseSnapshot = {
      candidates: candidates
        .split(/[\s,]+/)
        .map((move) => move.trim().toLowerCase())
        .filter(Boolean),
      expectedReply: expectedReply.trim().toLowerCase(),
      intendedLine: intendedLine
        .split(/[\s,]+/)
        .map((move) => move.trim().toLowerCase())
        .filter(Boolean),
      evaluation: Number.isFinite(Number(evaluation)) ? Number(evaluation) : 0,
      confidence: Number.isFinite(Number(confidence))
        ? Math.max(0, Math.min(100, Number(confidence)))
        : 50,
      thinkingSeconds:
        thinkingSeconds.trim() && Number.isFinite(Number(thinkingSeconds))
          ? Math.max(0, Number(thinkingSeconds))
          : null,
    };
    snapshotRef.current = snapshot;
    setResponseLocked(true);
    return snapshot;
  };
  const persistTrace = (grade: ReturnType<typeof gradeCalculationLine>) => {
    const snapshot = captureSnapshot();
    saveCalculationTrace({
      id: `calc-${Date.now().toString(36)}`,
      fen,
      occurredAt: new Date().toISOString(),
      candidates: snapshot.candidates,
      expectedReply: snapshot.expectedReply,
      intendedLine: snapshot.intendedLine,
      evaluation: snapshot.evaluation,
      engineEvaluationCp,
      confidence: snapshot.confidence,
      thinkingSeconds: snapshot.thinkingSeconds,
      solution,
      score: grade.score,
      // The authoritative qualification comes from PositionTrainer's durable
      // attempt event, which already incorporates prior reveal/exposure across
      // remounts, imports and content-version changes.
      preReveal: qualifiedAttemptRef.current === true,
      candidateQuality: snapshot.candidates.some((move) =>
        acceptableCandidates.includes(move.toLowerCase()),
      )
        ? 100
        : 0,
      opponentResourceQuality:
        snapshot.expectedReply && solution[1]
          ? snapshot.expectedReply.toLowerCase() === solution[1].toLowerCase()
            ? 100
            : 0
          : null,
      visualizationQuality: grade.score,
      lineQuality: snapshot.intendedLine.length
        ? Math.round(
            (100 *
              snapshot.intendedLine.filter(
                (move, index) =>
                  move.toLowerCase() === (solution[index] ?? "").toLowerCase(),
              ).length) /
              Math.max(1, snapshot.intendedLine.length),
          )
        : null,
      evaluationQuality:
        engineEvaluationCp === null
          ? null
          : Math.max(
              0,
              100 -
                Math.round(
                  Math.abs(snapshot.evaluation * 100 - engineEvaluationCp) / 4,
                ),
            ),
    });
  };
  const build = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await analyzeMultiPv(fen, {
        count: 4,
        depth: 12,
        moveTimeMs: 650,
      });
      if (result.fallback)
        throw new Error(
          "A scored Stockfish line is required for calculation training.",
        );
      const next = calculationSolution(result.lines, 6);
      if (next.length < 2)
        throw new Error(
          "Stockfish did not return a long enough principal variation.",
        );
      setSolution(next);
      const bestCp = result.lines[0]?.evaluation?.scoreCp ?? null;
      const candidates = result.lines
        .filter(
          (line) =>
            line.source === "stockfish" &&
            line.evaluation &&
            bestCp !== null &&
            Math.abs((line.evaluation?.scoreCp ?? bestCp) - bestCp) <= 35,
        )
        .map((line) => line.rootMove.toLowerCase());
      setAcceptableCandidates(
        candidates.length ? candidates : [next[0]!.toLowerCase()],
      );
      setEngineEvaluationCp(bestCp);
      setAttempted([]);
      setLastGrade(null);
      qualifiedAttemptRef.current = null;
      snapshotRef.current = null;
      setResponseLocked(false);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not build the calculation line.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="training.calculation.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-eyebrow">Calculation trainer</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Calculate the whole line
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Stockfish generates one scored principal variation locally. You must
            keep finding your side's moves while ChessMettle plays the engine
            replies.
          </p>
        </div>
        <Button type="button" onClick={build} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <BrainCircuit />}
          {loading
            ? "Building"
            : solution.length
              ? "Rebuild line"
              : "Build calculation drill"}
        </Button>
      </div>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      {solution.length ? (
        <div className="mt-4 surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Record your search tree before moving</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label htmlFor="calc-candidates">Candidate moves</Label>
              <Input
                id="calc-candidates"
                value={candidates}
                onChange={(e) => setCandidates(e.target.value)}
                placeholder="e2e4 d2d4 g1f3"
                disabled={responseLocked}
              />
            </div>
            <div>
              <Label htmlFor="calc-reply">Expected opponent reply</Label>
              <Input
                id="calc-reply"
                value={expectedReply}
                onChange={(e) => setExpectedReply(e.target.value)}
                placeholder="e7e5"
                disabled={responseLocked}
              />
            </div>
            <div>
              <Label htmlFor="calc-line">Intended continuation</Label>
              <Input
                id="calc-line"
                value={intendedLine}
                onChange={(e) => setIntendedLine(e.target.value)}
                placeholder="e2e4 e7e5 g1f3"
                disabled={responseLocked}
              />
            </div>
            <div>
              <Label htmlFor="calc-eval">Your evaluation (pawns)</Label>
              <Input
                id="calc-eval"
                inputMode="decimal"
                value={evaluation}
                onChange={(e) => setEvaluation(e.target.value)}
                disabled={responseLocked}
              />
            </div>
            <div>
              <Label htmlFor="calc-confidence">Confidence %</Label>
              <Input
                id="calc-confidence"
                inputMode="numeric"
                value={confidence}
                onChange={(e) => setConfidence(e.target.value)}
                disabled={responseLocked}
              />
            </div>
            <div>
              <Label htmlFor="calc-time">Thinking time (seconds)</Label>
              <Input
                id="calc-time"
                inputMode="numeric"
                value={thinkingSeconds}
                onChange={(e) => setThinkingSeconds(e.target.value)}
                disabled={responseLocked}
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            These private fields let ChessMettle distinguish candidate
            blindness, opponent-resource misses, evaluation errors and
            confidence calibration. They never leave the local training store.
          </p>
        </div>
      ) : null}
      {solution.length ? (
        <div className="mt-5">
          <PositionTrainer
            fen={fen}
            solution={solution}
            title="Calculation line"
            onStart={() => {
              captureSnapshot();
            }}
            onAttemptEvent={(event) => {
              if (event.kind === "attempt")
                qualifiedAttemptRef.current = event.blindEligible === true;
            }}
            onReveal={() => {
              captureSnapshot();
            }}
            onProgress={(event) => {
              if (event.correct)
                setAttempted((current) => [...current, event.uci]);
              else {
                const grade = gradeCalculationLine(solution, [
                  ...attempted,
                  event.uci,
                ]);
                setLastGrade(grade);
                persistTrace(grade);
              }
            }}
            onAttempt={(solved) => {
              if (solved) {
                const grade = gradeCalculationLine(solution, solution);
                setLastGrade(grade);
                persistTrace(grade);
              }
            }}
          />
          {lastGrade ? (
            <div className="mt-4 surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">Calculation grade</p>
              <p className="mt-1 font-display text-2xl font-bold">
                {lastGrade.score}/100
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {lastGrade.message}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
