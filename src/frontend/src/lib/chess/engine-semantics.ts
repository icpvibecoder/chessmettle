/**
 * Canonical engine-result semantics shared by objective-analysis providers.
 *
 * The important rule is that absence, mate, terminal chess outcomes and
 * centipawn estimates are different states. Callers must never manufacture a
 * numeric 0 merely because an engine did not return a score.
 */

export type EngineScoreBound = "exact" | "lowerbound" | "upperbound";

export interface EngineWdl {
  /** UCI_ShowWDL win count/probability units from the score perspective. */
  win: number;
  draw: number;
  loss: number;
}

export type EngineTerminalOutcome =
  | { kind: "checkmate"; winner: "white" | "black" }
  | { kind: "stalemate"; winner: null }
  | { kind: "draw"; winner: null; reason: string };

export type EngineScore =
  | { kind: "cp"; cp: number; bound: EngineScoreBound }
  | { kind: "mate"; mateIn: number; bound: EngineScoreBound }
  | { kind: "terminal"; outcome: EngineTerminalOutcome }
  | { kind: "unavailable"; reason: string };

export interface EngineResultProvenance {
  providerId: string;
  engineName: string | null;
  engineVersion: string | null;
  net: string | null;
  source: "stockfish" | "tablebase" | "rules" | "fallback" | "unknown";
  historyComplete: boolean;
  fallback: boolean;
  cacheKey?: string | null;
  requestId?: number | null;
}

export function parseUciScoreBound(
  tokens: string[],
  scoreIndex: number,
): EngineScoreBound {
  const tail = tokens.slice(scoreIndex + 3, scoreIndex + 6);
  if (tail.includes("lowerbound")) return "lowerbound";
  if (tail.includes("upperbound")) return "upperbound";
  return "exact";
}

export function engineScoreToCp(score: EngineScore): number | null {
  if (score.kind === "cp") return score.cp;
  if (score.kind === "mate") return score.mateIn > 0 ? 100_000 : -100_000;
  if (score.kind === "terminal" && score.outcome.kind === "checkmate") {
    return score.outcome.winner ? 100_000 : null;
  }
  return null;
}

export function isComparableEngineEvaluation(
  evaluation:
    | {
        score?: EngineScore;
        scoreCp?: number;
        depth?: number;
        provenance?: EngineResultProvenance;
      }
    | null
    | undefined,
): boolean {
  if (!evaluation) return false;
  // A requested tier may fall back to another *real objective provider* (for
  // example bundled Stockfish Lite). That is still comparable objective
  // evidence when it returns an exact cp/mate score. Only heuristic/unknown
  // fallback sources are disqualified.
  if (
    evaluation.provenance?.source === "fallback" ||
    evaluation.provenance?.source === "unknown"
  )
    return false;
  if (!evaluation.score) {
    return Number.isFinite(evaluation.scoreCp) && (evaluation.depth ?? 0) > 0;
  }
  if (evaluation.score.kind === "terminal") return true;
  if (evaluation.score.kind !== "cp" && evaluation.score.kind !== "mate")
    return false;
  return evaluation.score.bound === "exact";
}

export function engineScoreLabel(score: EngineScore): string {
  if (score.kind === "unavailable") return "Unavailable";
  if (score.kind === "terminal") {
    if (score.outcome.kind === "checkmate") return "Checkmate";
    if (score.outcome.kind === "stalemate") return "Stalemate";
    return "Draw";
  }
  if (score.kind === "mate") {
    const prefix = score.mateIn < 0 ? "−" : "";
    return `${prefix}M${Math.abs(score.mateIn)}`;
  }
  const pawns = score.cp / 100;
  const sign = pawns > 0 ? "+" : pawns < 0 ? "−" : "";
  return `${sign}${Math.abs(pawns).toFixed(1)}`;
}
