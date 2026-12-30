import {
  deviceBenchmarkFingerprint,
  recommendMeasuredCompute,
} from "@/lib/phase45/device-benchmark";
import { parseUciOptionName } from "@/lib/phase45/phase45-engine";
import {
  type Phase45ProviderResponse,
  validateProviderCandidates,
} from "@/lib/phase45/provider-adapters";
import { describe, expect, it } from "vitest";

const startFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Phase 45 Maximum integration guards", () => {
  it("parses advertised UCI option names instead of assuming them", () => {
    expect(
      parseUciOptionName(
        "option name Skill Level type spin default 20 min 0 max 20",
      ),
    ).toBe("Skill Level");
    expect(
      parseUciOptionName(
        "option name UCI_LimitStrength type check default false",
      ),
    ).toBe("UCI_LimitStrength");
    expect(parseUciOptionName("uciok")).toBeNull();
  });

  it("drops illegal external-provider candidates at the chess boundary", () => {
    const response: Phase45ProviderResponse = {
      readiness: "pass",
      identity: {
        providerId: "test",
        modelId: "test",
        modelVersion: "1",
        artifactSha256: "abc",
        runtime: "test",
        license: "test",
      },
      candidates: [{ move: "e2e4" }, { move: "e2e5" }, { move: "e2e4" }],
      elapsedMs: 10,
      notes: [],
    };
    const valid = validateProviderCandidates(startFen, response);
    expect(valid.candidates.map((item) => item.move)).toEqual(["e2e4"]);
    expect(valid.notes.join(" ")).toContain("rejected");
  });

  it("uses measured device throughput rather than largest thread count", () => {
    const caps = {
      logicalCores: 8,
      memoryGb: 8,
      crossOriginIsolated: true,
      sharedArrayBuffer: true,
      constrained: false,
      thermalHint: "cool" as const,
    };
    const recommended = recommendMeasuredCompute(
      {
        schema: 1,
        engineVersion: "19.0.0",
        assetSha256: null,
        deviceFingerprint: deviceBenchmarkFingerprint(caps),
        sampledAt: "2026-10-02T00:00:00Z",
        samples: [
          {
            threads: 8,
            hashMb: 128,
            elapsedMs: 1000,
            nodes: 900_000,
            depth: 20,
            nps: 900_000,
            completed: true,
          },
          {
            threads: 4,
            hashMb: 96,
            elapsedMs: 1000,
            nodes: 1_100_000,
            depth: 21,
            nps: 1_100_000,
            completed: true,
          },
        ],
      },
      caps,
      { threads: 2, hashMb: 64, reason: "fallback" },
    );
    expect(recommended.threads).toBe(4);
  });
});
