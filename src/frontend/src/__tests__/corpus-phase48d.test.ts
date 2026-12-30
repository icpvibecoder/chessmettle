import {
  type CorpusProductionRelease,
  isProductionCorpusReleaseUsable,
  unavailableCorpus,
} from "@/corpus/production-release";
import { describe, expect, it } from "vitest";

function release(
  total: number,
  status: CorpusProductionRelease["status"],
): CorpusProductionRelease {
  return {
    schemaVersion: 1,
    phase: "48D",
    corpusId: "chessanvil-intelligence-corpus",
    releaseVersion: "v1",
    parentVersion: null,
    status,
    createdAt: "2026-10-03T00:00:00Z",
    totalAccessibleGames: total,
    minimumProductionGames: 10_000_000,
    activeSegments: total
      ? [
          {
            segmentId: "seg",
            immutable: true,
            relativePath: "segments/seg",
            manifestSha256: "a".repeat(64),
            gameCount: total,
            uniquePositionCount: 1,
            primaryLaneCounts: {
              strong: total,
              intermediate: 0,
              lower: 0,
              rapid: 0,
              blitz: 0,
              recentHighQuality: 0,
            },
            coverageCounts: {},
            sourceIds: ["lichess-standard-games"],
          },
        ]
      : [],
    changes: { addedSegments: [], retiredSegments: [], replacedSegments: [] },
    composition: {
      primaryLaneCounts: {
        strong: total,
        intermediate: 0,
        lower: 0,
        rapid: 0,
        blitz: 0,
        recentHighQuality: 0,
      },
      coverageCounts: {},
      ratingBuckets: {},
      timeControlBuckets: {},
      yearBands: {},
      ecoFamilies: {},
    },
    provenance: [],
  };
}

describe("Phase 48D production release contracts", () => {
  it("requires validated/published 10M+ releases", () => {
    expect(
      isProductionCorpusReleaseUsable(release(10_000_000, "VALIDATED")),
    ).toBe(true);
    expect(
      isProductionCorpusReleaseUsable(release(9_999_999, "VALIDATED")),
    ).toBe(false);
    expect(
      isProductionCorpusReleaseUsable(release(10_000_000, "STAGING")),
    ).toBe(false);
  });
  it("provides honest corpus-unavailable state", () => {
    expect(unavailableCorpus("index offline")).toEqual({
      status: "UNAVAILABLE",
      reason: "index offline",
    });
  });
});
