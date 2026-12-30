import type {
  IntegratedChessDigitalTwin,
  PredictionConfidence,
} from "@/lib/intelligence/chess-digital-twin";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { PlayerOSModel, PositionGenome } from "@/lib/training/player-os";

export interface PredictiveWeakness {
  id: string;
  label: string;
  state: "predicted";
  risk: number;
  confidence: PredictionConfidence;
  evidence: number;
  pattern: string;
  whyItMatters: string;
  evidenceSummary: string[];
  proactiveTraining: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const confidence = (evidence: number): PredictionConfidence =>
  evidence >= 20
    ? "established"
    : evidence >= 10
      ? "high"
      : evidence >= 5
        ? "moderate"
        : evidence >= 2
          ? "low"
          : "insufficient";
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

export function buildPredictiveWeaknesses(input: {
  twin: IntegratedChessDigitalTwin;
  playerOS: PlayerOSModel;
  calculation: CalculationFingerprint;
  positions: PositionGenome[];
  records: ReviewLedgerRecord[];
}): PredictiveWeakness[] {
  const oppositeCastlingLike = input.positions.filter(
    (item) =>
      item.phase === "middlegame" &&
      item.transformationProbability >= 60 &&
      item.tacticalDensity >= 45,
  );
  const unclearBreaks = input.positions.filter(
    (item) =>
      item.candidateEntropy >= 60 && item.transformationProbability >= 55,
  );
  const clockEvidence = input.records.filter(
    (record) => record.clock.samples >= 4,
  );
  const lowClock =
    input.playerOS.decisionLatency.criticalToOrdinaryRatio !== null &&
    input.playerOS.decisionLatency.criticalToOrdinaryRatio < 0.95;
  const repertoireRecords = input.records.filter(
    (record) => record.repertoireStatus !== null,
  );
  const openingDeviations = repertoireRecords.filter(
    (record) => record.repertoireStatus === "player-deviation",
  );
  const endgameRecords = input.records.filter(
    (record) => record.phaseScores.endgame !== null,
  );
  const endgameDrops = endgameRecords.filter(
    (record) => (record.phaseScores.endgame ?? 100) < 55,
  );
  const conversionFailures = input.records.reduce(
    (sum, record) => sum + record.conversionFailures,
    0,
  );
  const conversionOpportunityRecords = input.records.filter(
    (record) => typeof record.conversionOpportunities === "number",
  );
  const conversionOpportunities = conversionOpportunityRecords.reduce(
    (sum, record) => sum + (record.conversionOpportunities ?? 0),
    0,
  );

  const predictions: PredictiveWeakness[] = [];
  const kingRaceEvidence =
    oppositeCastlingLike.reduce((sum, item) => sum + item.evidence, 0) +
    clockEvidence.length;
  if (kingRaceEvidence > 0 && input.calculation.evidence > 0) {
    predictions.push({
      id: "predictive:king-race-break",
      label: "King exposure + unclear pawn break",
      state: "predicted",
      risk: clamp(
        mean(
          oppositeCastlingLike.map((item) => item.personalDifficulty),
          50,
        ) *
          0.48 +
          input.playerOS.calculationCollapseRisk * 0.35 +
          (lowClock ? 18 : 4),
      ),
      confidence: confidence(kingRaceEvidence),
      evidence: kingRaceEvidence,
      pattern:
        "High transformation middlegame + king exposure/pawn-race pressure + unclear break decision.",
      whyItMatters:
        "These positions can punish a premature pawn push or incomplete forcing-line scan.",
      evidenceSummary: [
        `${oppositeCastlingLike.length} qualified high-transformation position genome${oppositeCastlingLike.length === 1 ? "" : "s"}.`,
        `${input.calculation.evidence} qualified calculation trace${input.calculation.evidence === 1 ? "" : "s"}.`,
        lowClock
          ? "Critical positions currently receive less time than ordinary positions."
          : "No stable critical-position rushing signal is currently asserted.",
      ],
      proactiveTraining:
        "Test unfamiliar opposite-wing attack positions with a forced candidate + king-safety checklist before revealing engine feedback.",
    });
  }

  if (
    input.calculation.evidence > 0 &&
    input.calculation.candidateGeneration !== null &&
    unclearBreaks.length > 0
  ) {
    predictions.push({
      id: "predictive:candidate-entropy",
      label: "High candidate entropy",
      state: "predicted",
      risk: clamp(
        (100 - input.calculation.candidateGeneration) * 0.54 +
          mean(
            unclearBreaks.map((item) => item.personalDifficulty),
            50,
          ) *
            0.46,
      ),
      confidence: confidence(
        Math.max(input.calculation.evidence, unclearBreaks.length),
      ),
      evidence: Math.max(input.calculation.evidence, unclearBreaks.length),
      pattern:
        "Many plausible moves with no forcing sequence obvious at first glance.",
      whyItMatters:
        "A player can calculate accurately yet still fail if the best candidate never enters the tree.",
      evidenceSummary: [
        `Candidate generation ${input.calculation.candidateGeneration}/100 across ${input.calculation.evidence} qualified traces.`,
        `${unclearBreaks.length} high-entropy/high-transformation position genome${unclearBreaks.length === 1 ? "" : "s"}.`,
      ],
      proactiveTraining:
        "Require three materially different legal candidates before calculating; score candidate coverage separately from move accuracy.",
    });
  }

  if (repertoireRecords.length > 0) {
    predictions.push({
      id: "predictive:repertoire-transition",
      label: "First unfamiliar opening decision",
      state: "predicted",
      risk: clamp(
        (openingDeviations.length / repertoireRecords.length) * 70 +
          (100 - input.playerOS.memoryStability) * 0.3,
      ),
      confidence: confidence(repertoireRecords.length),
      evidence: repertoireRecords.length,
      pattern:
        "The game exits a saved line and the player must switch from recall to independent decision-making.",
      whyItMatters:
        "Recall mode can persist one move too long after preparation ends, creating an avoidable early critical moment.",
      evidenceSummary: [
        `${openingDeviations.length}/${repertoireRecords.length} repertoire-classified reviewed games contain a player deviation.`,
      ],
      proactiveTraining:
        "Red-team the first two moves after each saved branch ends and practice the transition using principles, not memorized continuation.",
    });
  }

  if (conversionOpportunities > 0 || endgameRecords.length > 0) {
    const evidence = Math.max(conversionOpportunities, endgameRecords.length);
    predictions.push({
      id: "predictive:endgame-conversion",
      label: "Late-game conversion under fatigue",
      state: "predicted",
      risk: clamp(
        (endgameRecords.length
          ? (endgameDrops.length / endgameRecords.length) * 55
          : 0) +
          (conversionOpportunities
            ? (conversionFailures / conversionOpportunities) * 45
            : 0),
      ),
      confidence: confidence(evidence),
      evidence,
      pattern:
        "A favorable late phase may still be mishandled after sustained calculation load.",
      whyItMatters:
        "A correct earlier advantage does not matter if technique or decision discipline collapses late.",
      evidenceSummary: [
        `${endgameDrops.length}/${endgameRecords.length} reviewed endgame samples scored below 55.`,
        conversionOpportunityRecords.length > 0
          ? `${conversionFailures}/${conversionOpportunities} qualified conversion opportunities failed.`
          : "Historical conversion-opportunity denominator is unavailable; no conversion rate is asserted.",
      ],
      proactiveTraining:
        "Use delayed, timed conversion tests after an unrelated calculation block to measure technique under cognitive load.",
    });
  }

  const twinTop = input.twin.tendencies.find(
    (item) => item.confidence !== "insufficient" && item.evidence > 0,
  );
  if (twinTop) {
    predictions.push({
      id: `predictive:twin:${twinTop.id}`,
      label: `Digital Twin · ${twinTop.label}`,
      state: "predicted",
      risk: twinTop.probability,
      confidence: twinTop.confidence,
      evidence: twinTop.evidence,
      pattern: twinTop.explanation,
      whyItMatters:
        "This is the twin's highest currently qualified decision tendency and must still be tested prospectively.",
      evidenceSummary: [twinTop.explanation, twinTop.counterEvidence],
      proactiveTraining:
        "Schedule a novel-position falsification set designed to trigger this tendency without repeating memorized examples.",
    });
  }

  return predictions.sort((a, b) => b.risk - a.risk).slice(0, 8);
}
