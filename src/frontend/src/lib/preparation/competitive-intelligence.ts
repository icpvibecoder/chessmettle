import type { CapabilityModel } from "@/lib/player/capability-model-v2";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { TournamentPrepReport } from "@/lib/preparation/tournament-prep";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { PersonalChessResearchLab } from "@/lib/training/causal-learning";
import type { MetaCoachModel } from "@/lib/training/meta-coach";
import type { MetaCoachOmegaModel } from "@/lib/training/meta-coach-omega";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type {
  ErrorGenome,
  PlayerOSModel,
  PositionGenome,
} from "@/lib/training/player-os";

export type OpponentTraitConfidence =
  | "insufficient"
  | "emerging"
  | "moderate"
  | "high";

export interface TournamentPerformanceTwin {
  trainingStrength: number;
  competitiveStrength: number;
  performanceGap: number;
  pressureStability: number;
  openingSurpriseResilience: number;
  lateGameResilience: number;
  strongestCompetitiveContext: string;
  weakestCompetitiveContext: string;
  evidence: number;
  summary: string;
}

export interface OpponentDNATrait {
  id: string;
  label: string;
  score: number | null;
  evidence: number;
  confidence: OpponentTraitConfidence;
  explanation: string;
}

export interface OpponentDNA {
  opponent: string;
  games: number;
  predictability: number;
  repertoireBreadth: number;
  likelyWhiteOpenings: string[];
  likelyBlackOpenings: string[];
  traits: OpponentDNATrait[];
  unknowns: string[];
  summary: string;
}

export interface MatchupPlan {
  opponent: string;
  targetComplexity: "low" | "balanced" | "high";
  openingPriority: string;
  exchangePolicy: string;
  clockPolicy: string;
  tacticalPolicy: string;
  endgamePolicy: string;
  avoid: string[];
  exploit: string[];
  rationale: string;
}

export interface DecisionProcessReconstruction {
  id: string;
  positionGenomeId: string;
  likelyCandidateFailure: string;
  likelyEvaluationShortcut: string;
  omittedQuestion: string;
  correctionProtocol: string;
  confidence: number;
}

export interface HumanEngineDivergence {
  id: string;
  label: string;
  divergenceScore: number;
  averageLossCp: number;
  occurrences: number;
  context: string;
  trainingQuestion: string;
}

export interface PracticalDifficultyProfile {
  positionGenomeId: string;
  engineIndependentDifficulty: number;
  personalDifficulty: number;
  gap: number;
  reason: string;
}

export interface SparringArchetype {
  id: string;
  label: string;
  pressureTarget: string;
  behavior: string;
  reason: string;
  priority: number;
}

export interface CurriculumAdversary {
  champion: string;
  challenge: string;
  competingExplanation: string;
  decisiveTest: string;
  promotionRule: string;
  risk: number;
}

export interface CompetitiveTransferVerification {
  trainingSignal: number;
  gameSignal: number;
  transferGap: number;
  verdict: "insufficient" | "transferring" | "exercise-only" | "regressing";
  evidence: number;
  explanation: string;
}

