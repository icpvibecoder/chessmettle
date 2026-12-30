import type { EvaluationRecord, PositionHash } from "@/corpus/types";

export type EvidenceRatingBucket =
  | "<1200"
  | "1200-1599"
  | "1600-1899"
  | "1900-2199"
  | "2200-2399"
  | "2400+";

export type EvidenceTimeControl =
  | "classical"
  | "rapid"
  | "blitz"
  | "bullet"
  | "other";
export type EvidenceResult = "1-0" | "0-1" | "1/2-1/2";

export interface PositionEvidenceFilters {
  ratingBuckets?: EvidenceRatingBucket[];
  timeControls?: EvidenceTimeControl[];
  results?: EvidenceResult[];
  yearMin?: number;
  yearMax?: number;
}

export interface WinDrawLossEvidence {
  games: number;
  whiteWins: number;
  draws: number;
  blackWins: number;
}

export interface HumanMoveEvidence extends WinDrawLossEvidence {
  move: string;
  nextPositionHash: PositionHash;
  /** Empirical share among indexed human games matching the same filters. */
  frequency: number;
}

export interface OpeningAssociationEvidence extends WinDrawLossEvidence {
  ECO: string;
  opening: string;
  variation?: string;
  minPly: number;
  maxPly: number;
}

export interface HistoricalUsageEvidence {
  year: number;
  games: number;
}

export interface HumanPositionEvidence {
  evidenceType: "HUMAN_CORPUS";
  statement: "Humans commonly play this; empirical corpus evidence only.";
  positionHash: PositionHash;
  filters: PositionEvidenceFilters;
  summary: WinDrawLossEvidence;
  candidateMoves: HumanMoveEvidence[];
  historicalTrend: HistoricalUsageEvidence[];
  recentTrend: {
    windowYears: number;
    startYear: number | null;
    endYear: number | null;
    games: number;
    share: number;
  };
  openingAssociations: OpeningAssociationEvidence[];
}

export interface EnginePositionEvidence {
  evidenceType: "ENGINE_EVALUATION";
  statement: "Stockfish evaluation evidence; separate from human corpus frequency.";
  record: EvaluationRecord;
}

export interface EvidenceComparison {
  human?: HumanPositionEvidence;
  engine?: EnginePositionEvidence;
  /** True only when both layers name the same first move. It is not a quality score. */
  sameFirstMove?: boolean;
}

export interface VariationEdge extends HumanMoveEvidence {
  transposition: boolean;
  child?: VariationNode;
}

export interface VariationNode {
  positionHash: PositionHash;
  games: number;
  openingAssociations: OpeningAssociationEvidence[];
  moves: VariationEdge[];
}

export interface UserMoveFrequency {
  move: string;
  userPlays: number;
  userFrequency: number;
  corpusGames: number;
  corpusFrequency: number;
  frequencyDelta: number;
}

export interface UserVsCorpusEvidence {
  positionHash: PositionHash;
  userSampleGames: number;
  corpusSampleGames: number;
  moves: UserMoveFrequency[];
}

export interface PositionEvidenceProvider {
  lookupPosition(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
  ): Promise<HumanPositionEvidence | null>;
  openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth?: number,
  ): Promise<VariationNode | null>;
}

/**
 * Compare a player's observed choices with empirical human-corpus frequencies.
 * This function never interprets the delta as better/worse and never mixes it
 * with Stockfish scores.
 */
export function compareUserMovesToCorpus(
  positionHash: PositionHash,
  userMoves: Record<string, number>,
  human: HumanPositionEvidence,
): UserVsCorpusEvidence {
  const totalUser = Object.values(userMoves).reduce(
    (sum, n) => sum + Math.max(0, Number(n) || 0),
    0,
  );
  const corpusByMove = new Map(
    human.candidateMoves.map((entry) => [entry.move, entry]),
  );
  const moves = [
    ...new Set([...Object.keys(userMoves), ...corpusByMove.keys()]),
  ]
    .map((move) => {
      const userPlays = Math.max(0, Number(userMoves[move]) || 0);
      const corpus = corpusByMove.get(move);
      const userFrequency = totalUser > 0 ? userPlays / totalUser : 0;
      const corpusFrequency = corpus?.frequency ?? 0;
      return {
        move,
        userPlays,
        userFrequency,
        corpusGames: corpus?.games ?? 0,
        corpusFrequency,
        frequencyDelta: userFrequency - corpusFrequency,
      };
    })
    .sort(
      (a, b) =>
        b.userPlays - a.userPlays ||
        b.corpusGames - a.corpusGames ||
        a.move.localeCompare(b.move),
    );
  return {
    positionHash,
    userSampleGames: totalUser,
    corpusSampleGames: human.summary.games,
    moves,
  };
}

/** Human popularity and engine quality remain parallel evidence layers. */
export function combineHumanAndEngineEvidence(
  human: HumanPositionEvidence | undefined,
  engine: EnginePositionEvidence | undefined,
): EvidenceComparison {
  const humanMove = human?.candidateMoves[0]?.move;
  const pv =
    engine?.record.principalVariations?.[0]?.moves ??
    engine?.record.principalVariation ??
    [];
  const engineMove = pv[0];
  return {
    human,
    engine,
    sameFirstMove:
      humanMove && engineMove ? humanMove === engineMove : undefined,
  };
}
