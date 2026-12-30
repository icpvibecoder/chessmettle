/**
 * ChessMettle Phase 48D — production corpus release contracts.
 *
 * This file contains metadata/access contracts only. Bulk corpus bytes, SQLite
 * indexes and PGN-derived shards must remain outside the CaffeineAI artifact.
 */
export type CorpusReleaseStatus =
  | "STAGING"
  | "VALIDATED"
  | "PUBLISHED"
  | "RETIRED"
  | "TEST_ONLY";

export type CorpusPrimaryLane =
  | "strong"
  | "intermediate"
  | "lower"
  | "rapid"
  | "blitz"
  | "recentHighQuality";

export interface CorpusReleaseFileRef {
  path: string;
  sha256: string;
  byteSize: number;
}

export interface CorpusReleaseSegmentRef {
  segmentId: string;
  immutable: true;
  relativePath: string;
  manifestSha256: string;
  gameCount: number;
  uniquePositionCount: number;
  primaryLaneCounts: Record<CorpusPrimaryLane, number>;
  coverageCounts: Record<string, number>;
  sourceIds: string[];
}

export interface CorpusReleaseChanges {
  addedSegments: string[];
  retiredSegments: string[];
  replacedSegments: Array<{ oldSegmentId: string; newSegmentIds: string[] }>;
}

export interface CorpusProductionRelease {
  schemaVersion: 1;
  phase: "48D";
  corpusId: "chessanvil-intelligence-corpus";
  releaseVersion: string;
  parentVersion: string | null;
  status: CorpusReleaseStatus;
  createdAt: string;
  totalAccessibleGames: number;
  minimumProductionGames: number;
  activeSegments: CorpusReleaseSegmentRef[];
  changes: CorpusReleaseChanges;
  composition: {
    primaryLaneCounts: Record<CorpusPrimaryLane, number>;
    coverageCounts: Record<string, number>;
    ratingBuckets: Record<string, number>;
    timeControlBuckets: Record<string, number>;
    yearBands: Record<string, number>;
    ecoFamilies: Record<string, number>;
  };
  provenance: Array<{
    sourceId: string;
    sourceUrl: string;
    license: string;
    licenseUrl: string;
    datasetVersions: string[];
  }>;
}

export interface CorpusReleaseCatalog {
  schemaVersion: 1;
  corpusId: "chessanvil-intelligence-corpus";
  activeRelease: string | null;
  releases: Array<{
    version: string;
    manifestPath: string;
    manifestSha256: string;
    status: CorpusReleaseStatus;
  }>;
}

export type CorpusRuntimeAvailability<T> =
  | { status: "AVAILABLE"; value: T }
  | { status: "UNAVAILABLE"; reason: string };

export function unavailableCorpus<T = never>(
  reason: string,
): CorpusRuntimeAvailability<T> {
  return { status: "UNAVAILABLE", reason };
}

export function isProductionCorpusReleaseUsable(
  release: CorpusProductionRelease,
): boolean {
  return (
    (release.status === "VALIDATED" || release.status === "PUBLISHED") &&
    release.totalAccessibleGames >= release.minimumProductionGames &&
    release.activeSegments.length > 0
  );
}