export interface CompetitiveIntelligenceModel {
  generatedAt: string;
  performanceTwin: TournamentPerformanceTwin;
  decisionReconstructions: DecisionProcessReconstruction[];
  divergenceMap: HumanEngineDivergence[];
  practicalDifficulty: PracticalDifficultyProfile[];
  sparringArchetypes: SparringArchetype[];
  curriculumAdversary: CurriculumAdversary | null;
  transferVerification: CompetitiveTransferVerification;
  summary: string;
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

function traitConfidence(evidence: number): OpponentTraitConfidence {
  if (evidence >= 16) return "high";
  if (evidence >= 7) return "moderate";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function resultScore(records: ReviewLedgerRecord[]): number {
  const scored = records.filter((record) => record.playerResult !== "unknown");
  if (!scored.length) return 50;
  const points = scored.reduce(
    (sum, record) =>
      sum +
      (record.playerResult === "win"
        ? 1
        : record.playerResult === "draw"
          ? 0.5
          : 0),
    0,
  );
  return clamp((points / scored.length) * 100);
}

function buildPerformanceTwin(input: {
  playerOS: PlayerOSModel;
  capability: CapabilityModel;
  records: ReviewLedgerRecord[];
}): TournamentPerformanceTwin {
  const trainingStrength = clamp(
    mean(input.capability.groups.map((group) => group.score)),
  );
  const reviewStrength = input.records.length
    ? mean(input.records.map((record) => record.reviewScore))
    : trainingStrength;
  const resultStrength = resultScore(input.records);
  const competitiveStrength = clamp(
    reviewStrength * 0.7 + resultStrength * 0.3,
  );
  const performanceGap = clamp(
    trainingStrength - competitiveStrength,
    -100,
    100,
  );
  const deviationRecords = input.records.filter(
    (record) => record.repertoireStatus === "player-deviation",
  );
  const deviationScore = deviationRecords.length
    ? mean(deviationRecords.map((record) => record.reviewScore))
    : competitiveStrength;
  const openingSurpriseResilience = clamp(deviationScore);
  const endgameRecords = input.records.filter(
    (record) => record.phaseScores.endgame !== null,
  );
  const lateGameResilience = clamp(
    mean(endgameRecords.map((record) => record.phaseScores.endgame ?? 50)),
  );
  const contexts = [
    ["critical calculation", 100 - input.playerOS.calculationCollapseRisk],
    ["opening surprise", openingSurpriseResilience],
    ["conversion", input.playerOS.conversionResilience],
    ["defense", input.playerOS.defensiveResilience],
    ["late game", lateGameResilience],
  ] as const;
  const ordered = [...contexts].sort((a, b) => b[1] - a[1]);
  return {
    trainingStrength,
    competitiveStrength,
    performanceGap,
    pressureStability: clamp(
      (100 -
        input.playerOS.calculationCollapseRisk +
        input.playerOS.clockManagement) /
        2,
    ),
    openingSurpriseResilience,
    lateGameResilience,
    strongestCompetitiveContext: ordered[0]?.[0] ?? "insufficient evidence",
    weakestCompetitiveContext: ordered.at(-1)?.[0] ?? "insufficient evidence",
    evidence: input.records.length,
    summary: `Training strength ${trainingStrength}/100 versus competitive execution ${competitiveStrength}/100; current gap ${performanceGap >= 0 ? "+" : ""}${performanceGap}.`,
  };
}

function reconstructDecisions(
  errors: ErrorGenome[],
  calculation: CalculationFingerprint,
): DecisionProcessReconstruction[] {
  return errors.slice(0, 6).map((error) => ({
    id: `decision:${error.id}`,
    positionGenomeId: error.positionGenomeId,
    likelyCandidateFailure:
      error.cause === "candidate omission"
        ? "A serious candidate was probably never promoted into the calculation tree."
        : error.cause === "calculation-tree breakdown"
          ? "The tree likely stopped before the opponent's strongest reply was resolved."
          : `The decision chain likely broke at ${error.cause}.`,
    likelyEvaluationShortcut:
      calculation.evaluationAccuracy === null
        ? "Qualified leaf-evaluation evidence is unavailable; inspect the decision trace before assigning an evaluation shortcut."
        : calculation.evaluationAccuracy < 60
          ? "The position may have been evaluated before the forcing sequence was closed."
          : "The evaluation step appears stronger than candidate generation, so inspect selection rather than final evaluation first.",
    omittedQuestion:
      calculation.opponentResourceDetection !== null &&
      calculation.candidateGeneration !== null
        ? calculation.opponentResourceDetection <
          calculation.candidateGeneration
          ? "What is the opponent's strongest forcing reply?"
          : "Which candidate changes the position rather than merely maintaining it?"
        : "Which legal candidate and opponent resource was actually considered before the decision?",
    correctionProtocol: error.preventionRule,
    confidence: clamp(error.evidence * 9 + error.recurrenceProbability * 0.35),
  }));
}

function divergenceMap(mistakes: StoredMistake[]): HumanEngineDivergence[] {
  const groups = new Map<
    string,
    {
      label: string;
      losses: number[];
      occurrences: number;
      contexts: Set<string>;
    }
  >();
  for (const item of mistakes) {
    const current = groups.get(item.pattern) ?? {
      label: item.patternLabel,
      losses: [],
      occurrences: 0,
      contexts: new Set<string>(),
    };
    current.losses.push(item.lossCp);
    current.occurrences += item.occurrences;
    if (item.openingName) current.contexts.add(item.openingName);
    groups.set(item.pattern, current);
  }
  return [...groups.entries()]
    .map(([id, group]) => {
      const averageLossCp = Math.round(mean(group.losses, 0));
      return {
        id: `divergence:${id}`,
        label: group.label,
        divergenceScore: clamp(averageLossCp / 3 + group.occurrences * 7),
        averageLossCp,
        occurrences: group.occurrences,
        context: [...group.contexts].slice(0, 3).join(" · ") || "cross-opening",
        trainingQuestion: `What human heuristic repeatedly points away from the engine-preferred decision in ${group.label.toLowerCase()} positions?`,
      };
    })
    .sort((a, b) => b.divergenceScore - a.divergenceScore);
}

function practicalDifficulty(
  positionGenomes: PositionGenome[],
): PracticalDifficultyProfile[] {
  return positionGenomes
    .slice(0, 12)
    .map((position) => {
      const engineIndependentDifficulty = clamp(
        position.tacticalDensity * 0.32 +
          position.candidateEntropy * 0.28 +
          position.transformationProbability * 0.22 +
          position.evaluationFragility * 0.18,
      );
      const gap = clamp(
        position.personalDifficulty - engineIndependentDifficulty,
        -100,
        100,
      );
      return {
        positionGenomeId: position.id,
        engineIndependentDifficulty,
        personalDifficulty: position.personalDifficulty,
        gap,
        reason:
          gap >= 15
            ? "This position family is materially harder for this player than its structural complexity alone predicts."
            : gap <= -15
              ? "The player handles this position family better than structural difficulty predicts."
              : "Personal and structural difficulty are broadly aligned.",
      };
    })
    .sort((a, b) => b.personalDifficulty - a.personalDifficulty);
}

function sparringArchetypes(playerOS: PlayerOSModel): SparringArchetype[] {
  const weak = playerOS.dimensions.slice(0, 4);
  const map = new Map<string, SparringArchetype>();
  for (const item of weak) {
    const archetype = item.id.includes("defensive")
      ? {
          id: "attacking-specialist",
          label: "Attacking specialist",
          pressureTarget: "defensive resilience",
          behavior:
            "Maintain threats, refuse premature simplification, and force repeated defensive decisions.",
        }
      : item.id.includes("calculation") || item.id.includes("decision")
        ? {
            id: "tactical-provocateur",
            label: "Tactical provocateur",
            pressureTarget: "candidate generation",
            behavior:
              "Create forcing branches and counter-threats that punish shallow search.",
          }
        : item.id.includes("clock")
          ? {
              id: "tempo-pressure",
              label: "Tempo-pressure grinder",
              pressureTarget: "clock management",
              behavior:
                "Keep positions playable and decision-rich so poor time allocation compounds.",
            }
          : item.id.includes("conversion")
            ? {
                id: "resilient-defender",
                label: "Resilient defender",
                pressureTarget: "conversion",
                behavior:
                  "Defend inferior positions stubbornly and maximize practical resources.",
              }
            : {
                id: "positional-constrictor",
                label: "Positional constrictor",
                pressureTarget: item.label.toLowerCase(),
                behavior:
                  "Reduce obvious tactics and force repeated strategic commitments.",
              };
    map.set(archetype.id, {
      ...archetype,
      reason: `${item.label} is ${item.score}/100 in PlayerOS.`,
      priority: clamp(100 - item.score + item.evidence),
    });
  }
  return [...map.values()].sort((a, b) => b.priority - a.priority);
}

function curriculumAdversary(
  meta: MetaCoachModel,
  omega: MetaCoachOmegaModel,
): CurriculumAdversary | null {
  const champion = omega.champion;
  const alternative = omega.challenger ?? null;
  const falsifier = omega.falsification[0];
  if (!champion && !meta.selectedScenario) return null;
  return {
    champion:
      champion?.title ?? meta.selectedScenario?.title ?? "Current curriculum",
    challenge: alternative
      ? `${alternative.title} is retained as a competing policy instead of assuming the champion is correct.`
      : "No strong challenger exists; prioritize a diagnostic that can generate one.",
    competingExplanation:
      falsifier?.alternative ??
      "Observed improvement may reflect repeated exposure rather than transferable skill change.",
    decisiveTest:
      falsifier?.decisiveEvidence ??
      "Use a delayed novel-position transfer test before increasing training volume.",
    promotionRule:
      "Promote a challenger only if delayed/cross-context transfer improves while expected regret and fatigue remain no worse.",
    risk: clamp((champion?.regret ?? 35) + omega.explorationRate * 0.35),
  };
}

function transferVerification(input: {
  research: PersonalChessResearchLab;
  records: ReviewLedgerRecord[];
}): CompetitiveTransferVerification {
  const working = input.research.causalLinks.filter(
    (link) => link.verdict === "working",
  );
  const qualifiedTraining = working
    .map((link) => link.observedTransfer ?? link.expectedChange)
    .filter((value): value is number => value !== null);
  const trainingSignal = clamp(mean(qualifiedTraining, 50));
  if (input.records.length < 4) {
    return {
      trainingSignal,
      gameSignal: 50,
      transferGap: 0,
      verdict: "insufficient",
      evidence: input.records.length,
      explanation:
        "At least four reviewed games are needed to compare exercise improvement with game execution.",
    };
  }
  const ordered = [...input.records].sort(
    (a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt),
  );
  const split = Math.max(2, Math.floor(ordered.length / 2));
  const early = mean(
    ordered.slice(0, split).map((record) => record.reviewScore),
  );
  const late = mean(
    ordered.slice(split).map((record) => record.reviewScore),
    early,
  );
  const gameSignal = clamp(50 + late - early);
  const transferGap = clamp(trainingSignal - gameSignal, -100, 100);
  const verdict: CompetitiveTransferVerification["verdict"] =
    gameSignal >= 58 && Math.abs(transferGap) <= 25
      ? "transferring"
      : trainingSignal >= 65 && gameSignal < 55
        ? "exercise-only"
        : gameSignal < 42
          ? "regressing"
          : "insufficient";
  return {
    trainingSignal,
    gameSignal,
    transferGap,
    verdict,
    evidence: input.records.length,
    explanation:
      verdict === "transferring"
        ? "Training gains are appearing in reviewed games rather than remaining exercise-only."
        : verdict === "exercise-only"
          ? "Exercise performance is improving faster than competitive execution; increase transfer stress rather than volume."
          : verdict === "regressing"
            ? "Recent reviewed-game execution is falling; freeze escalation and diagnose context/pressure effects."
            : "Evidence is mixed; collect more reviewed games before attributing competitive change to training.",
  };
}

export function buildCompetitiveIntelligence(input: {
  playerOS: PlayerOSModel;
  capability: CapabilityModel;
  calculation: CalculationFingerprint;
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  positionGenomes: PositionGenome[];
  errorGenomes: ErrorGenome[];
  meta: MetaCoachModel;
  omega: MetaCoachOmegaModel;
  research: PersonalChessResearchLab;
  now?: number;
}): CompetitiveIntelligenceModel {
  const performanceTwin = buildPerformanceTwin(input);
  const decisionReconstructions = reconstructDecisions(
    input.errorGenomes,
    input.calculation,
  );
  const divergence = divergenceMap(input.mistakes);
  const difficulty = practicalDifficulty(input.positionGenomes);
  const sparring = sparringArchetypes(input.playerOS);
  const adversary = curriculumAdversary(input.meta, input.omega);
  const transfer = transferVerification({
    research: input.research,
    records: input.records,
  });
  return {
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    performanceTwin,
    decisionReconstructions,
    divergenceMap: divergence,
    practicalDifficulty: difficulty,
    sparringArchetypes: sparring,
    curriculumAdversary: adversary,
    transferVerification: transfer,
    summary: `${performanceTwin.summary} Competitive transfer is ${transfer.verdict}; sparring should currently emphasize ${sparring[0]?.label ?? "balanced opposition"}.`,
  };
}

export function buildOpponentDNA(report: TournamentPrepReport): OpponentDNA {
  const top = report.tendencies[0];
  const recognizedGames = Math.max(1, report.recognized);
  const topShare = top ? top.games / recognizedGames : 0;
  const repertoireBreadth = clamp(
    report.tendencies.length * 14 + Math.max(0, 30 - topShare * 30),
  );
  const predictability = clamp(
    topShare * 70 + Math.max(0, 35 - report.tendencies.length * 4),
  );
  const scored = report.tendencies.filter((item) => item.scorePercent !== null);
  const scoreSignal = scored.length
    ? mean(scored.map((item) => item.scorePercent ?? 50))
    : 50;
  const traits: OpponentDNATrait[] = [
    {
      id: "opening-predictability",
      label: "Opening predictability",
      score: predictability,
      evidence: report.recognized,
      confidence: traitConfidence(report.recognized),
      explanation: top
        ? `${top.name} accounts for ${Math.round(topShare * 100)}% of recognized local PGN samples.`
        : "No recognized opening sample is available yet.",
    },
    {
      id: "repertoire-breadth",
      label: "Repertoire breadth",
      score: repertoireBreadth,
      evidence: report.recognized,
      confidence: traitConfidence(report.recognized),
      explanation: `${report.tendencies.length} recurring opening/color families were recognized locally.`,
    },
    {
      id: "sample-score",
      label: "Observed sample score",
      score: scored.length ? clamp(scoreSignal) : null,
      evidence: scored.reduce((sum, item) => sum + item.games, 0),
      confidence: traitConfidence(
        scored.reduce((sum, item) => sum + item.games, 0),
      ),
      explanation: scored.length
        ? "Result signal is descriptive of the pasted sample, not an estimate of true playing strength."
        : "No scored PGN result evidence is available.",
    },
    {
      id: "color-balance",
      label: "Color balance",
      score: report.games
        ? clamp(
            (Math.min(report.whiteGames, report.blackGames) /
              Math.max(report.whiteGames, report.blackGames, 1)) *
              100,
          )
        : null,
      evidence: report.games,
      confidence: traitConfidence(report.games),
      explanation: `${report.whiteGames} games as White and ${report.blackGames} as Black in the supplied set.`,
    },
  ];
  return {
    opponent: report.opponent,
    games: report.games,
    predictability,
    repertoireBreadth,
    likelyWhiteOpenings: report.likelyWhite
      .map((item) => item.name)
      .slice(0, 5),
    likelyBlackOpenings: report.likelyBlack
      .map((item) => item.name)
      .slice(0, 5),
    traits,
    unknowns: [
      "Tactical susceptibility requires reviewed tactical/engine evidence, not opening frequency alone.",
      "Time-pressure behavior requires PGNs with reliable clock telemetry.",
      "Simplification preference requires move/position-transition evidence beyond opening recognition.",
    ],
    summary: report.games
      ? `${report.opponent}: ${report.games} local PGNs, opening predictability ${predictability}/100, repertoire breadth ${repertoireBreadth}/100.`
      : "Opponent DNA is evidence-gated until matching local PGNs are supplied.",
  };
}

export function buildMatchupPlan(input: {
  opponent: OpponentDNA;
  prep: TournamentPrepReport;
  playerOS: PlayerOSModel;
  competitive: CompetitiveIntelligenceModel;
}): MatchupPlan {
  const topGap =
    input.prep.repertoireGaps.find((gap) => !gap.covered) ??
    input.prep.repertoireGaps[0];
  const targetComplexity: MatchupPlan["targetComplexity"] =
    input.playerOS.calculationCollapseRisk >= 65
      ? "low"
      : input.competitive.performanceTwin.pressureStability >= 70 &&
          input.playerOS.riskTolerance >= 55
        ? "high"
        : "balanced";
  const openingPriority = topGap
    ? `${topGap.covered ? "Rehearse" : "Prepare"} ${topGap.openingName} as ${topGap.colorNeeded}.`
    : "Use the most stable saved repertoire branch; no reliable opponent opening concentration is available.";
  const exploit = [
    input.opponent.predictability >= 65
      ? "Use move-order preparation against the opponent's concentrated opening families."
      : "Keep preparation broad; the supplied repertoire sample is not concentrated enough for a narrow trap.",
    input.competitive.performanceTwin.strongestCompetitiveContext !==
    "insufficient evidence"
      ? `Steer toward ${input.competitive.performanceTwin.strongestCompetitiveContext}.`
      : "Prefer familiar structures until more competitive evidence accumulates.",
  ];
  const avoid = [
    input.competitive.performanceTwin.weakestCompetitiveContext !==
    "insufficient evidence"
      ? `Avoid voluntarily maximizing ${input.competitive.performanceTwin.weakestCompetitiveContext} pressure.`
      : "Avoid unnecessary novelty without supporting evidence.",
    input.playerOS.calculationCollapseRisk >= 65
      ? "Avoid unforced tactical chaos when the clock is already compressed."
      : "Do not simplify automatically; preserve positions that fit the player's strongest context.",
  ];
  return {
    opponent: input.opponent.opponent,
    targetComplexity,
    openingPriority,
    exchangePolicy:
      targetComplexity === "low"
        ? "Trade tactical volatility, not automatically pieces; simplify only when the resulting structure preserves a familiar plan."
        : targetComplexity === "high"
          ? "Keep tension and asymmetry when the position remains calculable; avoid relieving the opponent's preparation pressure for free."
          : "Use exchanges to steer into familiar structures rather than chasing complexity for its own sake.",
    clockPolicy:
      input.playerOS.decisionLatency.criticalToOrdinaryRatio !== null &&
      input.playerOS.decisionLatency.criticalToOrdinaryRatio < 0.9
        ? "Use a mandatory pause at tactical/structural transitions; critical decisions currently receive too little relative time."
        : "Preserve the normal clock profile but reserve a buffer for the first post-opening unfamiliar position.",
    tacticalPolicy:
      input.playerOS.calculationCollapseRisk >= 60
        ? "Before every forcing move, name the opponent's strongest reply and one quiet defensive resource."
        : "Use tactical pressure selectively when candidate generation remains disciplined.",
    endgamePolicy:
      input.competitive.performanceTwin.lateGameResilience >= 65
        ? "Accept favorable simplifications into known endgame families."
        : "Do not liquidate into technically demanding endings without a concrete structural reason.",
    avoid,
    exploit,
    rationale: `Matchup plan intersects opponent opening evidence with PlayerOS and the Tournament Performance Twin; complexity target is ${targetComplexity}.`,
  };
}
