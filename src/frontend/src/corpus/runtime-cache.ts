import type { CorpusRuntimeCache } from "./runtime-storage";

interface Stored<T> {
  releaseVersion: string;
  value: T;
  expiresAt: number | null;
  touchedAt: number;
}

/** Small deterministic LRU cache for hot aggregate/index responses, never user state. */
export class VersionAwareMemoryCorpusCache implements CorpusRuntimeCache {
  private readonly entries = new Map<string, Stored<unknown>>();
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(maxEntries = 512, now = () => Date.now()) {
    this.maxEntries = maxEntries;
    this.now = now;
  }

  private fullKey(
    namespace: string,
    releaseVersion: string,
    key: string,
  ): string {
    return `${namespace}|${releaseVersion}|${key}`;
  }

  async get<T>(
    namespace: string,
    releaseVersion: string,
    key: string,
  ): Promise<T | null> {
    const full = this.fullKey(namespace, releaseVersion, key);
    const hit = this.entries.get(full) as Stored<T> | undefined;
    if (!hit) return null;
    if (hit.expiresAt !== null && hit.expiresAt <= this.now()) {
      this.entries.delete(full);
      return null;
    }
    hit.touchedAt = this.now();
    this.entries.delete(full);
    this.entries.set(full, hit);
    return hit.value;
  }

  async set<T>(
    namespace: string,
    releaseVersion: string,
    key: string,
    value: T,
    ttlSeconds?: number,
  ): Promise<void> {
    const full = this.fullKey(namespace, releaseVersion, key);
    const now = this.now();
    this.entries.set(full, {
      releaseVersion,
      value,
      expiresAt:
        ttlSeconds == null ? null : now + Math.max(0, ttlSeconds) * 1000,
      touchedAt: now,
    });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string | undefined;
      if (!oldest) break;
      this.entries.delete(oldest);
    }
  }

  async invalidateRelease(releaseVersion: string): Promise<void> {
    for (const [key, value] of this.entries) {
      if (value.releaseVersion === releaseVersion) this.entries.delete(key);
    }
  }

  async clearNamespace(namespace: string): Promise<void> {
    const prefix = `${namespace}|`;
    for (const key of this.entries.keys())
      if (key.startsWith(prefix)) this.entries.delete(key);
  }

  size(): number {
    return this.entries.size;
  }
}

export const CORPUS_CACHE_NAMESPACES = {
  manifest: "manifest",
  immutableShard: "immutable-shard",
  hotPosition: "hot-position",
  opening: "opening",
  evaluation: "evaluation",
} as const;
