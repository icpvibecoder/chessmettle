import type {
  EvaluationRecord,
  PositionHash,
  PuzzleRecord,
} from "@/corpus/types";

export type CorpusEvidenceState =
  | "AVAILABLE"
  | "UNAVAILABLE"
  | "HASH_COLLISION";

export interface PuzzleEvidenceQuery {
  positionHash?: PositionHash;
  ratingMin?: number;
  ratingMax?: number;
  themes?: string[];
  openingTags?: string[];
  materialPattern?: string;
  pawnStructure?: string;
  positionDnaFeatures?: string[];
  curriculumSkills?: string[];
  weaknessCategories?: string[];
  limit?: number;
}

export interface PuzzleEvidenceIndex {
  queryPuzzles(query: PuzzleEvidenceQuery): Promise<PuzzleRecord[]>;
}

export interface EvaluationEvidenceIndex {
  lookup(
    positionHash: PositionHash,
    normalizedFEN: string,
  ): Promise<{
    state: CorpusEvidenceState;
    evaluations: EvaluationRecord[];
  }>;
}

export interface RuntimeEvaluationCache {
  get(
    positionHash: PositionHash,
    normalizedFEN: string,
  ): Promise<EvaluationRecord | null>;
  set(record: EvaluationRecord): Promise<void>;
  invalidateForEngineVersion(
    engine: string,
    activeVersion: string,
  ): Promise<number>;
}

export interface LiveEvaluationProvider {
  evaluate(
    normalizedFEN: string,
    options: { deeper: boolean },
  ): Promise<EvaluationRecord>;
}

export interface EvaluationResolution {
  state: "CACHE" | "CORPUS" | "LIVE" | "UNAVAILABLE";
  selected?: EvaluationRecord;
  corpusCandidates: EvaluationRecord[];
  reason: string;
}

function scoreField(record: EvaluationRecord): number | undefined {
  return record.centipawnScore ?? record.centipawns;
}

function mateField(record: EvaluationRecord): number | undefined {
  return record.mateScore ?? record.mateIn;
}

/**
 * Corpus evidence is descriptive evidence, never stronger than a fresh live
 * Stockfish result. This helper only chooses among precomputed records.
 */
export function strongestCorpusEvaluation(
  records: EvaluationRecord[],
): EvaluationRecord | undefined {
  return [...records].sort((a, b) => {
    const depth = (b.depth ?? -1) - (a.depth ?? -1);
    if (depth) return depth;
    const nodes = (b.nodes ?? -1) - (a.nodes ?? -1);
    if (nodes) return nodes;
    const version = (b.engineVersion ?? "").localeCompare(
      a.engineVersion ?? "",
    );
    if (version) return version;
    return (a.sourceRecordId ?? "").localeCompare(b.sourceRecordId ?? "");
  })[0];
}

export async function resolveEvaluationEvidence(args: {
  positionHash: PositionHash;
  normalizedFEN: string;
  runtimeCache: RuntimeEvaluationCache;
  corpus: EvaluationEvidenceIndex;
  live: LiveEvaluationProvider;
  requestDeeperLiveSearch?: boolean;
  requireFreshLive?: boolean;
}): Promise<EvaluationResolution> {
  const cached = await args.runtimeCache.get(
    args.positionHash,
    args.normalizedFEN,
  );
  if (cached && !args.requireFreshLive && !args.requestDeeperLiveSearch) {
    return {
      state: "CACHE",
      selected: cached,
      corpusCandidates: [],
      reason: "fresh runtime cache",
    };
  }

  const corpus = await args.corpus.lookup(
    args.positionHash,
    args.normalizedFEN,
  );
  const candidates = corpus.state === "AVAILABLE" ? corpus.evaluations : [];
  const precomputed = strongestCorpusEvaluation(candidates);

  if (!args.requireFreshLive && !args.requestDeeperLiveSearch && precomputed) {
    return {
      state: "CORPUS",
      selected: precomputed,
      corpusCandidates: candidates,
      reason:
        "precomputed corpus evidence; live Stockfish remains authoritative when requested",
    };
  }

  try {
    const live = await args.live.evaluate(args.normalizedFEN, {
      deeper: Boolean(args.requestDeeperLiveSearch),
    });
    await args.runtimeCache.set(live);
    return {
      state: "LIVE",
      selected: live,
      corpusCandidates: candidates,
      reason: args.requestDeeperLiveSearch
        ? "deeper live Stockfish requested"
        : "fresh live Stockfish requested",
    };
  } catch {
    if (precomputed) {
      return {
        state: "CORPUS",
        selected: precomputed,
        corpusCandidates: candidates,
        reason:
          "live Stockfish unavailable; clearly labeled precomputed fallback",
      };
    }
    return {
      state: "UNAVAILABLE",
      corpusCandidates: [],
      reason: "no usable evaluation evidence",
    };
  }
}

