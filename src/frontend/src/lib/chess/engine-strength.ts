import type { SearchBudget } from "@/lib/chess/engine-power";
import { isComparableEngineEvaluation } from "@/lib/chess/engine-semantics";
import type { CandidateLine } from "@/lib/chess/multipv";
import { analyzePosition } from "@/lib/chess/position-intelligence";

export type SearchConfidenceLabel = "low" | "medium" | "high" | "exact";

export interface DynamicSearchPlan {
  multiPv: number;
  verificationMultiPv: number;
  extensionDepth: number;
  extensionTimeMs: number;
  tacticalVerification: boolean;
  mateVerification: boolean;
  reasons: string[];
}

export interface ConvergenceReport {
  label: "converged" | "settling" | "volatile" | "insufficient";
  scoreDeltaCp: number | null;
  bestMoveStable: boolean;
  pvPrefixAgreement: number;
  depthGain: number;
  confidence: number;
  summary: string;
}

export interface RootVerificationReport {
  bestMove: string | null;
  runnerUp: string | null;
  separationCp: number | null;
  onlyMoveCandidate: boolean;
  bestMoveChanged: boolean;
  verificationRequired: boolean;
  reason: string;
}

export interface MateVerificationReport {
  status: "none" | "candidate" | "confirmed" | "conflicted";
  mateIn: number | null;
  signAgreement: boolean;
  summary: string;
}

export interface EndgameEngineReport {
  phase: "opening-middlegame" | "reduced-material" | "technical-endgame";
  pieceCount: number;
  tablebaseEligible: boolean;
  exactResultAvailableLocally: false;
  summary: string;
}

export interface EngineStrengthReport {
  searchPlan: DynamicSearchPlan;
  convergence: ConvergenceReport;
  rootVerification: RootVerificationReport;
  mate: MateVerificationReport;
  endgame: EndgameEngineReport;
  confidence: {
    score: number;
    label: SearchConfidenceLabel;
    reasons: string[];
  };
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function scored(lines: CandidateLine[]): CandidateLine[] {
  return lines
    .filter(
      (line) =>
        line.source === "stockfish" &&
        isComparableEngineEvaluation(line.evaluation),
    )
    .sort((a, b) => a.rank - b.rank);
}

function pvPrefixAgreement(a: string[], b: string[], max = 8): number {
  const length = Math.min(a.length, b.length, max);
  if (!length) return 0;
  let same = 0;
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) break;
    same += 1;
  }
  return same;
}

/**
 * Phase 9E: use position structure to decide how wide/deep verification should be.
 * This never talks to a remote service; it only adjusts bounded local Stockfish work.
 */
export function buildDynamicSearchPlan(
  fen: string,
  budget: SearchBudget,
): DynamicSearchPlan {
  const position = analyzePosition(fen);
  const forcing = position.forcingMoves.length;
  const kingPressure =
    position.kingSafety.white.attackedRingSquares +
    position.kingSafety.black.attackedRingSquares;
  const loose = position.loosePieces.length;
  const tactical = forcing >= 4 || kingPressure >= 4 || loose >= 3;

  const multiPv = tactical
    ? Math.min(5, Math.max(4, budget.multiPv))
    : budget.complexity < 30
      ? Math.max(2, Math.min(3, budget.multiPv))
      : budget.multiPv;
  const verificationMultiPv = tactical
    ? Math.max(3, multiPv - 1)
    : Math.max(2, multiPv - 1);
  const extensionDepth = Math.min(
    22,
    budget.verificationDepth + (tactical ? 2 : 1),
  );
  const extensionTimeMs = Math.min(
    2400,
    Math.round(budget.verificationTimeMs * (tactical ? 1.12 : 1.04)),
  );

  const reasons = [
    tactical
      ? "Forcing-move or king-pressure density warrants tactical verification."
      : "No exceptional tactical density detected; keep verification bounded.",
    `Dynamic MultiPV set to ${multiPv} with ${verificationMultiPv} lines retained for verification.`,
  ];

  return {
    multiPv,
    verificationMultiPv,
    extensionDepth,
    extensionTimeMs,
    tacticalVerification: tactical,
    mateVerification:
      tactical ||
      position.kingSafety.white.inCheck ||
      position.kingSafety.black.inCheck,
    reasons,
  };
}

export function analyzeConvergence(
  quick: CandidateLine[],
  verified: CandidateLine[],
): ConvergenceReport {
  const a = scored(quick)[0];
  const b = scored(verified)[0];
  if (!a?.evaluation || !b?.evaluation) {
    return {
      label: "insufficient",
      scoreDeltaCp: null,
      bestMoveStable: false,
      pvPrefixAgreement: 0,
      depthGain: 0,
      confidence: 20,
      summary:
        "Not enough scored Stockfish output was available to measure convergence.",
    };
  }

  const scoreDeltaCp = Math.abs(a.evaluation.scoreCp - b.evaluation.scoreCp);
  const bestMoveStable = a.rootMove === b.rootMove;
  const prefix = pvPrefixAgreement(a.evaluation.pv, b.evaluation.pv);
  const depthGain = Math.max(0, b.evaluation.depth - a.evaluation.depth);
  const confidence = clamp(
    92 -
      Math.min(48, scoreDeltaCp * 0.32) -
      (bestMoveStable ? 0 : 28) +
      Math.min(12, prefix * 3) +
      Math.min(6, depthGain),
  );
  const label: ConvergenceReport["label"] =
    confidence >= 82 ? "converged" : confidence >= 58 ? "settling" : "volatile";

  return {
    label,
    scoreDeltaCp,
    bestMoveStable,
    pvPrefixAgreement: prefix,
    depthGain,
    confidence,
    summary: bestMoveStable
      ? `Top move stayed stable; score moved ${scoreDeltaCp}cp and ${prefix} PV plies remained identical.`
      : `Top move changed during verification; score moved ${scoreDeltaCp}cp, so the position remains search-sensitive.`,
  };
}

