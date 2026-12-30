import { START_FEN, parseFen } from "@/lib/chess/fen";
import { requireStrictFen } from "@/lib/chess/fen-validation";
import {
  applyGameMove,
  createInitialState,
  uciToMove,
} from "@/lib/chess/game-controller";
import type {
  Phase45BudgetOverride,
  Phase45DeviceCapabilities,
  Phase45EngineBudget,
  Phase45EngineMode,
  Phase45PositionContext,
  Phase45SearchIntent,
} from "@/lib/phase45/types";

export interface Phase45EngineAssetProfile {
  id: string;
  mode: Phase45EngineMode;
  label: string;
  workerUrl: string;
  wasmUrl: string;
  variant: "lite-single" | "full-single" | "full-multi";
  engineVersion: "19.0.0";
  multithread: boolean;
  nnue: "embedded-upstream";
}

export const PHASE45_ENGINE_ASSETS: Record<
  Phase45EngineMode,
  Phase45EngineAssetProfile
> = {
  quick: {
    id: "stockfish-19-lite-single",
    mode: "quick",
    label: "Stockfish 19 Lite",
    workerUrl: "/assets/stockfish/stockfish-19-lite-single.js",
    wasmUrl: "/assets/stockfish/stockfish-19-lite-single.wasm",
    variant: "lite-single",
    engineVersion: "19.0.0",
    multithread: false,
    nnue: "embedded-upstream",
  },
  deep: {
    id: "stockfish-19-full-single",
    mode: "deep",
    label: "Stockfish 19 Full",
    workerUrl: "/assets/stockfish/stockfish-19-single.js",
    wasmUrl: "/assets/stockfish/stockfish-19-single.wasm",
    variant: "full-single",
    engineVersion: "19.0.0",
    multithread: false,
    nnue: "embedded-upstream",
  },
  maximum: {
    id: "stockfish-19-full-multi",
    mode: "maximum",
    label: "Stockfish 19 Full MT",
    workerUrl: "/assets/stockfish/stockfish-19.js",
    wasmUrl: "/assets/stockfish/stockfish-19.wasm",
    variant: "full-multi",
    engineVersion: "19.0.0",
    multithread: true,
    nnue: "embedded-upstream",
  },
};

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

export function detectPhase45DeviceCapabilities(): Phase45DeviceCapabilities {
  const nav =
    typeof navigator === "undefined"
      ? null
      : (navigator as NavigatorWithMemory);
  const logicalCores = Math.max(1, Math.floor(nav?.hardwareConcurrency ?? 2));
  const memoryGb =
    nav?.deviceMemory && nav.deviceMemory > 0 ? nav.deviceMemory : null;
  const isolated =
    typeof globalThis !== "undefined" &&
    globalThis.crossOriginIsolated === true;
  const shared = typeof SharedArrayBuffer !== "undefined";
  return {
    logicalCores,
    memoryGb,
    crossOriginIsolated: isolated,
    sharedArrayBuffer: shared,
    constrained: logicalCores <= 2 || (memoryGb !== null && memoryGb <= 2),
    thermalHint: "unknown",
  };
}

export function choosePhase45Asset(
  requested: Phase45EngineMode,
  caps: Phase45DeviceCapabilities,
): {
  profile: Phase45EngineAssetProfile;
  actualMode: Phase45EngineMode;
  reasons: string[];
} {
  if (requested !== "maximum") {
    return {
      profile: PHASE45_ENGINE_ASSETS[requested],
      actualMode: requested,
      reasons: [],
    };
  }
  if (
    caps.crossOriginIsolated &&
    caps.sharedArrayBuffer &&
    caps.logicalCores >= 2
  ) {
    return {
      profile: PHASE45_ENGINE_ASSETS.maximum,
      actualMode: "maximum",
      reasons: [],
    };
  }
  return {
    profile: PHASE45_ENGINE_ASSETS.deep,
    actualMode: "deep",
    reasons: [
      "Maximum requested, but SharedArrayBuffer/cross-origin isolation or multiple logical cores are unavailable; using the full single-threaded Deep provider, never Lite masquerading as Maximum.",
    ],
  };
}

