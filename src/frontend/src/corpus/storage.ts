import type {
  CorpusManifest,
  CorpusShard,
  EvaluationRecord,
  OpeningRecord,
  PositionHash,
  PositionRecord,
  PuzzleRecord,
  RatingBucket,
  TimeControlBucket,
} from "@/corpus/types";

/**
 * Immutable object/blob store contract for bulk corpus shards.
 * Implementations live outside the CaffeineAI application artifact.
 */
export interface CorpusShardStore {
  getManifest(corpusId: string): Promise<CorpusManifest>;
  getShardDescriptor(shardId: string): Promise<CorpusShard | null>;
  readImmutableShard(shard: CorpusShard): Promise<ReadableStream<Uint8Array>>;
}

/** Lightweight lookup/index layer. Indexes may be cached or remotely hosted. */
export interface CorpusIndexStore {
  lookupPosition(positionHash: PositionHash): Promise<PositionRecord | null>;
  lookupOpening(ECO: string, variation?: string): Promise<OpeningRecord[]>;
  lookupPuzzles(
    positionHash: PositionHash,
    limit: number,
  ): Promise<PuzzleRecord[]>;
  lookupEvaluations(
    positionHash: PositionHash,
    limit: number,
  ): Promise<EvaluationRecord[]>;
}

export interface CorpusCache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface PositionComparison {
  position: PositionRecord;
  ratingBuckets: RatingBucket[];
  timeControlBuckets: TimeControlBucket[];
}

export interface CorpusQueryService {
  positionLookup(positionHash: PositionHash): Promise<PositionRecord | null>;
  openingStatistics(ECO: string, variation?: string): Promise<OpeningRecord[]>;
  humanMoveFrequency(
    positionHash: PositionHash,
  ): Promise<PositionRecord | null>;
  compareByRating(positionHash: PositionHash): Promise<RatingBucket[]>;
  compareByTimeControl(
    positionHash: PositionHash,
  ): Promise<TimeControlBucket[]>;
  puzzlesForPosition(
    positionHash: PositionHash,
    limit?: number,
  ): Promise<PuzzleRecord[]>;
  cachedEvaluations(
    positionHash: PositionHash,
    limit?: number,
  ): Promise<EvaluationRecord[]>;
}

/**
 * Phase 48A only specifies the boundary. It intentionally does not include a
 * network endpoint, cloud vendor, credentials, corpus bytes or billable API.
 */
export interface CorpusExternalStorageConfig {
  manifestBaseUri: string;
  shardBaseUri: string;
  indexBaseUri?: string;
  requireImmutableObjects: true;
  verifyChecksums: true;
}
