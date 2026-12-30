import assert from "node:assert/strict";
import { DefaultCorpusRepository } from "../../../src/frontend/src/corpus/repository.ts";
import { VersionAwareMemoryCorpusCache } from "../../../src/frontend/src/corpus/runtime-cache.ts";
import { MigratingCorpusStorageAdapter, IcpNativeCorpusStorageAdapter } from "../../../src/frontend/src/corpus/storage-adapters.ts";
import { corpusDegradedMessage } from "../../../src/frontend/src/corpus/degraded-state.ts";
import type { CorpusIndex, CorpusStorageAdapter } from "../../../src/frontend/src/corpus/runtime-storage.ts";

const release = {
  schemaVersion: 1,
  phase: "48D",
  corpusId: "chessanvil-intelligence-corpus",
  releaseVersion: "v1",
  parentVersion: null,
  status: "PUBLISHED",
  createdAt: "2026-10-03T00:00:00Z",
  totalAccessibleGames: 10_000_000,
  minimumProductionGames: 10_000_000,
  activeSegments: [{ segmentId: "s1", immutable: true, relativePath: "segments/s1", manifestSha256: "abc", gameCount: 10_000_000, uniquePositionCount: 1, primaryLaneCounts: {}, coverageCounts: {}, sourceIds: ["lichess-standard-games"] }],
  changes: { addedSegments: ["s1"], retiredSegments: [], replacedSegments: [] },
  composition: { primaryLaneCounts: {}, coverageCounts: {}, ratingBuckets: {}, timeControlBuckets: {}, yearBands: {}, ecoFamilies: {} },
  provenance: [{ sourceId: "lichess-standard-games", sourceUrl: "https://database.lichess.org/", license: "cc0-1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/", datasetVersions: ["fixture"] }],
};
const catalog = { schemaVersion: 1, corpusId: "chessanvil-intelligence-corpus", activeRelease: "v1", releases: [{ version: "v1", manifestPath: "releases/v1/release.json", manifestSha256: "fixture", status: "PUBLISHED" }] };

class MemoryStorage implements CorpusStorageAdapter {
  readonly backendId = "memory-object";
  readonly kind = "HTTP_OBJECT" as const;
  down = false;
  reads = 0;
  async health() { return this.down ? { state: "UNAVAILABLE" as const, detail: "fixture outage" } : { state: "AVAILABLE" as const }; }
  async readText(path: string) { this.reads++; if (this.down) throw new Error("fixture outage"); if (path === "catalog.json") return JSON.stringify(catalog); if (path === "releases/v1/release.json") return JSON.stringify(release); throw new Error(`missing ${path}`); }
  async readBytes() { return new Uint8Array([1]); }
  async stat(path: string) { return { path, byteSize: 1, immutable: true }; }
}

class MemoryIndex implements CorpusIndex {
  readonly indexId = "memory-index";
  down = false;
  positionReads = 0;
  async health() { return this.down ? { state: "UNAVAILABLE" as const, detail: "index outage" } : { state: "AVAILABLE" as const }; }
  async position(request: any) { this.positionReads++; if (this.down) throw new Error("index outage"); return { human: { evidenceType: "HUMAN_CORPUS", statement: "Humans commonly play this; empirical corpus evidence only.", positionHash: request.positionHash, filters: request.filters ?? {}, summary: { games: 100, whiteWins: 40, draws: 20, blackWins: 40 }, candidateMoves: [], historicalTrend: [], recentTrend: { windowYears: 5, startYear: 2022, endYear: 2026, games: 50, share: 0.5 }, openingAssociations: [] } }; }
  async openingTree(positionHash: string) { if (this.down) throw new Error("index outage"); return { positionHash, games: 100, openingAssociations: [], moves: [] }; }
  async evaluations() { if (this.down) throw new Error("index outage"); return []; }
}

const storage = new MemoryStorage();
const index = new MemoryIndex();
const cache = new VersionAwareMemoryCorpusCache(16, () => 1_000);
const repository = new DefaultCorpusRepository(storage, index, cache);
const first = await repository.position({ positionHash: "abc" });
assert.equal(first.state, "AVAILABLE");
assert.equal(first.cached, false);
const second = await repository.position({ positionHash: "abc" });
assert.equal(second.state, "AVAILABLE");
assert.equal(second.cached, true);
assert.equal(index.positionReads, 1, "hot-position cache should prevent a second index query");

await cache.set("evaluation", "v1", "x", { value: 1 });
assert.ok(await cache.get("evaluation", "v1", "x"));
await repository.invalidateVersion("v1");
assert.equal(await cache.get("evaluation", "v1", "x"), null, "release invalidation must clear versioned cache entries");

storage.down = true;
const unavailable = await repository.snapshot(true);
assert.equal(unavailable.state, "UNAVAILABLE");
assert.equal(unavailable.fallbackSafe, true);
const message = corpusDegradedMessage(unavailable);
assert.ok(message?.message.includes("Core ChessAnvil analysis"));
assert.ok(message?.preserves.some((x) => x.includes("Stockfish")));
storage.down = false;

const fallback: CorpusStorageAdapter = {
  backendId: "old-store", kind: "HTTP_OBJECT",
  async health() { return { state: "AVAILABLE" }; },
  async readText() { return "fallback"; },
  async readBytes() { return new Uint8Array([9]); },
  async stat(path) { return { path, byteSize: 1, immutable: true }; },
};
const primary: CorpusStorageAdapter = {
  backendId: "new-store", kind: "HTTP_OBJECT",
  async health() { return { state: "UNAVAILABLE", detail: "migration fixture" }; },
  async readText() { throw new Error("primary down"); },
  async readBytes() { throw new Error("primary down"); },
  async stat() { throw new Error("primary down"); },
};
const migrating = new MigratingCorpusStorageAdapter("migration", primary, fallback);
assert.equal((await migrating.health()).state, "DEGRADED");
assert.equal(await migrating.readText("catalog.json"), "fallback");
assert.deepEqual([...await migrating.readBytes("segments/x")], [9]);

const icp = new IcpNativeCorpusStorageAdapter("icp-shards", {
  async health() { return { ok: true }; },
  async stat(path) { return { path, byteSize: 4, immutable: true }; },
  async read() { return new Uint8Array([1,2,3,4]); },
  async readText() { return "icp"; },
});
assert.equal((await icp.health()).state, "AVAILABLE");
assert.deepEqual([...await icp.readBytes("shard")], [1,2,3,4]);

console.log(JSON.stringify({
  status: "PASS",
  phase: "48H",
  checks: {
    repositoryCache: true,
    versionInvalidation: true,
    corpusOutageContained: true,
    degradedMessage: true,
    migrationFailover: true,
    icpShardedAdapter: true,
  },
}, null, 2));
