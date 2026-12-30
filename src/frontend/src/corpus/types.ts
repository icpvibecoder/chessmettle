/**
 * ChessMettle Phase 48A — corpus domain types.
 *
 * These structures describe corpus metadata and externally stored records.
 * They intentionally do not embed or import bulk game/evaluation data.
 */

export type CorpusId = string;
export type CorpusVersionId = string;
export type CorpusSourceId = string;
export type CorpusShardId = string;
export type CorpusChecksumValue = string;
export type PositionHash = string;

export type CorpusPublishingState =
  | "ARCHITECTURE_ONLY"
  | "STAGING"
  | "PUBLISHED"
  | "RETIRED";

export type CorpusLicenseApproval =
  | "APPROVED"
  | "ISOLATED_REVIEW_REQUIRED"
  | "BLOCKED_UNCLEAR_RIGHTS";

export type CorpusDatasetKind =
  | "STANDARD_GAMES"
  | "PUZZLES"
  | "EVALUATIONS"
  | "BROADCAST_GAMES"
  | "OTHER";

export type CorpusShardKind =
  | "GAME_RECORDS"
  | "POSITION_RECORDS"
  | "MOVE_STATISTICS"
  | "OPENING_RECORDS"
  | "EVALUATION_RECORDS"
  | "PUZZLE_RECORDS";

export type CorpusCompression = "NONE" | "ZSTD" | "GZIP" | "BROTLI";
export type CorpusEncoding = "JSONL" | "PARQUET" | "BINARY" | "CSV";
export type CorpusChecksumAlgorithm = "SHA256" | "BLAKE3";

export interface CorpusChecksum {
  algorithm: CorpusChecksumAlgorithm;
  value: CorpusChecksumValue;
}

export interface CorpusLicense {
  id: string;
  name: string;
  licenseUrl: string;
  approval: CorpusLicenseApproval;
  redistributionAllowed: boolean;
  commercialUseAllowed: boolean;
  attributionRequired: boolean;
  isolationRequired: boolean;
  notes: string;
}

/** Source-level policy. This is not proof that a dataset was downloaded. */
export interface CorpusSource {
  sourceId: CorpusSourceId;
  source: string;
  sourceUrl: string;
  datasetKind: CorpusDatasetKind;
  license: CorpusLicense;
  enabledForIngestion: boolean;
  notes: string;
}

/**
 * Required provenance attached to every retrieved dataset version.
 * No object of this type may be fabricated before actual retrieval.
 */
export interface CorpusDatasetProvenance {
  source: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  retrievedAt: string;
  datasetVersion: string;
  checksum: CorpusChecksum;
  transformVersion: string;
}

export interface CorpusVersion {
  corpusVersion: CorpusVersionId;
  state: CorpusPublishingState;
  createdAt: string;
  publishedAt?: string;
  description: string;
  manifestChecksum?: CorpusChecksum;
  parentVersion?: CorpusVersionId;
}

export interface CorpusShardRange {
  firstKey?: string;
  lastKey?: string;
  minDate?: string;
  maxDate?: string;
}

/**
 * Descriptor only. The bytes live outside the CaffeineAI source artifact.
 * `uri` must point to immutable external object storage or a content-addressed
 * location chosen by the deployment owner.
 */
export interface CorpusShard {
  shardId: CorpusShardId;
  corpusVersion: CorpusVersionId;
  sourceId: CorpusSourceId;
  kind: CorpusShardKind;
  uri: string;
  immutable: true;
  encoding: CorpusEncoding;
  compression: CorpusCompression;
  checksum: CorpusChecksum;
  byteSize: number;
  recordCount: number;
  range?: CorpusShardRange;
  provenance: CorpusDatasetProvenance;
}

export type GameResult = "1-0" | "0-1" | "1/2-1/2" | "*";