export function verifyRootRanking(
  quick: CandidateLine[],
  verified: CandidateLine[],
): RootVerificationReport {
  const first = scored(quick);
  const second = scored(verified);
  const best = second[0] ?? first[0] ?? null;
  const runnerUp = second[1] ?? first[1] ?? null;
  const separationCp =
    best?.evaluation && runnerUp?.evaluation
      ? Math.max(0, best.evaluation.scoreCp - runnerUp.evaluation.scoreCp)
      : null;
  const bestMoveChanged = Boolean(
    first[0] && second[0] && first[0].rootMove !== second[0].rootMove,
  );
  const onlyMoveCandidate = separationCp !== null && separationCp >= 180;
  const verificationRequired =
    bestMoveChanged ||
    separationCp === null ||
    (separationCp !== null && separationCp < 35);

  return {
    bestMove: best?.rootMove ?? null,
    runnerUp: runnerUp?.rootMove ?? null,
    separationCp,
    onlyMoveCandidate,
    bestMoveChanged,
    verificationRequired,
    reason: onlyMoveCandidate
      ? `The verified top move leads the next candidate by ${separationCp}cp; treat it as an only-move candidate, not a proof.`
      : bestMoveChanged
        ? "The top move changed across passes and deserves deeper local verification."
        : separationCp !== null && separationCp < 35
          ? `Top candidates are separated by only ${separationCp}cp; avoid overstating certainty.`
          : "Root ranking remained materially separated across the bounded verification pass.",
  };
}

export function verifyMateSignal(
  quick: CandidateLine[],
  verified: CandidateLine[],
): MateVerificationReport {
  const a = scored(quick)[0]?.evaluation?.mateIn ?? null;
  const b = scored(verified)[0]?.evaluation?.mateIn ?? null;
  if (a === null && b === null) {
    return {
      status: "none",
      mateIn: null,
      signAgreement: true,
      summary: "No mate score was returned in either pass.",
    };
  }
  if (a === null || b === null) {
    return {
      status: "candidate",
      mateIn: b ?? a,
      signAgreement: false,
      summary:
        "A mate score appeared in only one pass; ChessMettle keeps it provisional.",
    };
  }
  const signAgreement = Math.sign(a) === Math.sign(b);
  if (!signAgreement) {
    return {
      status: "conflicted",
      mateIn: b,
      signAgreement,
      summary:
        "The two passes disagree on which side has the mating sequence; deeper verification is required.",
    };
  }
  return {
    status: "confirmed",
    mateIn: b,
    signAgreement,
    summary: `Both passes report a mate for the same side; verified line currently reports mate in ${Math.abs(b)}.`,
  };
}

export function classifyEndgame(fen: string): EndgameEngineReport {
  const position = analyzePosition(fen);
  const pieceCount = position.pieceCount;
  const tablebaseEligible = pieceCount <= 7;
  const phase: EndgameEngineReport["phase"] =
    pieceCount <= 10
      ? "technical-endgame"
      : pieceCount <= 18
        ? "reduced-material"
        : "opening-middlegame";
  return {
    phase,
    pieceCount,
    tablebaseEligible,
    exactResultAvailableLocally: false,
    summary: tablebaseEligible
      ? "This position is small enough for a seven-piece tablebase, but Phase 9E does not call a remote tablebase API; local Stockfish verification remains authoritative here."
      : phase === "technical-endgame"
        ? "Reduced material detected; ChessMettle biases interpretation toward technical conversion and defensive resources."
        : "Position remains outside the exact-tablebase material range.",
  };
}

export function buildEngineStrengthReport(
  fen: string,
  budget: SearchBudget,
  quick: CandidateLine[],
  verified: CandidateLine[],
): EngineStrengthReport {
  const searchPlan = buildDynamicSearchPlan(fen, budget);
  const convergence = analyzeConvergence(quick, verified);
  const rootVerification = verifyRootRanking(quick, verified);
  const mate = verifyMateSignal(quick, verified);
  const endgame = classifyEndgame(fen);

  let score = convergence.confidence;
  const reasons = [convergence.summary, rootVerification.reason];
  if (rootVerification.onlyMoveCandidate) score = Math.min(score, 88);
  if (mate.status === "confirmed") {
    score = Math.max(score, 92);
    reasons.push("Mate signal agrees across both bounded local passes.");
  }
  if (mate.status === "candidate" || mate.status === "conflicted") {
    score = Math.min(score, 48);
    reasons.push(mate.summary);
  }
  if (rootVerification.bestMoveChanged) score = Math.min(score, 52);
  score = clamp(score);

  return {
    searchPlan,
    convergence,
    rootVerification,
    mate,
    endgame,
    confidence: {
      score,
      label:
        score >= 90 && mate.status === "confirmed"
          ? "exact"
          : score >= 80
            ? "high"
            : score >= 55
              ? "medium"
              : "low",
      reasons: reasons.slice(0, 5),
    },
  };
}