export function buildPhase45Budget(
  requested: Phase45EngineMode,
  intent: Phase45SearchIntent,
  multiPv: number,
  caps: Phase45DeviceCapabilities = detectPhase45DeviceCapabilities(),
): Phase45EngineBudget {
  const selected = choosePhase45Asset(requested, caps);
  const requestedPv =
    intent === "best-move" ? 1 : Math.max(1, Math.min(5, multiPv));
  const hot = caps.thermalHint === "hot";
  const constrained = caps.constrained || hot;
  const threads =
    selected.actualMode === "maximum"
      ? Math.max(2, Math.min(8, caps.logicalCores - 1 || 1))
      : 1;
  const base =
    selected.actualMode === "quick"
      ? { depth: 14, moveTimeMs: 650, hashMb: 24 }
      : selected.actualMode === "deep"
        ? { depth: 19, moveTimeMs: 1800, hashMb: 64 }
        : { depth: 21, moveTimeMs: 2400, hashMb: 128 };
  return {
    modeRequested: requested,
    modeActual: selected.actualMode,
    intent,
    threads: constrained ? 1 : threads,
    hashMb: constrained ? Math.min(32, base.hashMb) : base.hashMb,
    depth: constrained ? Math.max(11, base.depth - 2) : base.depth,
    moveTimeMs: constrained
      ? Math.max(450, Math.round(base.moveTimeMs * 0.72))
      : base.moveTimeMs,
    multiPv: requestedPv,
    reasons: [
      ...selected.reasons,
      ...(constrained
        ? ["Device/thermal guardrail reduced local compute budget."]
        : []),
      intent === "best-move"
        ? "MultiPV=1 reserved for strongest best-move search."
        : `Comparison search uses MultiPV=${requestedPv}.`,
    ],
  };
}

export function applyPhase45BudgetOverride(
  budget: Phase45EngineBudget,
  override: Phase45BudgetOverride | undefined,
  caps: Phase45DeviceCapabilities,
): Phase45EngineBudget {
  if (!override) return budget;
  const maxThreads =
    budget.modeActual === "maximum" ? Math.max(1, caps.logicalCores) : 1;
  const memoryCap =
    caps.memoryGb === null
      ? 256
      : Math.max(32, Math.floor(caps.memoryGb * 128));
  const moveTimeMs = Math.max(
    250,
    Math.min(120_000, Math.round(override.moveTimeMs ?? budget.moveTimeMs)),
  );
  const depth = Math.max(
    8,
    Math.min(80, Math.round(override.depth ?? budget.depth)),
  );
  const threads = Math.max(
    1,
    Math.min(maxThreads, Math.round(override.threads ?? budget.threads)),
  );
  const hashMb = Math.max(
    16,
    Math.min(memoryCap, 2048, Math.round(override.hashMb ?? budget.hashMb)),
  );
  return {
    ...budget,
    moveTimeMs,
    depth,
    threads: caps.constrained || caps.thermalHint === "hot" ? 1 : threads,
    hashMb:
      caps.constrained || caps.thermalHint === "hot"
        ? Math.min(32, hashMb)
        : hashMb,
    reasons: [
      ...budget.reasons,
      "User/controller budget override was clamped to Phase 45 time, memory, thread and thermal guardrails.",
    ],
  };
}

export function validateFullFen(fen: string): string {
  return requireStrictFen(fen);
}

