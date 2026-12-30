import { withEngineSearchPermit } from "@/lib/chess/engine-search-scheduler";
import { parseUciScoreBound } from "@/lib/chess/engine-semantics";
import { createInitialState, repetitionKey } from "@/lib/chess/game-controller";
import { fallbackCandidates } from "@/lib/chess/multipv";
import { legalMoveChoices } from "@/lib/chess/practical-intelligence";
import type { EngineEvaluation } from "@/lib/chess/types";
import {
  applyPhase45BudgetOverride,
  buildPhase45Budget,
  buildUciPositionCommand,
  choosePhase45Asset,
  detectPhase45DeviceCapabilities,
  phase45CacheEligible,
  phase45EngineCacheKey,
  scoreToWhitePerspective,
  wdlToWhitePerspective,
} from "@/lib/phase45/engine-profiles";
import type {
  Phase45BudgetOverride,
  Phase45DeviceCapabilities,
  Phase45EngineBudget,
  Phase45EngineLine,
  Phase45EngineMode,
  Phase45EngineProvenance,
  Phase45Evaluation,
  Phase45PositionContext,
  Phase45SearchIntent,
  Phase45SearchResult,
  Phase45Wdl,
} from "@/lib/phase45/types";

interface WorkerLike {
  onmessage: ((event: MessageEvent<string>) => void) | null;
  onerror: ((event: Event) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: string): void;
  terminate(): void;
}

type WorkerFactory = (url: string) => WorkerLike;

export interface Phase45SearchProgress {
  requestId: number;
  depth: number;
  nodes: number | null;
  lines: Phase45EngineLine[];
  elapsedMs: number;
}

export interface Phase45SearchRequest {
  context: Phase45PositionContext;
  mode: Phase45EngineMode;
  intent: Phase45SearchIntent;
  multiPv?: number;
  device?: Phase45DeviceCapabilities;
  workerFactory?: WorkerFactory;
  signal?: AbortSignal;
  force?: boolean;
  /** Restricted root candidate verification. Never interpreted as unrestricted proof. */
  searchMoves?: string[];
  /** User/controller longer-search request, clamped to device/time/memory/thermal limits. */
  budgetOverride?: Phase45BudgetOverride;
  onProgress?: (progress: Phase45SearchProgress) => void;
}

interface ParsedInfo {
  rank: number;
  evaluation: Phase45Evaluation;
}

function defaultFactory(url: string): WorkerLike {
  return new Worker(url) as unknown as WorkerLike;
}

function nowMs(): number {
  return typeof performance !== "undefined" &&
    Number.isFinite(performance.now())
    ? performance.now()
    : Date.now();
}

function numberAfter(tokens: string[], key: string): number | null {
  const index = tokens.indexOf(key);
  if (index < 0) return null;
  const value = Number(tokens[index + 1]);
  return Number.isFinite(value) ? value : null;
}

