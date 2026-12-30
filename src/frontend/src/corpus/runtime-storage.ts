import type {
  EnginePositionEvidence,
  HumanPositionEvidence,
  PositionEvidenceFilters,
  VariationNode,
} from "./position-evidence";
import type {
  CorpusProductionRelease,
  CorpusReleaseCatalog,
} from "./production-release";
import type { EvaluationRecord, PositionHash } from "./types";

export type CorpusBackendKind = "HTTP_OBJECT" | "ICP_SHARDED" | "MIGRATING";
export type CorpusRuntimeState = "AVAILABLE" | "DEGRADED" | "UNAVAILABLE";

export interface CorpusStorageObjectMeta {
  path: string;
  byteSize: number;
  sha256?: string;
  immutable: boolean;
  etag?: string;
  contentType?: string;
}

/**
 * Bulk-byte boundary. Product code must not know whether a shard lives in a
 * conventional object store, Caffeine file storage, or one/many ICP canisters.
 */
export interface CorpusStorageAdapter {
  readonly backendId: string;
  readonly kind: CorpusBackendKind;
  health(): Promise<{ state: CorpusRuntimeState; detail?: string }>;
  readText(path: string): Promise<string>;
  readBytes(
    path: string,
    range?: { offset: number; length: number },
  ): Promise<Uint8Array>;
  stat(path: string): Promise<CorpusStorageObjectMeta | null>;
}

export interface CorpusIndexPositionRequest {
  positionHash: PositionHash;
  normalizedFEN?: string;
  filters?: PositionEvidenceFilters;
  limit?: number;
  cursor?: string | null;
}

export interface CorpusIndexPositionResponse {
  human: HumanPositionEvidence;
  representativeGames?: {
    results: Array<Record<string, unknown>>;
    nextCursor: string | null;
  };
  engine?: EnginePositionEvidence;
}

/**
 * Query boundary over precomputed Phase 48F/48E indexes. Implementations must
 * never fall back to raw-PGN scans on a request path.
 */
export interface CorpusIndex {
  readonly indexId: string;
  health(): Promise<{ state: CorpusRuntimeState; detail?: string }>;
  position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusIndexPositionResponse | null>;
  openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth?: number,
  ): Promise<VariationNode | null>;
  evaluations(
    positionHash: PositionHash,
    normalizedFEN?: string,
  ): Promise<EvaluationRecord[]>;
}

export interface CorpusCacheEntry<T> {
  releaseVersion: string;
  value: T;
  storedAt: number;
  expiresAt: number | null;
}

/** Version-aware cache contract. Every key is release-scoped. */
export interface CorpusRuntimeCache {
  get<T>(
    namespace: string,
    releaseVersion: string,
    key: string,
  ): Promise<T | null>;
  set<T>(
    namespace: string,
    releaseVersion: string,
    key: string,
    value: T,
    ttlSeconds?: number,
  ): Promise<void>;
  invalidateRelease(releaseVersion: string): Promise<void>;
  clearNamespace(namespace: string): Promise<void>;
}

export interface CorpusRepositorySnapshot {
  catalog: CorpusReleaseCatalog;
  release: CorpusProductionRelease;
  storageBackendId: string;
  indexId: string;
}

export type CorpusRepositoryResult<T> =
  | {
      state: "AVAILABLE";
      value: T;
      releaseVersion: string;
      cached: boolean;
    }
  | {
      state: "DEGRADED" | "UNAVAILABLE";
      reason: string;
      releaseVersion?: string;
      fallbackSafe: true;
    };

/** Product-facing boundary. Existing chess systems should depend on this only. */
export interface CorpusRepository {
  snapshot(
    forceRefresh?: boolean,
  ): Promise<CorpusRepositoryResult<CorpusRepositorySnapshot>>;
  position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusRepositoryResult<CorpusIndexPositionResponse>>;
  openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth?: number,
  ): Promise<CorpusRepositoryResult<VariationNode>>;
  evaluations(
    positionHash: PositionHash,
    normalizedFEN?: string,
  ): Promise<CorpusRepositoryResult<EvaluationRecord[]>>;
  invalidateVersion(releaseVersion: string): Promise<void>;
}
