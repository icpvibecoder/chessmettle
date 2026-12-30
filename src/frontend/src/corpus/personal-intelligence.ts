import type {
  EvaluationEvidenceIndex,
  PuzzleEvidenceIndex,
} from "@/corpus/evidence";
import { strongestCorpusEvaluation } from "@/corpus/evidence";
import type {
  EnginePositionEvidence,
  EvidenceRatingBucket,
  HumanMoveEvidence,
  HumanPositionEvidence,
  PositionEvidenceFilters,
  PositionEvidenceProvider,
} from "@/corpus/position-evidence";
import type { PositionHash, PuzzleRecord } from "@/corpus/types";
import { type PositionDNA, buildPositionDNA } from "@/lib/chess/position-dna";
import type {
  ReviewDecisionEvidence,
  ReviewLedgerRecord,
} from "@/lib/player/review-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";

export type PersonalMoveClassification =
  | "UNCOMMON_MOVE"
  | "STATISTICALLY_UNDERPERFORMING_MOVE"
  | "ENGINE_INFERIOR_MOVE"
  | "PERSONALLY_UNSUCCESSFUL_MOVE"
  | "MISUNDERSTOOD_POSITION"
  | "DELIBERATE_VIABLE_ALTERNATIVE"
  | "INSUFFICIENT_EVIDENCE";

export type EvidenceConfidence =
  | "insufficient"
  | "emerging"
  | "moderate"
  | "high"
  | "established";

export type IntelligenceIntegrationTarget =
  | "PERSONAL_CHESS_GRAPH"
  | "CHESS_MRI"
  | "POSITION_DNA"
  | "DIGITAL_TWIN"
  | "CAPABILITY_MODEL"
  | "REPERTOIRE_INTELLIGENCE"
  | "META_COACH"
  | "PERSONAL_CURRICULUM"
  | "HUMAN_CALCULATION_PROFILER"
  | "ADVERSARIAL_SPARRING"
  | "RETENTION"
  | "CONVERSION_DEFENSE"
  | "ENDGAME_MASTERY"
  | "UNIVERSAL_EVIDENCE_GRAPH";

export interface Phase48GSamplePolicy {
  minimumCorpusPositionGames: number;
  minimumCorpusMoveGames: number;
  minimumSimilarRatingGames: number;
  minimumStrongPlayerGames: number;
  minimumUserPositionGames: number;
  uncommonFrequencyMax: number;
  underperformanceMinimumDelta: number;
  underperformanceZ: number;
  personallyUnsuccessfulScoreMax: number;
  engineInferiorLossCp: number;
  misunderstoodOccurrences: number;
  misunderstoodAttempts: number;
  misunderstoodSuccessRateMax: number;
}

export const DEFAULT_PHASE48G_SAMPLE_POLICY: Phase48GSamplePolicy = {
  minimumCorpusPositionGames: 100,
  minimumCorpusMoveGames: 30,
  minimumSimilarRatingGames: 50,
  minimumStrongPlayerGames: 50,
  minimumUserPositionGames: 3,
  uncommonFrequencyMax: 0.05,
  underperformanceMinimumDelta: 0.08,
  underperformanceZ: 1.96,
  personallyUnsuccessfulScoreMax: 0.35,
  engineInferiorLossCp: 80,
  misunderstoodOccurrences: 3,
  misunderstoodAttempts: 4,
  misunderstoodSuccessRateMax: 0.45,
};

export interface PrivateDecisionAggregate {
  positionHash: PositionHash;
  normalizedFEN: string;
  positionDna: PositionDNA;
  move: string;
  plays: number;
  positionPlays: number;
  userFrequency: number;
  wins: number;
  draws: number;
  losses: number;
  userScore: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  recurrences: string[];
  averageEngineLossCp: number | null;
  maxEngineLossCp: number | null;
  stockfishBestMove: string | null;
  localEvidenceIds: string[];
  retestAttempts: number;
  retestSuccesses: number;
  retestSuccessRate: number | null;
  openingSlug: string | null;
  openingName: string | null;
  phase: ReviewDecisionEvidence["phase"];
}

export interface ReferenceGameSummary {
  gameHash: string;
  sourceId?: string;
  sourceGameId?: string;
  date?: string;
  whiteRating?: number;
  blackRating?: number;
  result?: string;
  timeControl?: string;
  ECO?: string;
  opening?: string;
  variation?: string;
  ply?: number;
}

export interface ReferenceGamePage {
  results: ReferenceGameSummary[];
  nextCursor: string | null;
}

export interface PersonalIntelligenceCorpusProvider
  extends PositionEvidenceProvider {
  representativeGames?(
    positionHash: PositionHash,
    filters: PositionEvidenceFilters,
    limit: number,
    cursor?: string | null,
  ): Promise<ReferenceGamePage>;
}

