import { ChessBoard } from "@/components/chess/ChessBoard";
import { PromotionDialog } from "@/components/chess/PromotionDialog";
import { Button } from "@/components/ui/button";
import { useProductUi } from "@/i18n/product-ui";
import { parseFen } from "@/lib/chess/fen";
import {
  allLegalMoves,
  applyGameMove,
  createInitialState,
  legalMovesFrom,
  moveToUci,
  uciToMove,
} from "@/lib/chess/game-controller";
import type {
  Color,
  GameState,
  Move,
  PieceType,
  PromotionChoice,
  Square,
} from "@/lib/chess/types";
import {
  type TrainingEvidenceEvent,
  appendTrainingEvidence,
  normalizedTrainingPosition,
  readTrainingTaskHistory,
} from "@/lib/training/attempt-ledger";
import {
  provesForcedMateAfterMove,
  stableTrainingTaskId,
  validateTrainingLines,
} from "@/lib/training/trainer-integrity";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

function sameMove(a: Move, b: Move): boolean {
  return (
    a.from === b.from &&
    a.to === b.to &&
    (a.promotion ?? null) === (b.promotion ?? null)
  );
}

interface PositionTrainerProps {
  fen: string;
  solution: string[];
  /** Additional independently verified lines that are equally acceptable. */
  alternativeSolutions?: string[][];
  taskIntent?:
    | "guided-line"
    | "any-winning-move"
    | "force-mate"
    | "hold-draw"
    | "demonstrate-technique"
    | "practice-only";
  orientation?: Color;
  userColor?: Color;
  taskId?: string;
  taskVersion?: number;
  onAttempt?: (solved: boolean) => void;
  onAttemptEvent?: (event: TrainingEvidenceEvent) => void;
  onStart?: () => void;
  onReveal?: () => void;
  onAbandon?: () => void;
  onProgress?: (event: {
    correct: boolean;
    step: number;
    uci: string;
    expected: string;
  }) => void;
  title?: string;
}