export function parsePhase45Info(line: string, fen: string): ParsedInfo | null {
  const tokens = line.trim().split(/\s+/);
  if (
    tokens[0] !== "info" ||
    !tokens.includes("score") ||
    !tokens.includes("pv")
  )
    return null;
  const scoreIndex = tokens.indexOf("score");
  const kind = tokens[scoreIndex + 1];
  const raw = Number(tokens[scoreIndex + 2]);
  if (!Number.isFinite(raw)) return null;
  let scoreCp: number | null = null;
  let mate: number | null = null;
  const bound = parseUciScoreBound(tokens, scoreIndex);
  const score =
    kind === "cp"
      ? ({ kind: "cp", cp: raw, bound } as const)
      : kind === "mate"
        ? ({ kind: "mate", mateIn: raw, bound } as const)
        : null;
  if (!score) return null;
  if (score.kind === "cp") scoreCp = score.cp;
  else mate = score.mateIn;
  const pvIndex = tokens.indexOf("pv");
  const pv = tokens.slice(pvIndex + 1).filter(Boolean);
  const wdlIndex = tokens.indexOf("wdl");
  let wdl: Phase45Wdl | null = null;
  if (wdlIndex >= 0) {
    const win = Number(tokens[wdlIndex + 1]);
    const draw = Number(tokens[wdlIndex + 2]);
    const loss = Number(tokens[wdlIndex + 3]);
    if ([win, draw, loss].every(Number.isFinite)) wdl = { win, draw, loss };
  }
  const rank = numberAfter(tokens, "multipv") ?? 1;
  return {
    rank,
    evaluation: {
      score,
      scoreCpSideToMove: scoreCp,
      scoreCpWhite: scoreToWhitePerspective(scoreCp, fen),
      mateSideToMove: mate,
      mateWhite: scoreToWhitePerspective(mate, fen),
      wdlSideToMove: wdl,
      wdlWhite: wdlToWhitePerspective(wdl, fen),
      depth: numberAfter(tokens, "depth") ?? 0,
      selDepth: numberAfter(tokens, "seldepth"),
      nodes: numberAfter(tokens, "nodes"),
      nps: numberAfter(tokens, "nps"),
      pv,
      bestMove: pv[0] ?? null,
    },
  };
}

export function parseUciOptionName(line: string): string | null {
  if (!line.startsWith("option name ")) return null;
  const body = line.slice("option name ".length);
  const typeIndex = body.indexOf(" type ");
  const name = (typeIndex >= 0 ? body.slice(0, typeIndex) : body).trim();
  return name || null;
}

function toLegacyEvaluation(
  value: Phase45Evaluation,
  provenance?: Phase45EngineProvenance,
): EngineEvaluation | null {
  if (value.score.kind !== "cp" && value.score.kind !== "mate") return null;
  if (value.score.bound !== "exact") return null;
  const cp =
    value.score.kind === "cp"
      ? value.score.cp
      : value.score.mateIn > 0
        ? 10000
        : -10000;
  return {
    score: value.score,
    wdl: value.wdlSideToMove,
    provenance: provenance
      ? {
          providerId: provenance.providerId,
          engineName: provenance.engineName,
          engineVersion: provenance.engineVersion,
          net: provenance.net,
          source: "stockfish",
          historyComplete: provenance.historyComplete,
          fallback: Boolean(provenance.actualFallback),
          cacheKey: provenance.cacheKey,
          requestId: provenance.requestId,
        }
      : undefined,
    scoreCp: cp,
    mateIn: value.mateSideToMove,
    depth: value.depth,
    bestMove: value.bestMove,
    pv: value.pv,
  };
}

export function phase45LineToLegacy(
  line: Phase45EngineLine,
  provenance?: Phase45EngineProvenance,
) {
  return {
    rank: line.rank,
    rootMove: line.rootMove,
    evaluation: toLegacyEvaluation(line.evaluation, provenance),
    source: "stockfish" as const,
  };
}

function emptyProvenance(
  requestId: number,
  workerUrl: string,
  providerId: string,
  variant: string,
  budget: Phase45EngineBudget,
  cacheKey: string,
  historyComplete: boolean,
  searchMoves: string[],
): Phase45EngineProvenance {
  return {
    providerId,
    engineName: null,
    engineVersion: "19.0.0",
    net: null,
    assetVariant: variant,
    workerUrl,
    budget,
    cacheKey,
    historyComplete,
    requestId,
    elapsedMs: null,
    completedDepth: null,
    nodes: null,
    actualFallback: null,
    uciOptionsAdvertised: [],
    uciOptionsApplied: [],
    searchMoves,
  };
}

type Phase45DepthSnapshots = Map<number, Map<number, Phase45Evaluation>>;

function recordLineAtDepth(
  snapshots: Phase45DepthSnapshots,
  rank: number,
  evaluation: Phase45Evaluation,
): void {
  const depth = evaluation.depth;
  const atDepth = snapshots.get(depth) ?? new Map<number, Phase45Evaluation>();
  atDepth.set(rank, evaluation);
  snapshots.set(depth, atDepth);
}