export interface EngineRecommendationEvidence {
  move: string | null;
  source: "LOCAL_REVIEW_STOCKFISH" | "PHASE48E_EVALUATION" | "UNAVAILABLE";
  averageLossCp: number | null;
  engine?: string;
  engineVersion?: string;
  depth?: number;
  nodes?: number;
}

export interface ReferencePopulationEvidence {
  all: HumanPositionEvidence | null;
  similarRating: HumanPositionEvidence | null;
  strongPlayers: HumanPositionEvidence | null;
  userMoveAll: HumanMoveEvidence | null;
  userMoveSimilarRating: HumanMoveEvidence | null;
  userMoveStrongPlayers: HumanMoveEvidence | null;
}

export interface ClassificationFinding {
  classification: PersonalMoveClassification;
  confidence: EvidenceConfidence;
  sampleSize: number;
  evidence: string;
  actionable: boolean;
}

export interface PersonalPositionAssessment {
  positionHash: PositionHash;
  normalizedFEN: string;
  positionDna: PositionDNA;
  userMove: string;
  userFrequency: number;
  userPlays: number;
  userResult: {
    wins: number;
    draws: number;
    losses: number;
    score: number | null;
  };
  reference: ReferencePopulationEvidence;
  stockfish: EngineRecommendationEvidence;
  historicalRecurrence: {
    firstSeenAt: string;
    lastSeenAt: string;
    occurrences: number;
  };
  classifications: ClassificationFinding[];
  confidence: EvidenceConfidence;
  sampleSizes: {
    user: number;
    corpus: number;
    similarRating: number;
    strongPlayers: number;
  };
  opening: {
    slug: string | null;
    name: string | null;
    ECO?: string;
    corpusOpening?: string;
  };
  privacy: {
    privateUserEvidence: true;
    uploadedPlayerData: false;
    corpusEvidenceIsAggregate: true;
  };
}

export interface MatchingReferencePosition {
  positionHash: PositionHash;
  reason: string;
  games: number;
}

export interface CorpusCurriculumAssignment {
  id: string;
  positionHash: PositionHash;
  skill: string;
  title: string;
  reason: string;
  confidence: EvidenceConfidence;
  returnInDays: number[];
  successMetric: string;
}

export interface ImprovementMeasurement {
  positionHash: PositionHash;
  baselineUserScore: number | null;
  baselineEngineLossCp: number | null;
  baselineUserFrequency: number;
  baselineSample: number;
  measureAfterGames: number;
  measures: string[];
}

export interface CorpusTrainingLoopItem {
  positionHash: PositionHash;
  weakness: PersonalMoveClassification[];
  corpusEvidence: PersonalPositionAssessment;
  matchingReferencePositions: MatchingReferencePosition[];
  suitablePuzzles: PuzzleRecord[];
  representativeGames: ReferenceGameSummary[];
  curriculumAssignment: CorpusCurriculumAssignment;
  improvementMeasurement: ImprovementMeasurement;
}

export interface CorpusTrainingLoopPlan {
  generatedAt: string;
  items: CorpusTrainingLoopItem[];
  privacy: { localOnlyUserProfile: true; uploadedPlayerData: false };
}

export interface SystemIntegrationSignal {
  target: IntelligenceIntegrationTarget;
  positionHash: PositionHash;
  classification: PersonalMoveClassification;
  confidence: EvidenceConfidence;
  evidenceCount: number;
  action: string;
  reason: string;
  localOnlyUserEvidence: true;
}

export interface PersonalIntelligenceIntegration {
  targets: Record<IntelligenceIntegrationTarget, SystemIntegrationSignal[]>;
  trainingLoop: CorpusTrainingLoopPlan;
  assessments: PersonalPositionAssessment[];
  privacy: {
    userDataScope: "LOCAL_ONLY";
    corpusDataScope: "GLOBAL_AGGREGATE";
    uploadedPlayerData: false;
    crossUserProfileSharing: false;
  };
}

export interface BuildPersonalIntelligenceInput {
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  corpus: PersonalIntelligenceCorpusProvider;
  puzzles?: PuzzleEvidenceIndex;
  evaluations?: EvaluationEvidenceIndex;
  userRating?: number | null;
  deliberateAlternatives?: Array<{ positionHash: PositionHash; move: string }>;
  now?: string;
  policy?: Partial<Phase48GSamplePolicy>;
}

export function normalizeCorpusFen(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(" ");
}