export function PositionTrainer({
  fen,
  solution,
  alternativeSolutions = [],
  taskIntent = "guided-line",
  orientation,
  userColor,
  taskId,
  taskVersion = 1,
  onAttempt,
  onAttemptEvent,
  onStart,
  onReveal,
  onAbandon,
  onProgress,
  title = "Training position",
}: PositionTrainerProps) {
  const ui = useProductUi().trainer;
  const solutionLines = useMemo(
    () => [solution, ...alternativeSolutions],
    [solution, alternativeSolutions],
  );
  const validation = useMemo(() => {
    const base = validateTrainingLines(fen, solutionLines);
    if (!base.valid) return base;
    if (taskIntent === "any-winning-move" || taskIntent === "hold-draw") {
      return {
        valid: false,
        reason: `${taskIntent.replaceAll("-", " ")} assessment requires an objective outcome verifier and is not graded from a memorized line.`,
      };
    }
    return base;
  }, [fen, solutionLines, taskIntent]);
  const initial = useMemo(
    () => (validation.valid ? createInitialState(fen) : createInitialState()),
    [fen, validation.valid],
  );
  const resolvedTaskId = useMemo(
    () =>
      taskId ??
      stableTrainingTaskId(
        fen,
        solutionLines.map((line) => line.join(".")),
      ),
    [taskId, fen, solutionLines],
  );
  const taskKey = useMemo(
    () =>
      `${resolvedTaskId}@${taskVersion}|${fen}|${solutionLines.map((line) => line.join(" ")).join(" || ")}`,
    [resolvedTaskId, taskVersion, fen, solutionLines],
  );
  const solutionIdentity = useMemo(
    () =>
      solutionLines
        .map((line) => line.join(" "))
        .sort()
        .join(" || "),
    [solutionLines],
  );
  const evidenceIdentity = useMemo(
    () => ({ taskId: resolvedTaskId, taskVersion, fen, solutionIdentity }),
    [resolvedTaskId, taskVersion, fen, solutionIdentity],
  );
  const trainingColor = userColor ?? initial.turn;
  const [state, setState] = useState<GameState>(initial);
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] =
    useState<PromotionChoice | null>(null);
  const [step, setStep] = useState(0);
  const [lineIndex, setLineIndex] = useState<number | null>(null);
  const [candidateLineIndices, setCandidateLineIndices] = useState<number[]>(
    () => solutionLines.map((_, index) => index),
  );
  const activeSolution =
    solutionLines[lineIndex ?? candidateLineIndices[0] ?? 0] ?? solution;
  const [feedback, setFeedback] = useState<
    "idle" | "correct" | "wrong" | "solved" | "invalid"
  >(validation.valid ? "idle" : "invalid");
  const [failureRecorded, setFailureRecorded] = useState(false);
  const [solvedRecorded, setSolvedRecorded] = useState(false);
  const [startRecorded, setStartRecorded] = useState(false);
  const lifecycleRef = useRef({
    started: false,
    terminal: false,
    revealRecorded: false,
    startedAt: null as string | null,
    retryCount: 0,
    wrongCount: 0,
    actualMoves: [] as string[],
    priorAttemptCount: 0,
    priorExposure: false,
  });
  const abandonCallbackRef = useRef(onAbandon);
  abandonCallbackRef.current = onAbandon;

  const emitEvidence = (
    kind: TrainingEvidenceEvent["kind"],
    outcome?: TrainingEvidenceEvent["outcome"],
  ) => {
    const now = new Date().toISOString();
    const lifecycle = lifecycleRef.current;
    const assisted = lifecycle.revealRecorded || lifecycle.priorExposure;
    const firstAttempt =
      lifecycle.priorAttemptCount === 0 &&
      lifecycle.retryCount === 0 &&
      lifecycle.wrongCount === 0 &&
      !lifecycle.priorExposure;
    const event: TrainingEvidenceEvent = {
      id: `${resolvedTaskId}:${taskVersion}:${kind}:${Date.now().toString(36)}:${lifecycle.actualMoves.length}`,
      kind,
      taskId: resolvedTaskId,
      taskVersion,
      fen,
      occurredAt: now,
      startedAt: lifecycle.startedAt,
      assisted,
      firstAttempt,
      retryCount: lifecycle.retryCount,
      actualMoves: [...lifecycle.actualMoves],
      outcome,
      positionKey: normalizedTrainingPosition(fen),
      solutionIdentity,
      attemptOrdinal:
        kind === "attempt" ? lifecycle.priorAttemptCount + 1 : undefined,
      blindEligible: kind === "attempt" ? !assisted && firstAttempt : undefined,
    };
    appendTrainingEvidence(event);
    if (kind === "attempt") lifecycle.priorAttemptCount += 1;
    onAttemptEvent?.(event);
    return event;
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: Task identity intentionally controls trainer reset semantics.
  useEffect(() => {
    setState(validation.valid ? createInitialState(fen) : createInitialState());
    setSelected(null);
    setPendingPromotion(null);
    setStep(0);
    setLineIndex(null);
    setCandidateLineIndices(solutionLines.map((_, index) => index));
    setFeedback(validation.valid ? "idle" : "invalid");
    setFailureRecorded(false);
    setSolvedRecorded(false);
    setStartRecorded(false);
    const history = readTrainingTaskHistory(evidenceIdentity);
    lifecycleRef.current = {
      started: false,
      terminal: false,
      revealRecorded: false,
      startedAt: null,
      retryCount: 0,
      wrongCount: 0,
      actualMoves: [],
      priorAttemptCount: history.attemptCount,
      priorExposure: history.revealed || history.assisted,
    };
  }, [taskKey, fen, validation.valid, evidenceIdentity]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: taskKey intentionally defines the trainer abandonment lifecycle boundary; changing callback identity must not emit abandon evidence.
  useEffect(
    () => () => {
      const lifecycle = lifecycleRef.current;
      if (lifecycle.started && !lifecycle.terminal) {
        emitEvidence("abandon", "abandoned");
        abandonCallbackRef.current?.();
      }
    },
    [taskKey],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: taskKey intentionally defines the solved-attempt lifecycle boundary; changing callback identity must not replay attempt evidence.
  useEffect(() => {
    if (
      !validation.valid ||
      !activeSolution.length ||
      step < activeSolution.length
    )
      return;
    setFeedback("solved");
    if (!solvedRecorded) {
      lifecycleRef.current.terminal = true;
      const event = emitEvidence("attempt", "success");
      if (!event.assisted && event.firstAttempt) onAttempt?.(true);
      setSolvedRecorded(true);
    }
  }, [
    step,
    activeSolution.length,
    solvedRecorded,
    onAttempt,
    validation.valid,
    taskKey,
  ]);

  useEffect(() => {
    if (
      !validation.valid ||
      step >= activeSolution.length ||
      state.turn === trainingColor
    )
      return;
    const reply = uciToMove(activeSolution[step]);
    if (!reply) return;
    const timer = window.setTimeout(() => {
      const parsed = parseFen(state.fen);
      const legal = allLegalMoves(
        parsed.board,
        parsed.turn,
        parsed.enPassant,
        parsed.castling,
      );
      const canonical = legal.find((candidate) => sameMove(candidate, reply));
      if (!canonical) {
        setFeedback("invalid");
        return;
      }
      const replyUci = activeSolution[step];
      onProgress?.({ correct: true, step, uci: replyUci, expected: replyUci });
      const remaining = candidateLineIndices.filter(
        (index) => solutionLines[index]?.[step] === replyUci,
      );
      setCandidateLineIndices(remaining);
      setLineIndex(remaining.length === 1 ? remaining[0] : null);
      setState((current) => applyGameMove(current, canonical));
      setStep((current) => current + 1);
      setFeedback("correct");
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    state.fen,
    state.turn,
    trainingColor,
    step,
    activeSolution,
    onProgress,
    validation.valid,
    candidateLineIndices,
    solutionLines,
  ]);

  const legalTargets = useMemo(() => {
    if (!selected || !validation.valid) return [];
    const parsed = parseFen(state.fen);
    return legalMovesFrom(
      state.board,
      selected,
      parsed.enPassant,
      parsed.castling,
    ).map((move) => move.to);
  }, [selected, state, validation.valid]);

  const reset = () => {
    const previous = lifecycleRef.current;
    setState(createInitialState(fen));
    setSelected(null);
    setPendingPromotion(null);
    setStep(0);
    setLineIndex(null);
    setCandidateLineIndices(solutionLines.map((_, index) => index));
    setFeedback(validation.valid ? "idle" : "invalid");
    setFailureRecorded(false);
    setSolvedRecorded(false);
    setStartRecorded(false);
    lifecycleRef.current = {
      started: false,
      terminal: false,
      revealRecorded: false,
      startedAt: null,
      retryCount: previous.retryCount + 1,
      wrongCount: previous.wrongCount,
      actualMoves: [],
      priorAttemptCount: previous.priorAttemptCount,
      priorExposure: previous.priorExposure || previous.revealRecorded,
    };
  };

  const recordStart = () => {
    if (startRecorded) return;
    lifecycleRef.current.started = true;
    lifecycleRef.current.startedAt = new Date().toISOString();
    onStart?.();
    setStartRecorded(true);
  };

  const reveal = () => {
    if (!validation.valid) return;
    recordStart();
    const expected = activeSolution[step];
    if (!expected) return;
    if (!lifecycleRef.current.revealRecorded) {
      lifecycleRef.current.revealRecorded = true;
      emitEvidence("reveal");
      onReveal?.();
    }
    setFeedback("wrong");
  };

  const recordFailure = (candidateUci: string, expectedUci: string) => {
    lifecycleRef.current.actualMoves.push(candidateUci);
    lifecycleRef.current.wrongCount += 1;
    setFeedback("wrong");
    setSelected(null);
    // Persist/qualify the attempt before downstream measurement callbacks run,
    // so calculation traces consume the durable blind/assisted decision rather
    // than a component-local reveal flag.
    emitEvidence("attempt", "failure");
    onProgress?.({
      correct: false,
      step,
      uci: candidateUci,
      expected: expectedUci,
    });
    if (!failureRecorded) {
      onAttempt?.(false);
      setFailureRecorded(true);
    }
  };

  const attemptCandidate = (candidate: Move) => {
    const fallbackExpected = activeSolution[step];
    if (!fallbackExpected) return;
    const candidateUci = moveToUci(candidate);
    const parsed = parseFen(state.fen);
    const legal = allLegalMoves(
      parsed.board,
      parsed.turn,
      parsed.enPassant,
      parsed.castling,
    );
    const canonical = legal.find((move) => sameMove(move, candidate));
    const eligibleIndices =
      lineIndex === null ? candidateLineIndices : [lineIndex];
    const matchingIndices = eligibleIndices.filter(
      (index) => solutionLines[index]?.[step] === candidateUci,
    );
    const matchedLine = matchingIndices[0] ?? -1;
    const expectedUci =
      matchedLine >= 0
        ? (solutionLines[matchedLine]?.[step] ?? fallbackExpected)
        : fallbackExpected;

    // Outcome tasks are graded by their stated chess goal, not only by a
    // memorized UCI string. For bounded force-mate drills, prove that the
    // learner's move still forces mate against every legal defence within the
    // task horizon. Other task kinds remain line-verified until an objective
    // verifier exists for that outcome; they are not heuristically guessed.
    if (canonical && taskIntent === "force-mate" && step === 0) {
      const horizon = Math.max(
        0,
        Math.max(...solutionLines.map((line) => line.length)) - 1,
      );
      const proof = provesForcedMateAfterMove(
        state,
        canonical,
        trainingColor,
        horizon,
      );
      if (proof.proven) {
        lifecycleRef.current.actualMoves.push(candidateUci);
        onProgress?.({
          correct: true,
          step,
          uci: candidateUci,
          expected: "force mate",
        });
        const next = applyGameMove(state, canonical);
        lifecycleRef.current.terminal = true;
        const event = emitEvidence("attempt", "success");
        if (!event.assisted && event.firstAttempt) onAttempt?.(true);
        setSolvedRecorded(true);
        setState(next);
        setStep(Math.max(activeSolution.length, 1));
        setSelected(null);
        setPendingPromotion(null);
        setFeedback("solved");
        return;
      }
    }

    if (!canonical || matchedLine < 0 || candidateUci !== expectedUci) {
      recordFailure(candidateUci, fallbackExpected);
      return;
    }
    setCandidateLineIndices(matchingIndices);
    setLineIndex(matchingIndices.length === 1 ? matchedLine : null);

    lifecycleRef.current.actualMoves.push(candidateUci);
    onProgress?.({
      correct: true,
      step,
      uci: candidateUci,
      expected: expectedUci,
    });
    const next = applyGameMove(state, canonical);
    if (next === state) {
      recordFailure(candidateUci, expectedUci);
      return;
    }
    setState(next);
    setStep((current) => current + 1);
    setSelected(null);
    setPendingPromotion(null);
    const matchedLength =
      solutionLines[matchedLine]?.length ?? activeSolution.length;
    setFeedback(step + 1 >= matchedLength ? "solved" : "correct");
  };

  const handleSquare = (square: Square) => {
    if (
      !validation.valid ||
      feedback === "solved" ||
      state.turn !== trainingColor
    )
      return;
    recordStart();
    if (!selected) {
      if (state.board[square]?.color === state.turn) setSelected(square);
      return;
    }
    if (state.board[square]?.color === state.turn) {
      setSelected(square);
      return;
    }

    const parsed = parseFen(state.fen);
    const legal = allLegalMoves(
      parsed.board,
      parsed.turn,
      parsed.enPassant,
      parsed.castling,
    );
    const destinationMoves = legal.filter(
      (move) => move.from === selected && move.to === square,
    );
    if (destinationMoves.some((move) => move.promotion)) {
      setPendingPromotion({ from: selected, to: square, color: state.turn });
      return;
    }
    const canonical = destinationMoves[0];
    if (!canonical) {
      const fallbackExpected = activeSolution[step] ?? `${selected}${square}`;
      recordFailure(`${selected}${square}`, fallbackExpected);
      return;
    }
    attemptCandidate(canonical);
  };

  const choosePromotion = (piece: PieceType) => {
    if (!pendingPromotion) return;
    attemptCandidate({
      from: pendingPromotion.from,
      to: pendingPromotion.to,
      promotion: piece,
    });
  };

  const expected = validation.valid ? (activeSolution[step] ?? null) : null;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,34rem)_1fr]">
        <ChessBoard
          board={state.board}
          orientation={orientation ?? trainingColor}
          selected={selected}
          legalTargets={legalTargets}
          lastMove={state.lastMove}
          checkSquare={state.checkSquare}
          interactive={
            validation.valid &&
            feedback !== "solved" &&
            state.turn === trainingColor
          }
          onSelectSquare={handleSquare}
        />
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">{title}</p>
          <h3 className="mt-2 font-display text-xl font-bold uppercase">
            {ui.find}
          </h3>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
            {taskIntent.replaceAll("-", " ")}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {feedback === "invalid" &&
              (validation.reason ??
                "This training task is unavailable because its solution is invalid.")}
            {feedback === "idle" && ui.idle}
            {feedback === "correct" && ui.correct}
            {feedback === "wrong" &&
              `${ui.wrong}${expected ? ` ${ui.solutionStarts ?? "The solution starts"} ${expected.slice(0, 2)} → ${expected.slice(2, 4)}.` : ""}`}
            {feedback === "solved" && ui.solved}
          </p>
          <div className="mt-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
            {feedback === "invalid" ? (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            ) : null}
            {feedback === "wrong" ? (
              <XCircle className="h-4 w-4 text-destructive" />
            ) : null}
            {feedback === "solved" ? (
              <CheckCircle2 className="h-4 w-4 text-success" />
            ) : null}
            <span>
              {validation.valid
                ? `${ui.step} ${Math.min(step + 1, activeSolution.length)} / ${activeSolution.length}`
                : "Task unavailable"}
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={reveal}
              disabled={!expected || feedback === "solved" || !validation.valid}
            >
              <Eye aria-hidden="true" /> {ui.reveal}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={reset}
              disabled={!validation.valid}
            >
              <RotateCcw aria-hidden="true" /> {ui.retry}
            </Button>
          </div>
        </div>
      </div>
      <PromotionDialog
        choice={pendingPromotion}
        onChoose={choosePromotion}
        onCancel={() => setPendingPromotion(null)}
      />
    </>
  );
}
