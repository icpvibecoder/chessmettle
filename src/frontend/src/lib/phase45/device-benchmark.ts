import type { Phase45DeviceCapabilities } from "@/lib/phase45/types";

export interface Phase45DeviceBenchmarkSample {
  threads: number;
  hashMb: number;
  elapsedMs: number;
  nodes: number;
  depth: number;
  nps: number;
  completed: boolean;
}

export interface Phase45DeviceBenchmarkRecord {
  schema: 1;
  engineVersion: string;
  assetSha256: string | null;
  deviceFingerprint: string;
  sampledAt: string;
  samples: Phase45DeviceBenchmarkSample[];
}

export interface Phase45RecommendedCompute {
  threads: number;
  hashMb: number;
  reason: string;
}

export function deviceBenchmarkFingerprint(
  caps: Phase45DeviceCapabilities,
): string {
  return [
    caps.logicalCores,
    caps.memoryGb ?? "unknown",
    caps.crossOriginIsolated ? "iso" : "noiso",
    caps.sharedArrayBuffer ? "sab" : "nosab",
  ].join(":");
}

/** Choose the fastest measured completed sample, not the largest thread count. */
export function recommendMeasuredCompute(
  record: Phase45DeviceBenchmarkRecord | null,
  caps: Phase45DeviceCapabilities,
  fallback: Phase45RecommendedCompute,
): Phase45RecommendedCompute {
  if (!record || record.deviceFingerprint !== deviceBenchmarkFingerprint(caps))
    return fallback;
  const completed = record.samples.filter(
    (sample) => sample.completed && sample.nodes > 0 && sample.elapsedMs > 0,
  );
  if (!completed.length) return fallback;
  const winner = [...completed].sort(
    (a, b) => b.nps - a.nps || b.depth - a.depth || a.elapsedMs - b.elapsedMs,
  )[0];
  return {
    threads: Math.max(1, Math.min(caps.logicalCores, winner.threads)),
    hashMb: Math.max(16, winner.hashMb),
    reason: `Using measured device benchmark (${winner.threads} thread(s), ${winner.hashMb} MB, ${winner.nps} nps); larger allocations are not assumed faster.`,
  };
}