function rankedLinesAtDepth(
  lines: Map<number, Phase45Evaluation>,
  limit: number,
): Phase45EngineLine[] {
  return [...lines.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rank, evaluation]) => ({
      rank,
      rootMove: evaluation.pv[0] ?? evaluation.bestMove ?? "",
      evaluation,
    }))
    .filter((line) => line.rootMove)
    .slice(0, limit);
}

/** Return the deepest snapshot containing the complete requested MultiPV rank set. */
export function coherentPhase45Lines(
  snapshots: Phase45DepthSnapshots,
  expected: number,
): Phase45EngineLine[] {
  const depths = [...snapshots.keys()].sort((a, b) => b - a);
  for (const depth of depths) {
    const rows = snapshots.get(depth)!;
    let complete = true;
    for (let rank = 1; rank <= expected; rank += 1) {
      if (!rows.has(rank)) {
        complete = false;
        break;
      }
    }
    if (complete) return rankedLinesAtDepth(rows, expected);
  }
  return [];
}

function bestProgressLines(
  snapshots: Phase45DepthSnapshots,
  limit: number,
): Phase45EngineLine[] {
  const depth = [...snapshots.keys()].sort((a, b) => b - a)[0];
  return depth === undefined
    ? []
    : rankedLinesAtDepth(snapshots.get(depth)!, limit);
}

function terminalOutcomeForContext(context: Phase45PositionContext) {
  const state = createInitialState(context.fen);
  if (state.result === "white" || state.result === "black") {
    return { kind: "checkmate" as const, winner: state.result };
  }
  if (state.result === "draw") {
    if (state.drawReason === "stalemate")
      return { kind: "stalemate" as const, winner: null };
    return {
      kind: "draw" as const,
      winner: null,
      reason: state.drawReason ?? "draw",
    };
  }
  if (context.historyComplete && context.repetitionKeys?.length) {
    const current = repetitionKey(context.fen);
    const occurrences = context.repetitionKeys.filter(
      (key) => key === current,
    ).length;
    if (occurrences >= 5) {
      return {
        kind: "draw" as const,
        winner: null,
        reason: "fivefold-repetition",
      };
    }
  }
  return null;
}

export class Phase45EngineSession {
  private sequence = 0;
  private activeWorker: WorkerLike | null = null;
  private cache = new Map<string, Phase45SearchResult>();
  private netByProvider = new Map<string, string>();

  cancel(): void {
    this.sequence += 1;
    try {
      this.activeWorker?.postMessage("stop");
      this.activeWorker?.terminate();
    } catch {
      // Cancellation is best-effort and never leaks into the UI.
    }
    this.activeWorker = null;
  }

  clearCache(): void {
    this.cache.clear();
  }

  async search(request: Phase45SearchRequest): Promise<Phase45SearchResult> {
    return withEngineSearchPermit(() => this.searchWithinPermit(request));
  }