function fnv1a(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export interface Phase45ValidatedPositionContext {
  currentFen: string;
  baseFen: string | null;
  movesUci: string[];
  reconstructedFen: string | null;
  historyComplete: boolean;
  historyCoverage: "complete" | "from-base" | "current-fen-only";
  uciPositionCommand: string;
}

/**
 * Validate every rule-state input before it reaches Stockfish/providers.
 *
 * A FEN import may have unknown pre-import repetition history, but ChessMettle can
 * still safely preserve all moves played after that FEN. We therefore separate
 * "reconstructable from this base" from "complete game history".
 */
export function validatePhase45PositionContext(
  context: Phase45PositionContext,
): Phase45ValidatedPositionContext {
  const currentFen = validateFullFen(context.fen);
  const moves = [...(context.movesUci ?? [])];
  if (moves.some((move) => !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))) {
    throw new Error("Invalid UCI move in Phase 45 position history.");
  }

  let baseFen: string | null = null;
  let reconstructedFen: string | null = null;
  let historyCoverage: Phase45ValidatedPositionContext["historyCoverage"] =
    "current-fen-only";
  let uciPositionCommand = `position fen ${currentFen}`;

  if (context.origin === "startpos") {
    baseFen = START_FEN;
    let state = createInitialState(START_FEN);
    for (const uci of moves) {
      const move = uciToMove(uci);
      if (!move) throw new Error(`Invalid UCI history move: ${uci}`);
      const next = applyGameMove(state, move);
      if (next === state)
        throw new Error(`Illegal UCI history move from startpos: ${uci}`);
      state = next;
    }
    reconstructedFen = validateFullFen(state.fen);
    if (reconstructedFen !== currentFen) {
      throw new Error(
        "Phase 45 history does not reconstruct the requested current FEN.",
      );
    }
    uciPositionCommand = `position startpos${moves.length ? ` moves ${moves.join(" ")}` : ""}`;
    historyCoverage = context.historyComplete ? "complete" : "from-base";
  } else if (context.origin === "fen" && context.baseFen) {
    baseFen = validateFullFen(context.baseFen);
    let state = createInitialState(baseFen);
    for (const uci of moves) {
      const move = uciToMove(uci);
      if (!move) throw new Error(`Invalid UCI history move: ${uci}`);
      const next = applyGameMove(state, move);
      if (next === state)
        throw new Error(
          `Illegal UCI history move from supplied base FEN: ${uci}`,
        );
      state = next;
    }
    reconstructedFen = validateFullFen(state.fen);
    if (reconstructedFen !== currentFen) {
      throw new Error(
        "Phase 45 base FEN + move history does not reconstruct the requested current FEN.",
      );
    }
    uciPositionCommand = `position fen ${baseFen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`;
    historyCoverage = context.historyComplete ? "complete" : "from-base";
  } else if (context.historyComplete) {
    throw new Error(
      "Phase 45 cannot mark history complete without a reconstructable origin/base.",
    );
  }

  return {
    currentFen,
    baseFen,
    movesUci: moves,
    reconstructedFen,
    historyComplete: context.historyComplete,
    historyCoverage,
    uciPositionCommand,
  };
}

export function phase45RuleStateKey(context: Phase45PositionContext): string {
  const validated = validatePhase45PositionContext(context);
  const repetitions = [...(context.repetitionKeys ?? [])].join(";");
  return [
    "phase45-rule-v2",
    validated.currentFen,
    context.origin ?? "unknown",
    validated.baseFen ?? "",
    fnv1a(validated.movesUci.join(" ")),
    fnv1a(repetitions),
    validated.historyCoverage,
  ].join("|");
}

export function buildUciPositionCommand(
  context: Phase45PositionContext,
): string {
  return validatePhase45PositionContext(context).uciPositionCommand;
}

/**
 * Repetition-sensitive engine results are reusable only when the caller can
 * reconstruct the relevant history. A bare/arbitrary FEN has exact board,
 * castling, en-passant and clock state, but unknown pre-FEN repetition state;
 * C3 therefore refuses cross-request cache reuse for that context.
 */
export function phase45CacheEligible(context: Phase45PositionContext): boolean {
  if (!context.historyComplete) return false;
  if (context.origin === "startpos") return true;
  return context.origin === "fen" && Boolean(context.baseFen);
}

export function phase45EngineCacheKey(
  context: Phase45PositionContext,
  profileId: string,
  budget: Phase45EngineBudget,
  netHint: string | null = null,
  searchMoves: string[] = [],
): string {
  return [
    phase45RuleStateKey(context),
    profileId,
    "engine:19.0.0",
    `net:${netHint ?? "unknown"}`,
    budget.modeActual,
    budget.intent,
    budget.threads,
    budget.hashMb,
    budget.depth,
    budget.moveTimeMs,
    budget.multiPv,
    `searchmoves:${[...searchMoves].sort().join(",")}`,
  ].join("|");
}

export function sideToMoveFromFen(fen: string): "white" | "black" {
  return validateFullFen(fen).split(" ")[1] === "w" ? "white" : "black";
}

export function scoreToWhitePerspective(
  value: number | null,
  fen: string,
): number | null {
  if (value === null) return null;
  return sideToMoveFromFen(fen) === "white" ? value : -value;
}

export function wdlToWhitePerspective(
  wdl: { win: number; draw: number; loss: number } | null,
  fen: string,
) {
  if (!wdl) return null;
  return sideToMoveFromFen(fen) === "white"
    ? { ...wdl }
    : { win: wdl.loss, draw: wdl.draw, loss: wdl.win };
}