export interface PersonalPuzzleContext {
  targetRating?: number;
  weaknessCategories: string[];
  curriculumSkills: string[];
  preferredThemes?: string[];
  seed: string;
}

function overlap(a: string[], b: string[]): number {
  const set = new Set(b);
  return a.reduce((sum, value) => sum + (set.has(value) ? 1 : 0), 0);
}

function stableTie(seed: string, id: string): number {
  let h = 2166136261;
  for (const ch of `${seed}:${id}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rankPersonalizedPuzzles(
  puzzles: PuzzleRecord[],
  context: PersonalPuzzleContext,
): PuzzleRecord[] {
  return [...puzzles].sort((a, b) => {
    const score = (p: PuzzleRecord) => {
      const weakness =
        overlap(p.weaknessCategories, context.weaknessCategories) * 60;
      const skills = overlap(p.curriculumSkills, context.curriculumSkills) * 45;
      const themes = overlap(p.themes, context.preferredThemes ?? []) * 20;
      const rating =
        context.targetRating == null || p.rating == null
          ? 0
          : Math.max(0, 30 - Math.abs(p.rating - context.targetRating) / 25);
      const popularity = (p.popularity ?? 0) / 20;
      return weakness + skills + themes + rating + popularity;
    };
    const delta = score(b) - score(a);
    if (delta) return delta;
    return (
      stableTie(context.seed, a.sourcePuzzleId) -
      stableTie(context.seed, b.sourcePuzzleId)
    );
  });
}

export function evaluationsDifferByEngineVersion(
  a: EvaluationRecord,
  b: EvaluationRecord,
): boolean {
  return (
    a.engine !== b.engine ||
    a.engineVersion !== b.engineVersion ||
    scoreField(a) !== scoreField(b) ||
    mateField(a) !== mateField(b)
  );
}

/** Collision-safe post-filter for any remote/index implementation. */
export function exactEvaluationMatches(
  expectedHash: PositionHash,
  expectedFen: string,
  records: EvaluationRecord[],
): { state: CorpusEvidenceState; evaluations: EvaluationRecord[] } {
  const sameHash = records.filter((r) => r.positionHash === expectedHash);
  const exact = sameHash.filter((r) => r.normalizedFEN === expectedFen);
  if (exact.length) return { state: "AVAILABLE", evaluations: exact };
  if (sameHash.length) return { state: "HASH_COLLISION", evaluations: [] };
  return { state: "UNAVAILABLE", evaluations: [] };
}

/** Small local-first cache implementation used by the evidence layer and tests. */
export class VersionedMemoryEvaluationCache implements RuntimeEvaluationCache {
  private readonly values = new Map<string, EvaluationRecord>();
  private key(hash: PositionHash, fen: string): string {
    return `${hash}:${fen}`;
  }
  async get(hash: PositionHash, fen: string): Promise<EvaluationRecord | null> {
    return this.values.get(this.key(hash, fen)) ?? null;
  }
  async set(record: EvaluationRecord): Promise<void> {
    this.values.set(
      this.key(record.positionHash, record.normalizedFEN),
      record,
    );
  }
  async invalidateForEngineVersion(
    engine: string,
    activeVersion: string,
  ): Promise<number> {
    let removed = 0;
    for (const [key, value] of this.values) {
      if (value.engine === engine && value.engineVersion !== activeVersion) {
        this.values.delete(key);
        removed++;
      }
    }
    return removed;
  }
}
