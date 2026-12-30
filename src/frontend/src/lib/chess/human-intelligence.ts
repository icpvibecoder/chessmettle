import type {
  CandidateConfidence,
  MotifSignal,
} from "@/lib/chess/analysis-intelligence";
import type { CandidateLine } from "@/lib/chess/multipv";
import type {
  PlayerIntelligenceModel,
  SkillId,
  SkillNode,
} from "@/lib/player/player-intelligence";

export type OpponentBand = "developing" | "club" | "advanced" | "expert";

export interface OpponentModel {
  band: OpponentBand;
  label: string;
  nominalRating: number;
  tacticalPunishRate: number;
  defensiveResourceRate: number;
  depthTolerance: number;
  summary: string;
}

export interface HumanCandidateProfile {
  move: string;
  engineRank: number;
  humanDifficulty: number;
  opponentChallenge: number;
  personalRisk: number | null;
  practicalScore: number;
  relevantSkills: SkillId[];
  reasons: string[];
}

export interface HumanAnalysisReport {
  opponent: OpponentModel;
  candidates: HumanCandidateProfile[];
  practicalMove: HumanCandidateProfile | null;
  objectivelyLeadingMove: string | null;
  personalizationEvidence: number;
  summary: string;
}

export interface BlunderCausalityInput {
  playedMove: string;
  bestMove?: string | null;
  lossCp: number;
  patternLabel?: string | null;
  motifs?: MotifSignal[];
  player?: PlayerIntelligenceModel | null;
}

export interface BlunderCausality {
  severity: "inaccuracy" | "mistake" | "blunder";
  immediateCause: string;
  likelyHumanFactor: string | null;
  trainingTarget: string;
  evidence: string[];
}

const OPPONENT_MODELS: Record<OpponentBand, OpponentModel> = {
  developing: {
    band: "developing",
    label: "Developing · ~1200",
    nominalRating: 1200,
    tacticalPunishRate: 0.42,
    defensiveResourceRate: 0.34,
    depthTolerance: 3,
    summary:
      "Weights clear threats and one-to-three-ply practical problems more heavily.",
  },
  club: {
    band: "club",
    label: "Club · ~1600",
    nominalRating: 1600,
    tacticalPunishRate: 0.62,
    defensiveResourceRate: 0.52,
    depthTolerance: 5,
    summary:
      "Assumes common tactical patterns are often seen but difficult defences are still missed.",
  },
  advanced: {
    band: "advanced",
    label: "Advanced · ~2000",
    nominalRating: 2000,
    tacticalPunishRate: 0.79,
    defensiveResourceRate: 0.72,
    depthTolerance: 7,
    summary:
      "Rewards durable pressure more than cheap traps and expects stronger defensive technique.",
  },
  expert: {
    band: "expert",
    label: "Expert/Master · 2200+",
    nominalRating: 2250,
    tacticalPunishRate: 0.9,
    defensiveResourceRate: 0.86,
    depthTolerance: 9,
    summary:
      "Keeps practical weighting close to objective engine ordering and assumes strong defence.",
  },
};

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function opponentModel(band: OpponentBand): OpponentModel {
  return OPPONENT_MODELS[band];
}

function motifsFor(move: string, motifs: MotifSignal[]): MotifSignal[] {
  return motifs.filter((item) => item.move === move);
}

function skillsForMotifs(signals: MotifSignal[]): SkillId[] {
  const skills = new Set<SkillId>();
  for (const signal of signals) {
    switch (signal.motif) {
      case "check":
      case "king-pressure":
        skills.add("king-safety");
        skills.add("calculation");
        break;
      case "fork-pressure":
        skills.add("tactical-vision");
        skills.add("piece-safety");
        break;
      case "hanging-piece-pressure":
      case "capture":
        skills.add("piece-safety");
        skills.add("tactical-vision");
        break;
      case "promotion":
        skills.add("endgame");
        skills.add("calculation");
        break;
    }
  }
  if (!skills.size) skills.add("calculation");
  return [...skills];
}

function playerRisk(
  player: PlayerIntelligenceModel | null | undefined,
  relevantSkills: SkillId[],
): { risk: number | null; evidence: number; reasons: string[] } {
  if (!player) return { risk: null, evidence: 0, reasons: [] };
  const matched = player.skills.filter(
    (skill): skill is SkillNode & { score: number } =>
      relevantSkills.includes(skill.id) &&
      skill.evidence > 0 &&
      skill.score !== null,
  );
  if (!matched.length) return { risk: null, evidence: 0, reasons: [] };
  const weightedScore =
    matched.reduce(
      (sum, skill) => sum + skill.score * Math.max(1, skill.evidence),
      0,
    ) / matched.reduce((sum, skill) => sum + Math.max(1, skill.evidence), 0);
  const evidence = matched.reduce((sum, skill) => sum + skill.evidence, 0);
  const risk = clamp(100 - weightedScore);
  const weakest = [...matched].sort((a, b) => a.score - b.score)[0];
  return {
    risk,
    evidence,
    reasons: weakest
      ? [
          `Your ${weakest.label.toLowerCase()} score is ${weakest.score}/100 from ${weakest.evidence} evidence point${weakest.evidence === 1 ? "" : "s"}.`,
        ]
      : [],
  };
}