export async function corpusPositionHash(fen: string): Promise<PositionHash> {
  const bytes = new TextEncoder().encode(normalizeCorpusFen(fen));
  if (!globalThis.crypto?.subtle)
    throw new Error("SHA-256 unavailable in this runtime");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function ratingBucketFor(
  rating: number | null | undefined,
): EvidenceRatingBucket | null {
  if (rating == null || !Number.isFinite(rating)) return null;
  if (rating < 1200) return "<1200";
  if (rating < 1600) return "1200-1599";
  if (rating < 1900) return "1600-1899";
  if (rating < 2200) return "1900-2199";
  if (rating < 2400) return "2200-2399";
  return "2400+";
}

function confidenceForSample(sample: number): EvidenceConfidence {
  if (sample >= 1000) return "established";
  if (sample >= 250) return "high";
  if (sample >= 75) return "moderate";
  if (sample >= 20) return "emerging";
  return "insufficient";
}

function minConfidence(
  a: EvidenceConfidence,
  b: EvidenceConfidence,
): EvidenceConfidence {
  const order: EvidenceConfidence[] = [
    "insufficient",
    "emerging",
    "moderate",
    "high",
    "established",
  ];
  return order[Math.min(order.indexOf(a), order.indexOf(b))] ?? "insufficient";
}

function resultScore(
  wins: number,
  draws: number,
  losses: number,
): number | null {
  const games = wins + draws + losses;
  return games ? (wins + draws * 0.5) / games : null;
}

function moveScore(move: HumanMoveEvidence): number | null {
  return resultScore(move.whiteWins, move.draws, move.blackWins);
}

function sideAdjustedScore(
  move: HumanMoveEvidence,
  fen: string,
): number | null {
  const score = moveScore(move);
  if (score == null) return null;
  return normalizeCorpusFen(fen).split(/\s+/)[1] === "b" ? 1 - score : score;
}

function sideAdjustedSummaryScore(
  human: HumanPositionEvidence,
  fen: string,
): number | null {
  const score = resultScore(
    human.summary.whiteWins,
    human.summary.draws,
    human.summary.blackWins,
  );
  if (score == null) return null;
  return normalizeCorpusFen(fen).split(/\s+/)[1] === "b" ? 1 - score : score;
}

function statisticalUnderperformance(
  move: HumanMoveEvidence,
  human: HumanPositionEvidence,
  fen: string,
  policy: Phase48GSamplePolicy,
): { significant: boolean; z: number; delta: number; restGames: number } {
  const moveGames = move.games;
  const restGames = human.summary.games - moveGames;
  if (
    moveGames < policy.minimumCorpusMoveGames ||
    restGames < policy.minimumCorpusMoveGames
  ) {
    return { significant: false, z: 0, delta: 0, restGames };
  }
  const movePerspective = sideAdjustedScore(move, fen);
  const positionPerspective = sideAdjustedSummaryScore(human, fen);
  if (movePerspective == null || positionPerspective == null)
    return { significant: false, z: 0, delta: 0, restGames };
  const totalPoints = positionPerspective * human.summary.games;
  const movePoints = movePerspective * moveGames;
  const restScore = Math.max(
    0,
    Math.min(1, (totalPoints - movePoints) / restGames),
  );
  const delta = restScore - movePerspective;
  const variance =
    (movePerspective * (1 - movePerspective)) / moveGames +
    (restScore * (1 - restScore)) / restGames;
  const se = Math.sqrt(Math.max(1e-9, variance));
  const z = delta / se;
  return {
    significant:
      delta >= policy.underperformanceMinimumDelta &&
      z >= policy.underperformanceZ,
    z,
    delta,
    restGames,
  };
}

function mode(values: Array<string | null>): string | null {
  const counts = new Map<string, number>();
  for (const value of values)
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return (
    [...counts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0]?.[0] ?? null
  );
}

function allDecisions(record: ReviewLedgerRecord): ReviewDecisionEvidence[] {
  return Array.isArray(record.decisions) ? record.decisions : [];
}

export async function buildPrivateDecisionAggregates(
  records: ReviewLedgerRecord[],
  mistakes: StoredMistake[],
): Promise<PrivateDecisionAggregate[]> {
  type Row = {
    fen: string;
    move: string;
    date: string;
    result: ReviewLedgerRecord["playerResult"];
    lossCp: number;
    bestMove: string | null;
    phase: ReviewDecisionEvidence["phase"];
    recordId: string;
    openingSlug: string | null;
    openingName: string | null;
  };
  const rows: Row[] = [];
  for (const record of records) {
    for (const decision of allDecisions(record)) {
      rows.push({
        fen: normalizeCorpusFen(decision.beforeFen),
        move: decision.playedMove,
        date: record.reviewedAt,
        result: record.playerResult,
        lossCp: decision.lossCp,
        bestMove: decision.bestMove,
        phase: decision.phase,
        recordId: record.id,
        openingSlug: record.openingSlug,
        openingName: record.openingName,
      });
    }
  }
  const hashes = new Map<string, PositionHash>();
  for (const fen of new Set(rows.map((row) => row.fen)))
    hashes.set(fen, await corpusPositionHash(fen));
  const byPosition = new Map<string, Row[]>();
  for (const row of rows) {
    const hash = hashes.get(row.fen)!;
    const key = `${hash}\u0000${row.fen}`;
    const list = byPosition.get(key) ?? [];
    list.push(row);
    byPosition.set(key, list);
  }

  const retests = new Map<string, { attempts: number; successes: number }>();
  for (const item of mistakes) {
    const fen = normalizeCorpusFen(item.fen);
    const hash = hashes.get(fen) ?? (await corpusPositionHash(fen));
    hashes.set(fen, hash);
    const key = `${hash}\u0000${fen}\u0000${item.playedMove}`;
    const current = retests.get(key) ?? { attempts: 0, successes: 0 };
    current.attempts += item.attempts;
    current.successes += item.successes;
    retests.set(key, current);
  }

  const out: PrivateDecisionAggregate[] = [];
  for (const [positionKey, positionRows] of byPosition) {
    const [positionHash, normalizedFEN] = positionKey.split("\u0000") as [
      PositionHash,
      string,
    ];
    const byMove = new Map<string, Row[]>();
    for (const row of positionRows) {
      const list = byMove.get(row.move) ?? [];
      list.push(row);
      byMove.set(row.move, list);
    }
    for (const [move, moveRows] of byMove) {
      const wins = moveRows.filter((row) => row.result === "win").length;
      const draws = moveRows.filter((row) => row.result === "draw").length;
      const losses = moveRows.filter((row) => row.result === "loss").length;
      const dated = moveRows
        .map((row) => row.date)
        .sort((a, b) => Date.parse(a) - Date.parse(b));
      const lossesCp = moveRows
        .map((row) => row.lossCp)
        .filter(Number.isFinite);
      const retest = retests.get(
        `${positionHash}\u0000${normalizedFEN}\u0000${move}`,
      ) ?? { attempts: 0, successes: 0 };
      const openingSlug = mode(moveRows.map((row) => row.openingSlug));
      const openingName = mode(moveRows.map((row) => row.openingName));
      out.push({
        positionHash,
        normalizedFEN,
        positionDna: buildPositionDNA(normalizedFEN),
        move,
        plays: moveRows.length,
        positionPlays: positionRows.length,
        userFrequency: positionRows.length
          ? moveRows.length / positionRows.length
          : 0,
        wins,
        draws,
        losses,
        userScore: resultScore(wins, draws, losses),
        firstSeenAt: dated[0] ?? "",
        lastSeenAt: dated.at(-1) ?? "",
        recurrences: dated,
        averageEngineLossCp: lossesCp.length
          ? lossesCp.reduce((sum, value) => sum + value, 0) / lossesCp.length
          : null,
        maxEngineLossCp: lossesCp.length ? Math.max(...lossesCp) : null,
        stockfishBestMove: mode(moveRows.map((row) => row.bestMove)),
        localEvidenceIds: [...new Set(moveRows.map((row) => row.recordId))],
        retestAttempts: retest.attempts,
        retestSuccesses: retest.successes,
        retestSuccessRate: retest.attempts
          ? retest.successes / retest.attempts
          : null,
        openingSlug,
        openingName,
        phase:
          (mode(
            moveRows.map((row) => row.phase),
          ) as ReviewDecisionEvidence["phase"]) ?? "middlegame",
      });
    }
  }
  return out.sort(
    (a, b) =>
      b.plays - a.plays ||
      b.averageEngineLossCp! - a.averageEngineLossCp! ||
      a.positionHash.localeCompare(b.positionHash),
  );
}

function userMove(
  human: HumanPositionEvidence | null,
  move: string,
): HumanMoveEvidence | null {
  return human?.candidateMoves.find((item) => item.move === move) ?? null;
}

async function engineRecommendation(
  decision: PrivateDecisionAggregate,
  evaluations?: EvaluationEvidenceIndex,
): Promise<EngineRecommendationEvidence> {
  if (decision.stockfishBestMove) {
    return {
      move: decision.stockfishBestMove,
      source: "LOCAL_REVIEW_STOCKFISH",
      averageLossCp: decision.averageEngineLossCp,
    };
  }
  if (evaluations) {
    const found = await evaluations.lookup(
      decision.positionHash,
      decision.normalizedFEN,
    );
    const selected =
      found.state === "AVAILABLE"
        ? strongestCorpusEvaluation(found.evaluations)
        : undefined;
    const pv =
      selected?.principalVariations?.[0]?.moves ??
      selected?.principalVariation ??
      [];
    if (selected) {
      return {
        move: pv[0] ?? null,
        source: "PHASE48E_EVALUATION",
        averageLossCp: decision.averageEngineLossCp,
        engine: selected.engine,
        engineVersion: selected.engineVersion,
        depth: selected.depth,
        nodes: selected.nodes,
      };
    }
  }
  return {
    move: null,
    source: "UNAVAILABLE",
    averageLossCp: decision.averageEngineLossCp,
  };
}

function finding(
  classification: PersonalMoveClassification,
  confidence: EvidenceConfidence,
  sampleSize: number,
  evidence: string,
  actionable: boolean,
): ClassificationFinding {
  return { classification, confidence, sampleSize, evidence, actionable };
}

function classifyAssessment(args: {
  decision: PrivateDecisionAggregate;
  reference: ReferencePopulationEvidence;
  engine: EngineRecommendationEvidence;
  deliberate: boolean;
  policy: Phase48GSamplePolicy;
}): ClassificationFinding[] {
  const { decision, reference, engine, deliberate, policy } = args;
  const human = reference.all;
  const move = reference.userMoveAll;
  const findings: ClassificationFinding[] = [];

  if (
    human &&
    move &&
    human.summary.games >= policy.minimumCorpusPositionGames &&
    move.frequency <= policy.uncommonFrequencyMax
  ) {
    findings.push(
      finding(
        "UNCOMMON_MOVE",
        confidenceForSample(move.games),
        move.games,
        `The move appears in ${(move.frequency * 100).toFixed(1)}% of ${human.summary.games} indexed reference games. Rarity is descriptive, not a quality judgment.`,
        false,
      ),
    );
  }

  if (human && move) {
    const under = statisticalUnderperformance(
      move,
      human,
      decision.normalizedFEN,
      policy,
    );
    if (under.significant) {
      findings.push(
        finding(
          "STATISTICALLY_UNDERPERFORMING_MOVE",
          minConfidence(
            confidenceForSample(move.games),
            confidenceForSample(under.restGames),
          ),
          move.games + under.restGames,
          `In the indexed reference population, this move's side-adjusted score trails the other observed continuations by ${(under.delta * 100).toFixed(1)} percentage points (z=${under.z.toFixed(2)}).`,
          true,
        ),
      );
    }
  }

  if (
    (decision.averageEngineLossCp ?? 0) >= policy.engineInferiorLossCp &&
    engine.move &&
    engine.move !== decision.move
  ) {
    findings.push(
      finding(
        "ENGINE_INFERIOR_MOVE",
        confidenceForSample(decision.plays),
        decision.plays,
        `Local Stockfish-backed review records average ${Math.round(decision.averageEngineLossCp ?? 0)} cp loss for this choice; ${engine.move} is the recorded engine recommendation.`,
        true,
      ),
    );
  }

  if (
    decision.plays >= policy.minimumUserPositionGames &&
    decision.userScore != null &&
    decision.userScore <= policy.personallyUnsuccessfulScoreMax
  ) {
    findings.push(
      finding(
        "PERSONALLY_UNSUCCESSFUL_MOVE",
        confidenceForSample(decision.plays),
        decision.plays,
        `Your local reviewed-game score after this choice is ${(decision.userScore * 100).toFixed(0)}% across ${decision.plays} occurrence${decision.plays === 1 ? "" : "s"}.`,
        true,
      ),
    );
  }

  if (
    decision.plays >= policy.misunderstoodOccurrences &&
    decision.retestAttempts >= policy.misunderstoodAttempts &&
    decision.retestSuccessRate != null &&
    decision.retestSuccessRate <= policy.misunderstoodSuccessRateMax
  ) {
    findings.push(
      finding(
        "MISUNDERSTOOD_POSITION",
        minConfidence(
          confidenceForSample(decision.plays),
          confidenceForSample(decision.retestAttempts),
        ),
        decision.plays + decision.retestAttempts,
        `The same local position/move recurred ${decision.plays} times and retest success is ${(decision.retestSuccessRate * 100).toFixed(0)}% across ${decision.retestAttempts} attempts.`,
        true,
      ),
    );
  }

  if (
    deliberate &&
    human &&
    move &&
    move.games >= policy.minimumCorpusMoveGames &&
    (decision.averageEngineLossCp == null ||
      decision.averageEngineLossCp <
        Math.max(40, policy.engineInferiorLossCp / 2))
  ) {
    findings.push(
      finding(
        "DELIBERATE_VIABLE_ALTERNATIVE",
        confidenceForSample(move.games),
        move.games,
        `You marked this choice as deliberate; it has ${move.games} reference games and no local engine-loss evidence crossing the Phase 48G inferiority threshold.`,
        false,
      ),
    );
  }

  if (!findings.length) {
    const sample = Math.max(decision.plays, human?.summary.games ?? 0);
    findings.push(
      finding(
        "INSUFFICIENT_EVIDENCE",
        "insufficient",
        sample,
        "The available private and/or corpus sample is too small for a Phase 48G conclusion.",
        false,
      ),
    );
  }
  return findings;
}

function weaknessTags(assessment: PersonalPositionAssessment): string[] {
  const tags = new Set<string>();
  for (const item of assessment.classifications) {
    if (item.classification === "ENGINE_INFERIOR_MOVE")
      tags.add("decision-quality");
    if (item.classification === "STATISTICALLY_UNDERPERFORMING_MOVE")
      tags.add("practical-choice");
    if (item.classification === "PERSONALLY_UNSUCCESSFUL_MOVE")
      tags.add("personal-results");
    if (item.classification === "MISUNDERSTOOD_POSITION")
      tags.add("position-understanding");
  }
  if (assessment.positionDna.phase === "opening") tags.add("opening");
  if (assessment.positionDna.phase === "endgame") tags.add("endgame");
  if (assessment.positionDna.forcingDensity >= 45) tags.add("calculation");
  tags.add(assessment.positionDna.structure);
  return [...tags];
}

function curriculumSkill(assessment: PersonalPositionAssessment): string {
  const classes = new Set(
    assessment.classifications.map((item) => item.classification),
  );
  if (assessment.positionDna.phase === "endgame") return "endgame-transfer";
  if (assessment.positionDna.phase === "opening")
    return "repertoire-understanding";
  if (
    classes.has("ENGINE_INFERIOR_MOVE") ||
    assessment.positionDna.forcingDensity >= 45
  )
    return "calculation-and-candidate-selection";
  if (classes.has("MISUNDERSTOOD_POSITION")) return "position-understanding";
  return "practical-decision-quality";
}

function returnSchedule(confidence: EvidenceConfidence): number[] {
  if (confidence === "established" || confidence === "high")
    return [1, 3, 7, 14, 30];
  if (confidence === "moderate") return [1, 4, 10, 21];
  return [2, 7, 21];
}

function topConfidence(findings: ClassificationFinding[]): EvidenceConfidence {
  const order: EvidenceConfidence[] = [
    "insufficient",
    "emerging",
    "moderate",
    "high",
    "established",
  ];
  return findings.reduce(
    (best, item) =>
      order.indexOf(item.confidence) > order.indexOf(best)
        ? item.confidence
        : best,
    "insufficient" as EvidenceConfidence,
  );
}

function matchingPositions(
  assessment: PersonalPositionAssessment,
): MatchingReferencePosition[] {
  const output: MatchingReferencePosition[] = [];
  if (assessment.reference.all?.summary.games) {
    output.push({
      positionHash: assessment.positionHash,
      reason: "Exact indexed position",
      games: assessment.reference.all.summary.games,
    });
    for (const move of assessment.reference.all.candidateMoves.slice(0, 4)) {
      output.push({
        positionHash: move.nextPositionHash,
        reason: `Reference continuation ${move.move} (${(move.frequency * 100).toFixed(1)}%)`,
        games: move.games,
      });
    }
  }
  return output;
}

async function trainingLoopItem(
  assessment: PersonalPositionAssessment,
  provider: PersonalIntelligenceCorpusProvider,
  puzzles?: PuzzleEvidenceIndex,
): Promise<CorpusTrainingLoopItem> {
  const tags = weaknessTags(assessment);
  const puzzleCandidates = puzzles
    ? await puzzles.queryPuzzles({
        positionHash: assessment.positionHash,
        weaknessCategories: tags,
        curriculumSkills: [curriculumSkill(assessment)],
        positionDnaFeatures: [
          assessment.positionDna.structure,
          assessment.positionDna.phase,
        ],
        limit: 16,
      })
    : [];
  const reps = provider.representativeGames
    ? await provider.representativeGames(assessment.positionHash, {}, 8, null)
    : { results: [], nextCursor: null };
  const confidence = topConfidence(assessment.classifications);
  const skill = curriculumSkill(assessment);
  return {
    positionHash: assessment.positionHash,
    weakness: assessment.classifications
      .filter((item) => item.actionable)
      .map((item) => item.classification),
    corpusEvidence: assessment,
    matchingReferencePositions: matchingPositions(assessment),
    suitablePuzzles: puzzleCandidates.slice(0, 8),
    representativeGames: reps.results.slice(0, 8),
    curriculumAssignment: {
      id: `phase48g:${assessment.positionHash}:${assessment.userMove}`,
      positionHash: assessment.positionHash,
      skill,
      title: `${assessment.positionDna.phase} evidence drill · ${assessment.userMove}`,
      reason: assessment.classifications
        .filter((item) => item.actionable)
        .map((item) => item.evidence)
        .join(" "),
      confidence,
      returnInDays: returnSchedule(confidence),
      successMetric:
        "Improve local decision quality on delayed, structurally related retests without sacrificing engine accuracy.",
    },
    improvementMeasurement: {
      positionHash: assessment.positionHash,
      baselineUserScore: assessment.userResult.score,
      baselineEngineLossCp: assessment.stockfish.averageLossCp,
      baselineUserFrequency: assessment.userFrequency,
      baselineSample: assessment.userPlays,
      measureAfterGames: Math.max(5, assessment.userPlays),
      measures: [
        "delayed retest success",
        "average centipawn loss in recurring positions",
        "decision-result score on future reviewed games",
        "transfer to matching Position DNA structures",
      ],
    },
  };
}

function signalTargets(
  assessment: PersonalPositionAssessment,
): IntelligenceIntegrationTarget[] {
  const classes = new Set(
    assessment.classifications
      .filter((item) => item.actionable)
      .map((item) => item.classification),
  );
  const targets = new Set<IntelligenceIntegrationTarget>([
    "PERSONAL_CHESS_GRAPH",
    "CHESS_MRI",
    "POSITION_DNA",
    "DIGITAL_TWIN",
    "CAPABILITY_MODEL",
    "META_COACH",
    "PERSONAL_CURRICULUM",
    "RETENTION",
    "UNIVERSAL_EVIDENCE_GRAPH",
  ]);
  if (
    assessment.positionDna.phase === "opening" ||
    assessment.opening.name ||
    assessment.opening.corpusOpening
  )
    targets.add("REPERTOIRE_INTELLIGENCE");
  if (
    classes.has("ENGINE_INFERIOR_MOVE") ||
    classes.has("MISUNDERSTOOD_POSITION")
  )
    targets.add("HUMAN_CALCULATION_PROFILER");
  if (classes.size) targets.add("ADVERSARIAL_SPARRING");
  if (assessment.positionDna.phase === "endgame")
    targets.add("ENDGAME_MASTERY");
  if (assessment.positionDna.phase !== "opening")
    targets.add("CONVERSION_DEFENSE");
  return [...targets];
}

function actionForTarget(
  target: IntelligenceIntegrationTarget,
  assessment: PersonalPositionAssessment,
): string {
  const skill = curriculumSkill(assessment);
  const actions: Record<IntelligenceIntegrationTarget, string> = {
    PERSONAL_CHESS_GRAPH:
      "Add a corpus-context edge to the existing private position/pattern node; do not replace local weights.",
    CHESS_MRI:
      "Use as supporting diagnostic evidence only when the classification passed Phase 48G sample gates.",
    POSITION_DNA: `Attach ${assessment.positionDna.structure} / ${assessment.positionDna.phase} context for transfer matching.`,
    DIGITAL_TWIN: `Update response uncertainty for ${skill} after delayed outcomes; never promote from corpus popularity alone.`,
    CAPABILITY_MODEL: `Add external-context evidence to ${skill}; keep the local capability score authoritative until repeated transfer is observed.`,
    REPERTOIRE_INTELLIGENCE:
      "Compare the user's choice with same-position human frequencies and strong-player behavior without treating popularity as correctness.",
    META_COACH:
      "Use the gated evidence to choose diagnostic/training tasks and require a post-training measurement before policy promotion.",
    PERSONAL_CURRICULUM: `Schedule ${skill} with the Phase 48G spaced-retest interval.`,
    HUMAN_CALCULATION_PROFILER:
      "Add candidate-selection/engine-loss evidence only when a Stockfish-backed local review exists.",
    ADVERSARIAL_SPARRING:
      "Start from this position or a matched continuation and stress the detected decision weakness.",
    RETENTION:
      "Create or tighten a local retest interval and update only from the user's subsequent attempts.",
    CONVERSION_DEFENSE:
      "Route relevant middlegame/endgame decision evidence into existing conversion/defense diagnostics.",
    ENDGAME_MASTERY:
      "Use the indexed endgame position as transfer evidence and retest against related endgame structures.",
    UNIVERSAL_EVIDENCE_GRAPH:
      "Add a provenance-labeled corpus-evidence node linked to the existing local position node.",
  };
  return actions[target];
}

function integrationSignals(
  assessment: PersonalPositionAssessment,
): SystemIntegrationSignal[] {
  const actionable = assessment.classifications.filter(
    (item) => item.actionable,
  );
  if (!actionable.length) return [];
  const primary = actionable.sort((a, b) => b.sampleSize - a.sampleSize)[0]!;
  return signalTargets(assessment).map((target) => ({
    target,
    positionHash: assessment.positionHash,
    classification: primary.classification,
    confidence: primary.confidence,
    evidenceCount: primary.sampleSize,
    action: actionForTarget(target, assessment),
    reason: primary.evidence,
    localOnlyUserEvidence: true,
  }));
}

function emptyTargets(): Record<
  IntelligenceIntegrationTarget,
  SystemIntegrationSignal[]
> {
  return {
    PERSONAL_CHESS_GRAPH: [],
    CHESS_MRI: [],
    POSITION_DNA: [],
    DIGITAL_TWIN: [],
    CAPABILITY_MODEL: [],
    REPERTOIRE_INTELLIGENCE: [],
    META_COACH: [],
    PERSONAL_CURRICULUM: [],
    HUMAN_CALCULATION_PROFILER: [],
    ADVERSARIAL_SPARRING: [],
    RETENTION: [],
    CONVERSION_DEFENSE: [],
    ENDGAME_MASTERY: [],
    UNIVERSAL_EVIDENCE_GRAPH: [],
  };
}

export async function buildPersonalIntelligenceIntegration(
  input: BuildPersonalIntelligenceInput,
): Promise<PersonalIntelligenceIntegration> {
  const policy = { ...DEFAULT_PHASE48G_SAMPLE_POLICY, ...input.policy };
  const decisions = await buildPrivateDecisionAggregates(
    input.records,
    input.mistakes,
  );
  const similarBucket = ratingBucketFor(input.userRating);
  const deliberate = new Set(
    (input.deliberateAlternatives ?? []).map(
      (item) => `${item.positionHash}:${item.move}`,
    ),
  );
  const assessments: PersonalPositionAssessment[] = [];

  for (const decision of decisions) {
    const all = await input.corpus.lookupPosition(decision.positionHash, {});
    const similarRating = similarBucket
      ? await input.corpus.lookupPosition(decision.positionHash, {
          ratingBuckets: [similarBucket],
        })
      : null;
    const strongPlayers = await input.corpus.lookupPosition(
      decision.positionHash,
      { ratingBuckets: ["2400+"] },
    );
    const reference: ReferencePopulationEvidence = {
      all,
      similarRating:
        (similarRating?.summary.games ?? 0) >= policy.minimumSimilarRatingGames
          ? similarRating
          : null,
      strongPlayers:
        (strongPlayers?.summary.games ?? 0) >= policy.minimumStrongPlayerGames
          ? strongPlayers
          : null,
      userMoveAll: userMove(all, decision.move),
      userMoveSimilarRating: userMove(similarRating, decision.move),
      userMoveStrongPlayers: userMove(strongPlayers, decision.move),
    };
    const stockfish = await engineRecommendation(decision, input.evaluations);
    const classifications = classifyAssessment({
      decision,
      reference,
      engine: stockfish,
      deliberate: deliberate.has(`${decision.positionHash}:${decision.move}`),
      policy,
    });
    const openingAssociation = all?.openingAssociations[0];
    const userConfidence = confidenceForSample(decision.plays);
    const corpusConfidence = confidenceForSample(all?.summary.games ?? 0);
    assessments.push({
      positionHash: decision.positionHash,
      normalizedFEN: decision.normalizedFEN,
      positionDna: decision.positionDna,
      userMove: decision.move,
      userFrequency: decision.userFrequency,
      userPlays: decision.plays,
      userResult: {
        wins: decision.wins,
        draws: decision.draws,
        losses: decision.losses,
        score: decision.userScore,
      },
      reference,
      stockfish,
      historicalRecurrence: {
        firstSeenAt: decision.firstSeenAt,
        lastSeenAt: decision.lastSeenAt,
        occurrences: decision.plays,
      },
      classifications,
      confidence: minConfidence(userConfidence, corpusConfidence),
      sampleSizes: {
        user: decision.plays,
        corpus: all?.summary.games ?? 0,
        similarRating: reference.similarRating?.summary.games ?? 0,
        strongPlayers: reference.strongPlayers?.summary.games ?? 0,
      },
      opening: {
        slug: decision.openingSlug,
        name: decision.openingName,
        ECO: openingAssociation?.ECO,
        corpusOpening: openingAssociation?.opening,
      },
      privacy: {
        privateUserEvidence: true,
        uploadedPlayerData: false,
        corpusEvidenceIsAggregate: true,
      },
    });
  }

  const actionable = assessments.filter((assessment) =>
    assessment.classifications.some((item) => item.actionable),
  );
  const trainingItems: CorpusTrainingLoopItem[] = [];
  for (const assessment of actionable.slice(0, 24))
    trainingItems.push(
      await trainingLoopItem(assessment, input.corpus, input.puzzles),
    );
  const trainingLoop: CorpusTrainingLoopPlan = {
    generatedAt: input.now ?? new Date().toISOString(),
    items: trainingItems,
    privacy: { localOnlyUserProfile: true, uploadedPlayerData: false },
  };
  const targets = emptyTargets();
  for (const assessment of assessments) {
    for (const signal of integrationSignals(assessment))
      targets[signal.target].push(signal);
  }
  return {
    targets,
    trainingLoop,
    assessments,
    privacy: {
      userDataScope: "LOCAL_ONLY",
      corpusDataScope: "GLOBAL_AGGREGATE",
      uploadedPlayerData: false,
      crossUserProfileSharing: false,
    },
  };
}

const STORAGE_KEY = "chessanvil.phase48g.personal-intelligence.v1";

export function writePersonalIntelligenceSnapshot(
  value: PersonalIntelligenceIntegration,
): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function readPersonalIntelligenceSnapshot(): PersonalIntelligenceIntegration | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "null",
    ) as PersonalIntelligenceIntegration | null;
    return raw?.privacy?.userDataScope === "LOCAL_ONLY" &&
      raw.privacy.uploadedPlayerData === false
      ? raw
      : null;
  } catch {
    return null;
  }
}