  private async searchWithinPermit(
    request: Phase45SearchRequest,
  ): Promise<Phase45SearchResult> {
    const first = await this.runSearch(request);
    if (
      first.available ||
      first.cancelled ||
      first.stale ||
      request.mode === "quick"
    ) {
      return first;
    }

    // Phase 4 keeps engine labels honest while ensuring a usable analysis path.
    // Maximum may already have been downgraded to Deep by device capability checks.
    // We only try a tier once, then fall all the way to the verified bundled Quick
    // provider. The requested mode is preserved in provenance so UI/analytics can
    // distinguish a real full-engine result from an explicit fallback.
    if (
      request.mode === "maximum" &&
      first.provenance.budget.modeActual === "maximum"
    ) {
      const deep = await this.runSearch({
        ...request,
        mode: "deep",
        force: true,
      });
      if (deep.available || deep.cancelled || deep.stale) {
        return {
          ...deep,
          provenance: {
            ...deep.provenance,
            budget: { ...deep.provenance.budget, modeRequested: "maximum" },
            actualFallback: "full-multi-unavailable→full-single",
          },
          reviewReasons: [
            ...first.reviewReasons,
            ...deep.reviewReasons,
            "Maximum full multithread execution failed or was unavailable; explicit full single-thread Deep fallback was used.",
          ],
        };
      }

      const quick = await this.runSearch({
        ...request,
        mode: "quick",
        force: true,
      });
      return {
        ...quick,
        readiness: "review",
        provenance: {
          ...quick.provenance,
          budget: { ...quick.provenance.budget, modeRequested: "maximum" },
          actualFallback:
            "full-multi-unavailable→full-single-unavailable→lite-single",
        },
        reviewReasons: [
          ...first.reviewReasons,
          ...deep.reviewReasons,
          ...quick.reviewReasons,
          "Maximum and Deep full Stockfish providers were unavailable; verified bundled Quick/Lite was used and is explicitly labelled as a fallback.",
        ],
      };
    }

    // Deep may be the originally requested tier, or the device-safe actual tier for
    // Maximum when SharedArrayBuffer/cross-origin isolation is unavailable.
    const quick = await this.runSearch({
      ...request,
      mode: "quick",
      force: true,
    });
    const requested = request.mode;
    const fallbackLabel =
      requested === "maximum"
        ? "full-single-unavailable→lite-single"
        : "full-single-unavailable→lite-single";
    return {
      ...quick,
      readiness: "review",
      provenance: {
        ...quick.provenance,
        budget: { ...quick.provenance.budget, modeRequested: requested },
        actualFallback: fallbackLabel,
      },
      reviewReasons: [
        ...first.reviewReasons,
        ...quick.reviewReasons,
        `${requested === "maximum" ? "Maximum requested a device-safe Deep path, but" : "Deep"} full Stockfish was unavailable; verified bundled Quick/Lite was used and is explicitly labelled as a fallback.`,
      ],
    };
  }