/**
 * Human/practical layer. Objective engine rank is never overwritten: practical
 * score is a separate, explicitly human-facing measure.
 */
export function buildHumanAnalysis(input: {
  lines: CandidateLine[];
  confidence: CandidateConfidence[];
  motifs: MotifSignal[];
  complexity: number;
  opponentBand?: OpponentBand;
  player?: PlayerIntelligenceModel | null;
}): HumanAnalysisReport {
  const opponent = opponentModel(input.opponentBand ?? "club");
  const candidates = input.lines.slice(0, 5).map((line) => {
    const signals = motifsFor(line.rootMove, input.motifs);
    const relevantSkills = skillsForMotifs(signals);
    const confidence = input.confidence.find(
      (item) => item.move === line.rootMove,
    );
    const pvLength = line.evaluation?.pv.length ?? 0;
    const forcingSignals = signals.filter((item) =>
      ["check", "fork-pressure", "king-pressure", "promotion"].includes(
        item.motif,
      ),
    ).length;
    const tacticalSignals = signals.length;
    const uncertainty = 100 - (confidence?.confidence ?? 45);
    const humanDifficulty = clamp(
      input.complexity * 0.42 +
        Math.min(28, pvLength * 3) +
        forcingSignals * 10 +
        tacticalSignals * 4 +
        uncertainty * 0.18,
    );
    const rankQuality = Math.max(25, 100 - (line.rank - 1) * 18);
    const problemPressure = clamp(
      forcingSignals * 18 + tacticalSignals * 8 + Math.min(30, pvLength * 4),
    );
    const opponentChallenge = clamp(
      problemPressure * (1.1 - opponent.defensiveResourceRate * 0.45) +
        humanDifficulty * 0.35,
    );
    const personal = playerRisk(input.player, relevantSkills);
    const personalAdjustment =
      personal.risk === null ? 0 : (50 - personal.risk) * 0.08;
    const practicalScore = clamp(
      rankQuality * 0.67 + opponentChallenge * 0.25 + personalAdjustment,
    );
    const reasons = [
      `${line.rank === 1 ? "Objective engine leader" : `Engine candidate #${line.rank}`}.`,
      signals.length
        ? `${signals.length} board-provable tactical signal${signals.length === 1 ? "" : "s"}.`
        : "No forcing tactical signal was required for the practical score.",
      ...personal.reasons,
    ];
    return {
      move: line.rootMove,
      engineRank: line.rank,
      humanDifficulty,
      opponentChallenge,
      personalRisk: personal.risk,
      practicalScore,
      relevantSkills,
      reasons,
      _evidence: personal.evidence,
    };
  });

  const practicalMove = candidates.length
    ? [...candidates].sort(
        (a, b) =>
          b.practicalScore - a.practicalScore || a.engineRank - b.engineRank,
      )[0]
    : null;
  const personalizationEvidence = candidates.reduce(
    (sum, item) => sum + item._evidence,
    0,
  );
  const cleanCandidates = candidates.map(
    ({ _evidence: _discard, ...item }) => item,
  );
  const cleanPractical = practicalMove
    ? (cleanCandidates.find((item) => item.move === practicalMove.move) ?? null)
    : null;

  return {
    opponent,
    candidates: cleanCandidates,
    practicalMove: cleanPractical,
    objectivelyLeadingMove: input.lines[0]?.rootMove ?? null,
    personalizationEvidence,
    summary:
      cleanPractical && cleanPractical.engineRank !== 1
        ? "Objective engine rank and practical-pressure rank differ for the selected opponent model. Both are shown separately."
        : "The practical-pressure layer currently agrees with the objective engine leader.",
  };
}

export function explainBlunderCausality(
  input: BlunderCausalityInput,
): BlunderCausality {
  const severity: BlunderCausality["severity"] =
    input.lossCp >= 180
      ? "blunder"
      : input.lossCp >= 80
        ? "mistake"
        : "inaccuracy";
  const evidence = input.motifs?.map((item) => item.evidence).slice(0, 4) ?? [];
  const pattern = input.patternLabel?.trim() || "evaluation swing";
  const immediateCause = input.bestMove
    ? `${input.playedMove} lost about ${Math.round(input.lossCp)}cp versus ${input.bestMove}; the review pattern is ${pattern.toLowerCase()}.`
    : `${input.playedMove} lost about ${Math.round(input.lossCp)}cp; the review pattern is ${pattern.toLowerCase()}.`;

  const normalized = pattern.toLowerCase();
  const skill: SkillId =
    normalized.includes("king") || normalized.includes("mate")
      ? "king-safety"
      : normalized.includes("fork") || normalized.includes("capture")
        ? "tactical-vision"
        : normalized.includes("piece") || normalized.includes("pin")
          ? "piece-safety"
          : normalized.includes("endgame")
            ? "endgame"
            : "calculation";
  const node = input.player?.skills.find(
    (item) => item.id === skill && item.evidence > 0,
  );
  const likelyHumanFactor = node
    ? `${node.label} is currently ${node.score}/100 from ${node.evidence} evidence point${node.evidence === 1 ? "" : "s"}; treat that as a training correlation, not proof of intent.`
    : null;

  return {
    severity,
    immediateCause,
    likelyHumanFactor,
    trainingTarget: node?.label ?? skill.replaceAll("-", " "),
    evidence,
  };
}
