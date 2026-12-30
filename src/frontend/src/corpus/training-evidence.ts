import type { PositionHash } from "@/corpus/types";

/**
 * A compact reference from personal training evidence into the shared corpus.
 * Player records remain local/private; the corpus stores no user identity.
 */
export interface CorpusTrainingEvidenceReference {
  positionHash: PositionHash;
  corpusVersion: string;
  observedMove?: string;
  populationGames?: number;
  populationMoveFrequency?: number;
  comparisonRatingBucket?: string;
  comparisonTimeControlBucket?: string;
  generatedAt: string;
}

export interface PersonalCorpusEvidenceLink {
  localEvidenceId: string;
  corpus: CorpusTrainingEvidenceReference;
  /** Explicitly false: Phase 48 corpus evidence never requires uploading user games. */
  uploadedPlayerData: false;
}
