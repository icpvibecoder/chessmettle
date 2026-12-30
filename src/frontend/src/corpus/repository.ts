import type {
  PositionEvidenceFilters,
  VariationNode,
} from "./position-evidence";
import type {
  CorpusProductionRelease,
  CorpusReleaseCatalog,
} from "./production-release";
import { CORPUS_CACHE_NAMESPACES } from "./runtime-cache";
import type {
  CorpusIndex,
  CorpusIndexPositionRequest,
  CorpusIndexPositionResponse,
  CorpusRepository,
  CorpusRepositoryResult,
  CorpusRepositorySnapshot,
  CorpusRuntimeCache,
  CorpusStorageAdapter,
} from "./runtime-storage";
import type { EvaluationRecord, PositionHash } from "./types";

function safeReason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function unavailable<T>(
  reason: string,
  releaseVersion?: string,
): CorpusRepositoryResult<T> {
  return { state: "UNAVAILABLE", reason, releaseVersion, fallbackSafe: true };
}

function degraded<T>(
  reason: string,
  releaseVersion?: string,
): CorpusRepositoryResult<T> {
  return { state: "DEGRADED", reason, releaseVersion, fallbackSafe: true };
}

function stableKey(value: unknown): string {
  return JSON.stringify(value, Object.keys((value ?? {}) as object).sort());
}

/**
 * Resilient product-facing repository. Corpus errors are contained here and are
 * returned as degraded states instead of escaping into board/engine/user-state
 * code paths.
 */
export class DefaultCorpusRepository implements CorpusRepository {
  private activeVersion: string | null = null;
  private readonly storage: CorpusStorageAdapter;
  private readonly index: CorpusIndex;
  private readonly cache: CorpusRuntimeCache;
  private readonly catalogPath: string;

  constructor(
    storage: CorpusStorageAdapter,
    index: CorpusIndex,
    cache: CorpusRuntimeCache,
    catalogPath = "catalog.json",
  ) {
    this.storage = storage;
    this.index = index;
    this.cache = cache;
    this.catalogPath = catalogPath;
  }

  async snapshot(
    forceRefresh = false,
  ): Promise<CorpusRepositoryResult<CorpusRepositorySnapshot>> {
    const cacheKey = "active";
    if (!forceRefresh && this.activeVersion) {
      const hit = await this.cache.get<CorpusRepositorySnapshot>(
        CORPUS_CACHE_NAMESPACES.manifest,
        this.activeVersion,
        cacheKey,
      );
      if (hit) {
        return {
          state: "AVAILABLE",
          value: hit,
          releaseVersion: hit.release.releaseVersion,
          cached: true,
        };
      }
    }

    try {
      const [storageHealth, indexHealth] = await Promise.all([
        this.storage.health(),
        this.index.health(),
      ]);
      if (storageHealth.state === "UNAVAILABLE") {
        return unavailable(
          `Corpus storage unavailable: ${storageHealth.detail ?? "unknown error"}`,
        );
      }
      if (indexHealth.state === "UNAVAILABLE") {
        return unavailable(
          `Corpus index unavailable: ${indexHealth.detail ?? "unknown error"}`,
        );
      }
      const catalog = JSON.parse(
        await this.storage.readText(this.catalogPath),
      ) as CorpusReleaseCatalog;
      if (!catalog.activeRelease)
        return degraded("Corpus catalog has no active release");
      const releasePath = `releases/${catalog.activeRelease}/release.json`;
      const release = JSON.parse(
        await this.storage.readText(releasePath),
      ) as CorpusProductionRelease;
      if (release.releaseVersion !== catalog.activeRelease) {
        return degraded(
          "Corpus release/catalog version mismatch",
          catalog.activeRelease,
        );
      }
      if (release.status !== "PUBLISHED" && release.status !== "VALIDATED") {
        return degraded(
          `Corpus release is ${release.status}`,
          release.releaseVersion,
        );
      }
      const previous = this.activeVersion;
      this.activeVersion = release.releaseVersion;
      if (previous && previous !== this.activeVersion)
        await this.cache.invalidateRelease(previous);
      const snapshot: CorpusRepositorySnapshot = {
        catalog,
        release,
        storageBackendId: this.storage.backendId,
        indexId: this.index.indexId,
      };
      await this.cache.set(
        CORPUS_CACHE_NAMESPACES.manifest,
        release.releaseVersion,
        cacheKey,
        snapshot,
        60,
      );
      return {
        state: "AVAILABLE",
        value: snapshot,
        releaseVersion: release.releaseVersion,
        cached: false,
      };
    } catch (error) {
      return unavailable(
        `Corpus manifest lookup failed: ${safeReason(error)}`,
        this.activeVersion ?? undefined,
      );
    }
  }