  private async runSearch(
    request: Phase45SearchRequest,
  ): Promise<Phase45SearchResult> {
    const requestId = ++this.sequence;
    const device = request.device ?? detectPhase45DeviceCapabilities();
    const baseBudget = buildPhase45Budget(
      request.mode,
      request.intent,
      request.multiPv ?? 3,
      device,
    );
    const budget = applyPhase45BudgetOverride(
      baseBudget,
      request.budgetOverride,
      device,
    );
    const selected = choosePhase45Asset(request.mode, device);
    const legal = new Set(
      legalMoveChoices(request.context.fen).map((entry) => entry.uci),
    );
    const requestedSearchMoves = [...new Set(request.searchMoves ?? [])];
    if (requestedSearchMoves.some((move) => !legal.has(move))) {
      const knownNet = this.netByProvider.get(selected.profile.id) ?? null;
      const cacheKey = phase45EngineCacheKey(
        request.context,
        selected.profile.id,
        budget,
        knownNet,
        requestedSearchMoves,
      );
      const provenance = emptyProvenance(
        requestId,
        selected.profile.workerUrl,
        selected.profile.id,
        selected.profile.variant,
        budget,
        cacheKey,
        request.context.historyComplete,
        requestedSearchMoves,
      );
      return this.unavailableResult(
        request,
        provenance,
        [],
        "illegal-searchmoves-candidate",
      );
    }
    const searchMoves = requestedSearchMoves.slice(0, 12);
    const knownNet = this.netByProvider.get(selected.profile.id) ?? null;
    const cacheKey = phase45EngineCacheKey(
      request.context,
      selected.profile.id,
      budget,
      knownNet,
      searchMoves,
    );
    const cacheEligible = phase45CacheEligible(request.context);
    if (!request.force && cacheEligible) {
      const cached = this.cache.get(cacheKey);
      if (cached)
        return {
          ...cached,
          cacheHit: true,
          provenance: { ...cached.provenance, requestId },
        };
    }
    const provenance = emptyProvenance(
      requestId,
      selected.profile.workerUrl,
      selected.profile.id,
      selected.profile.variant,
      budget,
      cacheKey,
      request.context.historyComplete,
      searchMoves,
    );
    const reviewReasons = [...selected.reasons];
    if (!request.context.historyComplete) {
      reviewReasons.push(
        "Full pre-FEN repetition history was not supplied; current six-field FEN is exact but prior repetition state cannot be reconstructed for engine search.",
      );
    }
    if (searchMoves.length) {
      reviewReasons.push(
        "This is a restricted searchmoves verification pass; it is evidence about supplied candidates, not proof of the unrestricted best move.",
      );
    }

    const terminal = terminalOutcomeForContext(request.context);
    if (terminal) {
      return {
        readiness: "pass",
        terminal,
        available: true,
        stale: false,
        cancelled: false,
        cacheHit: false,
        bestMove: null,
        lines: [],
        provenance: {
          ...provenance,
          providerId: "chessmettle-rules",
          engineName: null,
          actualFallback: null,
        },
        reviewReasons: [
          ...reviewReasons,
          "Position is terminal by the ChessMettle rules engine; no UCI search was required.",
        ],
      };
    }

    const factory = request.workerFactory ?? defaultFactory;
    let worker: WorkerLike;
    try {
      worker = factory(selected.profile.workerUrl);
    } catch {
      return this.unavailableResult(
        request,
        provenance,
        reviewReasons,
        "engine-worker-unavailable",
      );
    }
    this.activeWorker = worker;

    const result = await new Promise<Phase45SearchResult>((resolve) => {
      let settled = false;
      let sawUci = false;
      let readySent = false;
      let engineName: string | null = null;
      let net: string | null = null;
      const options = new Set<string>();
      const applied: string[] = [];
      const snapshots: Phase45DepthSnapshots = new Map();
      const expectedLines = Math.max(
        1,
        Math.min(budget.multiPv, searchMoves.length || legal.size),
      );
      const started = nowMs();
      let timer: ReturnType<typeof setTimeout> | null = null;

      const snapshotProvenance = (
        actualFallback: string | null = null,
      ): Phase45EngineProvenance => {
        const ranked = coherentPhase45Lines(snapshots, expectedLines);
        const progress = ranked.length
          ? ranked
          : bestProgressLines(snapshots, budget.multiPv);
        const deepest = progress.reduce(
          (best, line) =>
            line.evaluation.depth > (best?.evaluation.depth ?? -1)
              ? line
              : best,
          undefined as Phase45EngineLine | undefined,
        );
        return {
          ...provenance,
          engineName,
          net,
          elapsedMs: Math.max(0, Math.round(nowMs() - started)),
          completedDepth: deepest?.evaluation.depth ?? null,
          nodes: deepest?.evaluation.nodes ?? null,
          actualFallback,
          uciOptionsAdvertised: [...options].sort(),
          uciOptionsApplied: [...applied],
        };
      };

      const finish = (value: Phase45SearchResult) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        try {
          worker.terminate();
        } catch {
          /* best effort */
        }
        if (this.activeWorker === worker) this.activeWorker = null;
        resolve(value);
      };

      const abort = () =>
        finish({
          readiness: "review",
          terminal: null,
          available: false,
          stale: requestId !== this.sequence,
          cancelled: true,
          cacheHit: false,
          bestMove: null,
          lines: [],
          provenance: snapshotProvenance(),
          fallbackReason: "cancelled",
          reviewReasons: [
            ...reviewReasons,
            "Search was cancelled before completion.",
          ],
        });

      request.signal?.addEventListener("abort", abort, { once: true });
      if (request.signal?.aborted) {
        abort();
        return;
      }

      timer = setTimeout(() => {
        try {
          worker.postMessage("stop");
        } catch {
          /* ignore */
        }
        finish(
          this.unavailableResult(
            request,
            snapshotProvenance(),
            reviewReasons,
            "engine-search-timeout",
          ),
        );
      }, budget.moveTimeMs + 9000);

      const applyIfAdvertised = (
        name: string,
        value: string | number | boolean,
        important = false,
      ) => {
        if (!options.has(name)) {
          if (important)
            reviewReasons.push(
              `Engine did not advertise required analysis option ${name}; no unsupported UCI command was sent.`,
            );
          return;
        }
        const command = `setoption name ${name} value ${String(value)}`;
        worker.postMessage(command);
        applied.push(command);
      };

      worker.onerror = () =>
        finish(
          this.unavailableResult(
            request,
            snapshotProvenance(),
            reviewReasons,
            "engine-worker-error",
          ),
        );
      worker.onmessageerror = () =>
        finish(
          this.unavailableResult(
            request,
            snapshotProvenance(),
            reviewReasons,
            "engine-message-error",
          ),
        );
      worker.onmessage = (event: MessageEvent<string>) => {
        const text = String(event.data).trim();
        if (!text) return;
        if (text.startsWith("id name ")) {
          engineName = text.slice("id name ".length).trim() || "Stockfish";
          return;
        }
        if (text.startsWith("option name ")) {
          const name = parseUciOptionName(text);
          if (name) options.add(name);
          if (/^option name EvalFile\b/.test(text)) {
            const match = text.match(/\bdefault\s+([^\s]+)/);
            if (match?.[1]) net = match[1];
          }
          return;
        }
        if (text === "uciok") {
          sawUci = true;
          applyIfAdvertised("Hash", budget.hashMb);
          applyIfAdvertised("MultiPV", budget.multiPv, true);
          applyIfAdvertised("UCI_LimitStrength", false, true);
          applyIfAdvertised("Skill Level", 20, true);
          applyIfAdvertised("UCI_ShowWDL", true);
          if (budget.threads > 1)
            applyIfAdvertised("Threads", budget.threads, true);
          worker.postMessage("isready");
          readySent = true;
          return;
        }
        if (text === "readyok" && sawUci && readySent) {
          try {
            worker.postMessage(buildUciPositionCommand(request.context));
          } catch (error) {
            finish(
              this.unavailableResult(
                request,
                snapshotProvenance(),
                reviewReasons,
                error instanceof Error
                  ? error.message
                  : "invalid-position-context",
              ),
            );
            return;
          }
          const searchPrefix = searchMoves.length
            ? `go searchmoves ${searchMoves.join(" ")}`
            : "go";
          worker.postMessage(
            `${searchPrefix} depth ${budget.depth} movetime ${budget.moveTimeMs}`,
          );
          return;
        }
        if (text.includes("CRITICAL ERROR:")) {
          finish(
            this.unavailableResult(
              request,
              snapshotProvenance(),
              reviewReasons,
              "stockfish-critical-error",
            ),
          );
          return;
        }
        if (text.startsWith("info")) {
          const parsed = parsePhase45Info(text, request.context.fen);
          if (parsed) {
            recordLineAtDepth(snapshots, parsed.rank, parsed.evaluation);
            const progressive = coherentPhase45Lines(snapshots, expectedLines);
            const visible = progressive.length
              ? progressive
              : bestProgressLines(snapshots, budget.multiPv);
            request.onProgress?.({
              requestId,
              depth: Math.max(
                ...visible.map((line) => line.evaluation.depth),
                0,
              ),
              nodes: visible[0]?.evaluation.nodes ?? null,
              lines: visible,
              elapsedMs: Math.max(0, Math.round(nowMs() - started)),
            });
          }
          return;
        }
        if (!text.startsWith("bestmove")) return;
        const token = text.split(/\s+/)[1] ?? "";
        const bestMove = token === "0000" || token === "(none)" ? null : token;
        if (bestMove && !legal.has(bestMove)) {
          finish(
            this.unavailableResult(
              request,
              snapshotProvenance(),
              reviewReasons,
              "stockfish-returned-illegal-move",
            ),
          );
          return;
        }
        const ranked = coherentPhase45Lines(snapshots, expectedLines);
        if (!ranked.length) {
          finish(
            this.unavailableResult(
              request,
              snapshotProvenance(),
              reviewReasons,
              "incoherent-multipv-snapshot",
            ),
          );
          return;
        }
        const stale = requestId !== this.sequence;
        const missingStrengthControl =
          !options.has("Skill Level") ||
          !options.has("UCI_LimitStrength") ||
          !options.has("MultiPV");
        const value: Phase45SearchResult = {
          readiness: stale || missingStrengthControl ? "review" : "pass",
          terminal: null,
          available: true,
          stale,
          cancelled: false,
          cacheHit: false,
          bestMove,
          lines: ranked,
          provenance: snapshotProvenance(),
          reviewReasons: [
            ...reviewReasons,
            ...(stale
              ? [
                  "Result was superseded by a newer search and must not update the UI.",
                ]
              : []),
            ...(missingStrengthControl
              ? [
                  "Live UCI handshake did not advertise every required analysis-strength control; output is retained with REVIEW readiness.",
                ]
              : []),
          ],
        };
        finish(value);
      };
      worker.postMessage("uci");
    });

