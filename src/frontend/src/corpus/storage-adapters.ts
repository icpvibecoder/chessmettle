import type {
  CorpusBackendKind,
  CorpusRuntimeState,
  CorpusStorageAdapter,
  CorpusStorageObjectMeta,
} from "./runtime-storage";

function normalizeBase(base: string): string {
  return base.replace(/\/+$/, "");
}

function normalizePath(path: string): string {
  const clean = path.replace(/^\/+/, "");
  if (clean.includes(".."))
    throw new Error("Corpus object path must not contain '..'");
  return clean;
}

function joinUrl(base: string, path: string): string {
  return `${normalizeBase(base)}/${normalizePath(path)}`;
}

/**
 * Initial scalable object/file-storage reader. It works with any immutable
 * HTTPS storage gateway, including Caffeine file URLs, without coupling product
 * code to the vendor that stores the bytes.
 */
export class HttpObjectCorpusStorageAdapter implements CorpusStorageAdapter {
  readonly kind: CorpusBackendKind = "HTTP_OBJECT";

  readonly backendId: string;
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(
    backendId: string,
    baseUrl: string,
    fetcher: typeof fetch = fetch,
  ) {
    this.backendId = backendId;
    this.baseUrl = baseUrl;
    this.fetcher = fetcher;
  }

  async health(): Promise<{ state: CorpusRuntimeState; detail?: string }> {
    try {
      const response = await this.fetcher(
        joinUrl(this.baseUrl, "catalog.json"),
        {
          method: "HEAD",
          cache: "no-store",
        },
      );
      if (response.ok) return { state: "AVAILABLE" };
      return {
        state: "DEGRADED",
        detail: `catalog HEAD returned ${response.status}`,
      };
    } catch (error) {
      return { state: "UNAVAILABLE", detail: String(error) };
    }
  }

  async readText(path: string): Promise<string> {
    const response = await this.fetcher(joinUrl(this.baseUrl, path), {
      cache: "no-store",
    });
    if (!response.ok)
      throw new Error(`Corpus object ${path} returned ${response.status}`);
    return response.text();
  }

  async readBytes(
    path: string,
    range?: { offset: number; length: number },
  ): Promise<Uint8Array> {
    const headers = new Headers();
    if (range) {
      const start = Math.max(0, Math.floor(range.offset));
      const length = Math.max(1, Math.floor(range.length));
      headers.set("Range", `bytes=${start}-${start + length - 1}`);
    }
    const response = await this.fetcher(joinUrl(this.baseUrl, path), {
      headers,
      cache: "force-cache",
    });
    if (!response.ok && response.status !== 206) {
      throw new Error(`Corpus object ${path} returned ${response.status}`);
    }
    return new Uint8Array(await response.arrayBuffer());
  }

  async stat(path: string): Promise<CorpusStorageObjectMeta | null> {
    const response = await this.fetcher(joinUrl(this.baseUrl, path), {
      method: "HEAD",
      cache: "no-store",
    });
    if (response.status === 404) return null;
    if (!response.ok)
      throw new Error(`Corpus object ${path} returned ${response.status}`);
    const byteSize = Number(response.headers.get("content-length") ?? 0);
    return {
      path: normalizePath(path),
      byteSize: Number.isFinite(byteSize) ? byteSize : 0,
      sha256: response.headers.get("x-checksum-sha256") ?? undefined,
      etag: response.headers.get("etag") ?? undefined,
      contentType: response.headers.get("content-type") ?? undefined,
      immutable: /immutable/i.test(response.headers.get("cache-control") ?? ""),
    };
  }
}

/**
 * Minimal read client for dedicated ICP corpus canisters. The adapter is kept
 * actor-library agnostic so the same product logic works with generated Candid,
 * a boundary-node HTTP gateway, or a future sharded canister router.
 */
export interface IcpCorpusReadClient {
  health(): Promise<{ ok: boolean; detail?: string }>;
  stat(path: string): Promise<CorpusStorageObjectMeta | null>;
  read(path: string, offset: bigint, length: bigint): Promise<Uint8Array>;
  readText(path: string): Promise<string>;
}

export class IcpNativeCorpusStorageAdapter implements CorpusStorageAdapter {
  readonly kind: CorpusBackendKind = "ICP_SHARDED";

  readonly backendId: string;
  private readonly client: IcpCorpusReadClient;

  constructor(backendId: string, client: IcpCorpusReadClient) {
    this.backendId = backendId;
    this.client = client;
  }

  async health(): Promise<{ state: CorpusRuntimeState; detail?: string }> {
    try {
      const result = await this.client.health();
      return result.ok
        ? { state: "AVAILABLE" }
        : { state: "DEGRADED", detail: result.detail };
    } catch (error) {
      return { state: "UNAVAILABLE", detail: String(error) };
    }
  }

  readText(path: string): Promise<string> {
    return this.client.readText(normalizePath(path));
  }

  async readBytes(
    path: string,
    range?: { offset: number; length: number },
  ): Promise<Uint8Array> {
    const meta = range ? null : await this.client.stat(normalizePath(path));
    const offset = BigInt(Math.max(0, Math.floor(range?.offset ?? 0)));
    const length = BigInt(
      Math.max(
        1,
        Math.floor(range?.length ?? Math.max(1, meta?.byteSize ?? 1)),
      ),
    );
    return this.client.read(normalizePath(path), offset, length);
  }

  stat(path: string): Promise<CorpusStorageObjectMeta | null> {
    return this.client.stat(normalizePath(path));
  }
}

/**
 * Migration/failover adapter. Reads prefer the new backend and fall back to the
 * old backend without changing callers. Writes/ingestion remain offline.
 */
export class MigratingCorpusStorageAdapter implements CorpusStorageAdapter {
  readonly kind: CorpusBackendKind = "MIGRATING";

  readonly backendId: string;
  private readonly primary: CorpusStorageAdapter;
  private readonly fallback: CorpusStorageAdapter;

  constructor(
    backendId: string,
    primary: CorpusStorageAdapter,
    fallback: CorpusStorageAdapter,
  ) {
    this.backendId = backendId;
    this.primary = primary;
    this.fallback = fallback;
  }

  async health(): Promise<{ state: CorpusRuntimeState; detail?: string }> {
    const [a, b] = await Promise.all([
      this.primary.health(),
      this.fallback.health(),
    ]);
    if (a.state === "AVAILABLE") return a;
    if (b.state === "AVAILABLE") {
      return {
        state: "DEGRADED",
        detail: `primary unavailable; serving from ${this.fallback.backendId}`,
      };
    }
    return {
      state: "UNAVAILABLE",
      detail: `primary=${a.detail ?? a.state}; fallback=${b.detail ?? b.state}`,
    };
  }

  async readText(path: string): Promise<string> {
    try {
      return await this.primary.readText(path);
    } catch {
      return this.fallback.readText(path);
    }
  }

  async readBytes(
    path: string,
    range?: { offset: number; length: number },
  ): Promise<Uint8Array> {
    try {
      return await this.primary.readBytes(path, range);
    } catch {
      return this.fallback.readBytes(path, range);
    }
  }

  async stat(path: string): Promise<CorpusStorageObjectMeta | null> {
    try {
      const meta = await this.primary.stat(path);
      if (meta) return meta;
    } catch {
      // Fail over below.
    }
    return this.fallback.stat(path);
  }
}
