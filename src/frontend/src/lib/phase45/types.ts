import type {
  EngineScore,
  EngineTerminalOutcome,
  EngineWdl,
} from "@/lib/chess/engine-semantics";
export type Phase45Readiness = "pass" | "review" | "block";
export type Phase45EngineMode = "quick" | "deep" | "maximum";
export type Phase45SearchIntent = "best-move" | "comparison";
export type ScorePerspective = "side-to-move" | "white";

export interface Phase45PositionContext {
  /** Full six-field current FEN. Never truncate rule state. */
  fen: string;
  /** Optional exact origin for reconstructing repetition-aware UCI history. */
  origin?: "startpos" | "fen";
  baseFen?: string;
  /** UCI moves after origin/baseFen, in exact play order. */
  movesUci?: string[];
  /** Optional repetition-family keys from the host game state. */
  repetitionKeys?: string[];
  /** True only when movesUci covers the complete relevant game history. */
  historyComplete: boolean;
}

export interface Phase45DeviceCapabilities {
  logicalCores: number;
  memoryGb: number | null;
  crossOriginIsolated: boolean;
  sharedArrayBuffer: boolean;
  constrained: boolean;
  thermalHint: "cool" | "warm" | "hot" | "unknown";
}

export interface Phase45EngineBudget {
  modeRequested: Phase45EngineMode;
  modeActual: Phase45EngineMode;
  intent: Phase45SearchIntent;
  threads: number;
  hashMb: number;
  depth: number;
  moveTimeMs: number;
  multiPv: number;
  reasons: string[];
}

export interface Phase45BudgetOverride {
  moveTimeMs?: number;
  depth?: number;
  threads?: number;
  hashMb?: number;
}

export type Phase45Wdl = EngineWdl;

export interface Phase45Evaluation {
  /** Canonical typed score. This is the source of truth; mirror fields below are compatibility projections. */
  score: EngineScore;
  scoreCpSideToMove: number | null;
  scoreCpWhite: number | null;
  mateSideToMove: number | null;
  mateWhite: number | null;
  wdlSideToMove: Phase45Wdl | null;
  wdlWhite: Phase45Wdl | null;
  depth: number;
  selDepth: number | null;
  nodes: number | null;
  nps: number | null;
  pv: string[];
  bestMove: string | null;
}

export interface Phase45EngineLine {
  rank: number;
  rootMove: string;
  evaluation: Phase45Evaluation;
}

export interface Phase45EngineProvenance {
  providerId: string;
  engineName: string | null;
  engineVersion: string;
  net: string | null;
  assetVariant: string;
  workerUrl: string;
  budget: Phase45EngineBudget;
  cacheKey: string;
  historyComplete: boolean;
  requestId: number;
  elapsedMs: number | null;
  completedDepth: number | null;
  nodes: number | null;
  actualFallback: string | null;
  uciOptionsAdvertised: string[];
  uciOptionsApplied: string[];
  searchMoves: string[];
}

export interface Phase45SearchResult {
  readiness: Phase45Readiness;
  /** Exact rules-engine terminal outcome; null for searchable positions. */
  terminal: EngineTerminalOutcome | null;
  available: boolean;
  stale: boolean;
  cancelled: boolean;
  cacheHit: boolean;
  bestMove: string | null;
  lines: Phase45EngineLine[];
  provenance: Phase45EngineProvenance;
  fallbackReason?: string;
  reviewReasons: string[];
}

export interface RegistryArtifact {
  id: string;
  task: string;
  readiness: Phase45Readiness;
  version: string | null;
  license: string;
  runtime: string;
  checksum: string | null;
  source: string;
  releaseEligible: boolean;
  notes: string[];
}