    if (!result.stale && !result.cancelled && result.available) {
      if (result.provenance.net)
        this.netByProvider.set(
          result.provenance.providerId,
          result.provenance.net,
        );
      const resolvedKey = phase45EngineCacheKey(
        request.context,
        result.provenance.providerId,
        budget,
        result.provenance.net,
        searchMoves,
      );
      const resolved = {
        ...result,
        provenance: { ...result.provenance, cacheKey: resolvedKey },
      };
      if (cacheEligible) {
        this.cache.set(resolvedKey, resolved);
        this.cache.set(cacheKey, resolved);
      }
      return resolved;
    }
    return result;
  }

  private unavailableResult(
    request: Phase45SearchRequest,
    provenance: Phase45EngineProvenance,
    reviewReasons: string[],
    reason: string,
  ): Phase45SearchResult {
    // Quick preserves ChessMettle's deterministic legal fallback. Deep/Maximum
    // never pretend Lite/fallback output is full Stockfish.
    if (request.mode === "quick") {
      const fallback = fallbackCandidates(
        request.context.fen,
        request.intent === "best-move" ? 1 : (request.multiPv ?? 3),
      );
      const lines: Phase45EngineLine[] = fallback.map((line) => ({
        rank: line.rank,
        rootMove: line.rootMove,
        evaluation: {
          score: { kind: "unavailable", reason },
          scoreCpSideToMove: null,
          scoreCpWhite: null,
          mateSideToMove: null,
          mateWhite: null,
          wdlSideToMove: null,
          wdlWhite: null,
          depth: 0,
          selDepth: null,
          nodes: null,
          nps: null,
          pv: [line.rootMove],
          bestMove: line.rootMove,
        },
      }));
      return {
        readiness: "review",
        terminal: null,
        available: false,
        stale: false,
        cancelled: false,
        cacheHit: false,
        bestMove: lines[0]?.rootMove ?? null,
        lines,
        provenance: { ...provenance, actualFallback: reason },
        fallbackReason: reason,
        reviewReasons: [
          ...reviewReasons,
          `Quick Stockfish was unavailable (${reason}); legal deterministic fallback candidates are unscored.`,
        ],
      };
    }
    return {
      readiness: "review",
      terminal: null,
      available: false,
      stale: false,
      cancelled: false,
      cacheHit: false,
      bestMove: null,
      lines: [],
      provenance: { ...provenance, actualFallback: reason },
      fallbackReason: reason,
      reviewReasons: [
        ...reviewReasons,
        `${request.mode === "maximum" ? "Maximum" : "Deep"} full Stockfish asset/provider is unavailable (${reason}); ChessMettle will not silently label Lite as full Stockfish.`,
      ],
    };
  }
}
