import type { SearchBudget, SearchPriority } from "@/lib/chess/engine-power";

export type DeviceTier = "constrained" | "balanced" | "high-performance";

export interface DeviceProfile {
  tier: DeviceTier;
  logicalCores: number;
  memoryGb: number | null;
  benchmarkMs: number | null;
  maxHashMb: number;
  maxDepthBoost: number;
  maxConcurrentSearches: number;
  summary: string;
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

function finiteOr(value: number | undefined, fallback: number): number {
  return Number.isFinite(value) && value && value > 0 ? value : fallback;
}

/**
 * Strict transposition identity used for analysis reuse. The full board state,
 * side to move, castling rights, en-passant square and halfmove clock are kept.
 * Only the PGN-style fullmove counter is dropped because it cannot change the
 * chess position or the 50-move-rule state.
 */
export function transpositionKey(fen: string): string {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 5) return fen.trim();
  return parts.slice(0, 5).join(" ");
}

function microBenchmark(): number | null {
  if (typeof performance === "undefined") return null;
  const started = performance.now();
  let value = 0x12345678;
  for (let index = 0; index < 60_000; index += 1) {
    value = Math.imul(value ^ index, 1664525) + 1013904223;
  }
  // Keep the loop observable to optimizers without leaking anything.
  if (value === Number.MIN_SAFE_INTEGER) return null;
  return Math.max(0.01, performance.now() - started);
}

/**
 * Lightweight local calibration. It never fingerprints the user remotely and
 * never persists the measurements. Values only cap local Stockfish resource use.
 */
export function detectDeviceProfile(): DeviceProfile {
  const nav =
    typeof navigator === "undefined"
      ? null
      : (navigator as NavigatorWithMemory);
  const logicalCores = finiteOr(nav?.hardwareConcurrency, 2);
  const memoryGb =
    nav?.deviceMemory && nav.deviceMemory > 0 ? nav.deviceMemory : null;
  const benchmarkMs = microBenchmark();

  const constrainedByCores = logicalCores <= 2;
  const constrainedByMemory = memoryGb !== null && memoryGb <= 2;
  const slowBenchmark = benchmarkMs !== null && benchmarkMs >= 18;
  const highByCores = logicalCores >= 8;
  const highByMemory = memoryGb !== null && memoryGb >= 8;
  const fastBenchmark = benchmarkMs !== null && benchmarkMs <= 6;

  const tier: DeviceTier =
    constrainedByCores || constrainedByMemory || slowBenchmark
      ? "constrained"
      : highByCores && (highByMemory || memoryGb === null) && fastBenchmark
        ? "high-performance"
        : "balanced";

  if (tier === "constrained") {
    return {
      tier,
      logicalCores,
      memoryGb,
      benchmarkMs,
      maxHashMb: 24,
      maxDepthBoost: 0,
      maxConcurrentSearches: 1,
      summary: "Conservative local engine limits selected for this device.",
    };
  }
  if (tier === "high-performance") {
    return {
      tier,
      logicalCores,
      memoryGb,
      benchmarkMs,
      maxHashMb: 96,
      maxDepthBoost: 2,
      maxConcurrentSearches: 1,
      summary: "Higher local verification ceiling enabled for this device.",
    };
  }
  return {
    tier,
    logicalCores,
    memoryGb,
    benchmarkMs,
    maxHashMb: 64,
    maxDepthBoost: 1,
    maxConcurrentSearches: 1,
    summary: "Balanced local engine limits selected for this device.",
  };
}

export function applyDeviceBudget(
  budget: SearchBudget,
  profile: DeviceProfile,
): SearchBudget {
  const boost = profile.maxDepthBoost;
  return {
    ...budget,
    depth: Math.max(9, budget.depth + boost),
    verificationDepth: Math.max(
      budget.depth + boost,
      budget.verificationDepth + boost,
    ),
    hashMb: Math.min(profile.maxHashMb, budget.hashMb),
    moveTimeMs:
      profile.tier === "constrained"
        ? Math.max(300, Math.round(budget.moveTimeMs * 0.8))
        : budget.moveTimeMs,
    verificationTimeMs:
      profile.tier === "constrained"
        ? Math.max(550, Math.round(budget.verificationTimeMs * 0.78))
        : profile.tier === "high-performance"
          ? Math.round(budget.verificationTimeMs * 1.12)
          : budget.verificationTimeMs,
    reasons: [...budget.reasons, profile.summary],
  };
}

export type SearchJobPriority = 1 | 2 | 3 | 4;

function priorityValue(
  priority: SearchPriority | SearchJobPriority,
): SearchJobPriority {
  if (typeof priority === "number") return priority;
  return priority === "critical" ? 4 : priority === "normal" ? 3 : 2;
}

interface QueueEntry<T> {
  id: number;
  priority: SearchJobPriority;
  task: () => Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
  cancelled: boolean;
}

/**
 * Browser-safe single-engine scheduler. New visible/critical work jumps ahead
 * of queued background work; queued jobs can be cancelled before they start.
 */
export class EngineSearchScheduler {
  private queue: QueueEntry<unknown>[] = [];
  private running = false;
  private sequence = 0;

  schedule<T>(
    task: () => Promise<T>,
    priority: SearchPriority | SearchJobPriority = 3,
  ): { id: number; promise: Promise<T>; cancel: () => void } {
    const id = ++this.sequence;
    let entry!: QueueEntry<T>;
    const promise = new Promise<T>((resolve, reject) => {
      entry = {
        id,
        priority: priorityValue(priority),
        task,
        resolve,
        reject,
        cancelled: false,
      };
      this.queue.push(entry as QueueEntry<unknown>);
      this.queue.sort((a, b) => b.priority - a.priority || a.id - b.id);
      void this.drain();
    });
    return {
      id,
      promise,
      cancel: () => {
        entry.cancelled = true;
      },
    };
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length) {
        const next = this.queue.shift();
        if (!next) break;
        if (next.cancelled) {
          next.reject(new Error("Engine search cancelled before execution."));
          continue;
        }
        try {
          next.resolve(await next.task());
        } catch (error) {
          next.reject(error);
        }
      }
    } finally {
      this.running = false;
    }
  }

  get pending(): number {
    return this.queue.filter((item) => !item.cancelled).length;
  }
}

export interface AnalysisProvider<TResult> {
  id: string;
  label: string;
  location: "browser" | "cloud";
  available: () => boolean;
  analyze: () => Promise<TResult>;
}

/** Local provider is the only enabled provider in Phase 9D. */
export function localAnalysisProvider<TResult>(
  analyze: () => Promise<TResult>,
): AnalysisProvider<TResult> {
  return {
    id: "local-stockfish",
    label: "Local Stockfish",
    location: "browser",
    available: () => true,
    analyze,
  };
}

/**
 * Provider selection is intentionally capability-only. A future cloud provider
 * can implement the same interface, but Phase 9D performs no remote engine call.
 */
export function selectAnalysisProvider<TResult>(
  providers: readonly AnalysisProvider<TResult>[],
): AnalysisProvider<TResult> {
  const local = providers.find(
    (provider) => provider.location === "browser" && provider.available(),
  );
  if (local) return local;
  const available = providers.find((provider) => provider.available());
  if (!available) throw new Error("No analysis provider is available.");
  return available;
}