  async position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusRepositoryResult<CorpusIndexPositionResponse>> {
    const snapshot = await this.snapshot();
    if (snapshot.state !== "AVAILABLE")
      return snapshot as CorpusRepositoryResult<CorpusIndexPositionResponse>;
    const version = snapshot.releaseVersion;
    const key = `${request.positionHash}|${request.normalizedFEN ?? ""}|${stableKey(request.filters ?? {})}|${request.limit ?? 20}|${request.cursor ?? ""}`;
    const cached = await this.cache.get<CorpusIndexPositionResponse>(
      CORPUS_CACHE_NAMESPACES.hotPosition,
      version,
      key,
    );
    if (cached)
      return {
        state: "AVAILABLE",
        value: cached,
        releaseVersion: version,
        cached: true,
      };
    try {
      const value = await this.index.position(request);
      if (!value)
        return degraded(
          "No indexed corpus evidence for this position",
          version,
        );
      await this.cache.set(
        CORPUS_CACHE_NAMESPACES.hotPosition,
        version,
        key,
        value,
        120,
      );
      return {
        state: "AVAILABLE",
        value,
        releaseVersion: version,
        cached: false,
      };
    } catch (error) {
      return degraded(
        `Position evidence unavailable: ${safeReason(error)}`,
        version,
      );
    }
  }

  async openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth = 3,
  ): Promise<CorpusRepositoryResult<VariationNode>> {
    const snapshot = await this.snapshot();
    if (snapshot.state !== "AVAILABLE")
      return snapshot as CorpusRepositoryResult<VariationNode>;
    const version = snapshot.releaseVersion;
    const key = `${positionHash}|${stableKey(filters ?? {})}|${depth}`;
    const cached = await this.cache.get<VariationNode>(
      CORPUS_CACHE_NAMESPACES.opening,
      version,
      key,
    );
    if (cached)
      return {
        state: "AVAILABLE",
        value: cached,
        releaseVersion: version,
        cached: true,
      };
    try {
      const value = await this.index.openingTree(positionHash, filters, depth);
      if (!value)
        return degraded(
          "Opening evidence unavailable for this position",
          version,
        );
      await this.cache.set(
        CORPUS_CACHE_NAMESPACES.opening,
        version,
        key,
        value,
        300,
      );
      return {
        state: "AVAILABLE",
        value,
        releaseVersion: version,
        cached: false,
      };
    } catch (error) {
      return degraded(
        `Opening evidence unavailable: ${safeReason(error)}`,
        version,
      );
    }
  }

  async evaluations(
    positionHash: PositionHash,
    normalizedFEN?: string,
  ): Promise<CorpusRepositoryResult<EvaluationRecord[]>> {
    const snapshot = await this.snapshot();
    if (snapshot.state !== "AVAILABLE")
      return snapshot as CorpusRepositoryResult<EvaluationRecord[]>;
    const version = snapshot.releaseVersion;
    const key = `${positionHash}|${normalizedFEN ?? ""}`;
    const cached = await this.cache.get<EvaluationRecord[]>(
      CORPUS_CACHE_NAMESPACES.evaluation,
      version,
      key,
    );
    if (cached)
      return {
        state: "AVAILABLE",
        value: cached,
        releaseVersion: version,
        cached: true,
      };
    try {
      const value = await this.index.evaluations(positionHash, normalizedFEN);
      await this.cache.set(
        CORPUS_CACHE_NAMESPACES.evaluation,
        version,
        key,
        value,
        300,
      );
      return {
        state: "AVAILABLE",
        value,
        releaseVersion: version,
        cached: false,
      };
    } catch (error) {
      return degraded(
        `Evaluation corpus unavailable: ${safeReason(error)}`,
        version,
      );
    }
  }

  invalidateVersion(releaseVersion: string): Promise<void> {
    if (this.activeVersion === releaseVersion) this.activeVersion = null;
    return this.cache.invalidateRelease(releaseVersion);
  }
}