export interface GameRecord {
  sourceId: CorpusSourceId;
  sourceGameId: string;
  license: string;
  whiteRating?: number;
  blackRating?: number;
  result: GameResult;
  date?: string;
  timeControl?: string;
  ECO?: string;
  opening?: string;
  variation?: string;
  moves: string[];
  positionHashes: PositionHash[];
  termination?: string;
  corpusVersion: CorpusVersionId;
}

export interface MoveStatistic {
  move: string;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  score?: number;
}

export interface RatingBucket {
  minRating?: number;
  maxRating?: number;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  nextMoves: MoveStatistic[];
}

export interface TimeControlBucket {
  label: string;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  nextMoves: MoveStatistic[];
}

export interface YearBucket {
  year: number;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  nextMoves: MoveStatistic[];
}

export interface PositionRecord {
  positionHash: PositionHash;
  normalizedFEN: string;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  nextMoves: MoveStatistic[];
  ratingBuckets: RatingBucket[];
  timeControlBuckets: TimeControlBucket[];
  yearBuckets: YearBucket[];
  opening?: string;
  ECO?: string;
  corpusVersion: CorpusVersionId;
}

export interface OpeningRecord {
  ECO: string;
  opening: string;
  variation?: string;
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
  representativePositionHashes: PositionHash[];
  ratingBuckets: RatingBucket[];
  timeControlBuckets: TimeControlBucket[];
  corpusVersion: CorpusVersionId;
}

export interface EvaluationPrincipalVariation {
  centipawnScore?: number;
  mateScore?: number;
  moves: string[];
}

export interface EvaluationRecord {
  positionHash: PositionHash;
  normalizedFEN: string;
  /** Canonical Phase 48E score fields. Positive values are from side-to-move perspective. */
  centipawnScore?: number;
  mateScore?: number;
  depth?: number;
  nodes?: number;
  principalVariations?: EvaluationPrincipalVariation[];
  /** Backward-compatible Phase 48A aliases. */
  centipawns?: number;
  mateIn?: number;
  principalVariation?: string[];
  engine: string;
  engineVersion?: string;
  network?: string;
  sourceId: CorpusSourceId;
  sourceRecordId?: string;
  license?: string;
  datasetVersion?: string;
  retrievedAt?: string;
  evaluatedAt?: string;
  corpusVersion: CorpusVersionId;
}

export interface PuzzleRecord {
  sourceId: CorpusSourceId;
  sourcePuzzleId: string;
  positionHash: PositionHash;
  normalizedFEN: string;
  /** UCI moves beginning with the first move the player must find. */
  solution: string[];
  /** Backward-compatible alias retained from Phase 48A. */
  moves: string[];
  rating?: number;
  ratingDeviation?: number;
  popularity?: number;
  plays?: number;
  themes: string[];
  openingTags: string[];
  materialPattern?: string;
  pawnStructure?: string;
  positionDnaFeatures: string[];
  curriculumSkills: string[];
  weaknessCategories: string[];
  source?: string;
  license?: string;
  datasetVersion?: string;
  corpusVersion: CorpusVersionId;
}

export type IngestionRunState =
  | "PLANNED"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED"
  | "REJECTED_LICENSE";

export interface IngestionRun {
  runId: string;
  sourceId: CorpusSourceId;
  corpusVersion: CorpusVersionId;
  state: IngestionRunState;
  startedAt?: string;
  completedAt?: string;
  inputProvenance?: CorpusDatasetProvenance;
  transformVersion: string;
  recordsRead: number;
  recordsWritten: number;
  rejectedRecords: number;
  shardIds: CorpusShardId[];
  notes?: string;
}

export interface CorpusCapacityPlan {
  initialReferenceGames: number;
  growthTargets: number[];
  bulkDataBundledWithApplication: false;
}

export interface CorpusManifest {
  schema: number;
  phase: "48A";
  corpusId: CorpusId;
  displayName: string;
  architectureVersion: string;
  activeVersion?: CorpusVersionId;
  capacity: CorpusCapacityPlan;
  versions: CorpusVersion[];
  sources: CorpusSource[];
  shards: CorpusShard[];
  ingestionRuns: IngestionRun[];
}
