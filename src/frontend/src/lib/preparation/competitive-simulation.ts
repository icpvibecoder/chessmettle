import type { PlayerRepresentationSnapshot } from "@/lib/player/player-representation-model";
import type {
  CompetitiveIntelligenceModel,
  OpponentDNA,
} from "@/lib/preparation/competitive-intelligence";
import type { TournamentPrepReport } from "@/lib/preparation/tournament-prep";

export const TOURNAMENT_SESSIONS_KEY = "chessanvil.tournament-sessions.v1";
const MAX_SESSIONS = 20;

export type OpponentEvidenceConfidence =
  | "insufficient"
  | "low"
  | "moderate"
  | "high";

export interface OpponentProfileTendency {
  id: string;
  opening: string;
  eco: string;
  observedGames: number;
  observedShare: number;
  asWhite: number;
  asBlack: number;
  scorePercent: number | null;
  confidence: OpponentEvidenceConfidence;
  wording: string;
}

export interface OpponentProfile {
  version: 1;
  opponent: string;
  sampleGames: number;
  recognizedGames: number;
  confidence: OpponentEvidenceConfidence;
  tendencies: OpponentProfileTendency[];
  unknowns: string[];
  summary: string;
}

export interface SyntheticOpponentChoice {
  id: string;
  label: string;
  weight: number;
  evidence: number;
  confidence: OpponentEvidenceConfidence;
  source: "observed-opening-frequency";
}

export interface SyntheticOpponentProfile {
  version: 1;
  opponentLabel: string;
  evidenceGames: number;
  choices: SyntheticOpponentChoice[];
  disclaimer: string;
}

export interface CompetitionPreparationPlan {
  version: 1;
  opponent: string;
  openingPriorities: string[];
  targetedSparring: string[];
  userRiskAreas: string[];
  opponentEvidenceLimits: string[];
  readiness: number;
  readinessConfidence: OpponentEvidenceConfidence;
  summary: string;
}

export interface TournamentRoundRecord {
  id: string;
  round: number;
  opponent: string;
  color: "white" | "black" | "unknown";
  result: "win" | "draw" | "loss" | "pending";
  preparationStatus: "not-started" | "ready" | "reviewed";
  createdAt: string;
}

export interface TournamentSession {
  version: 1;
  id: string;
  title: string;
  startedAt: string;
  status: "active" | "completed";
  rounds: TournamentRoundRecord[];
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));

function confidenceFor(games: number): OpponentEvidenceConfidence {
  if (games >= 20) return "high";
  if (games >= 8) return "moderate";
  if (games >= 3) return "low";
  return "insufficient";
}

export function buildOpponentProfile(
  report: TournamentPrepReport,
): OpponentProfile {
  const denominator = Math.max(1, report.recognized);
  const tendencies = report.tendencies.map((item) => {
    const share = item.games / denominator;
    return {
      id: `opponent-tendency:${item.slug}:${item.asWhite}:${item.asBlack}`,
      opening: item.name,
      eco: item.eco,
      observedGames: item.games,
      observedShare: clamp(share * 100),
      asWhite: item.asWhite,
      asBlack: item.asBlack,
      scorePercent: item.scorePercent,
      confidence: confidenceFor(item.games),
      wording:
        item.games >= 3
          ? `${item.name} is frequently observed in this local sample (${item.games}/${report.recognized} recognized games).`
          : `${item.name} appears in a limited local sample (${item.games} observed game${item.games === 1 ? "" : "s"}); treat it as a possible branch, not a prediction.`,
    } satisfies OpponentProfileTendency;
  });

  const unknowns = [
    "PGNs describe past games and do not guarantee future opening choices.",
    report.recognized < report.games
      ? `${report.games - report.recognized} matched game${report.games - report.recognized === 1 ? "" : "s"} did not map to a bundled opening family.`
      : "Opening recognition covered every matched game in the current sample.",
    "No psychological, health, personality or private off-board traits are inferred.",
  ];

  return {
    version: 1,
    opponent: report.opponent,
    sampleGames: report.games,
    recognizedGames: report.recognized,
    confidence: confidenceFor(report.games),
    tendencies,
    unknowns,
    summary:
      report.games === 0
        ? "No opponent profile is asserted because the local PGN sample contains no matching games."
        : `${report.games} matching local PGN game${report.games === 1 ? "" : "s"} support an evidence-limited opponent profile with ${confidenceFor(report.games)} confidence.`,
  };
}

export function buildSyntheticOpponentProfile(
  profile: OpponentProfile,
): SyntheticOpponentProfile {
  const choices = profile.tendencies
    .filter((item) => item.observedGames > 0)
    .map((item) => ({
      id: item.id,
      label: `${item.opening} (${item.eco})`,
      weight: Math.max(1, item.observedGames),
      evidence: item.observedGames,
      confidence: item.confidence,
      source: "observed-opening-frequency" as const,
    }));
  return {
    version: 1,
    opponentLabel: profile.opponent,
    evidenceGames: profile.sampleGames,
    choices,
    disclaimer:
      "Synthetic Opponent replays observed opening-frequency tendencies for rehearsal. It does not claim to reproduce the opponent's mind, intent or future choices.",
  };
}

/** Deterministic weighted selection for repeatable sparring scenarios. */
export function selectSyntheticOpponentChoice(
  profile: SyntheticOpponentProfile,
  seed: number,
): SyntheticOpponentChoice | null {
  if (!profile.choices.length) return null;
  const total = profile.choices.reduce((sum, item) => sum + item.weight, 0);
  const normalizedSeed = Math.abs(Math.trunc(seed)) % Math.max(1, total);
  let cursor = 0;
  for (const choice of profile.choices) {
    cursor += choice.weight;
    if (normalizedSeed < cursor) return choice;
  }
  return profile.choices.at(-1) ?? null;
}

function lowestCapabilities(
  representation: PlayerRepresentationSnapshot,
  limit = 4,
): string[] {
  return representation.capabilities
    .filter((item) => item.evidence >= 2)
    .slice(0, limit)
    .map(
      (item) =>
        `${item.label} (${item.score}/100, ${item.confidence} confidence)`,
    );
}

export function buildCompetitionPreparationPlan(input: {
  prep: TournamentPrepReport;
  opponentDNA: OpponentDNA;
  representation: PlayerRepresentationSnapshot;
  competitive: CompetitiveIntelligenceModel;
}): CompetitionPreparationPlan {
  const gaps = input.prep.repertoireGaps
    .filter((item) => !item.covered)
    .slice(0, 5)
    .map(
      (item) =>
        `${item.openingName}: prepare a ${item.colorNeeded} response because it appears in ${item.opponentGames} observed game${item.opponentGames === 1 ? "" : "s"}.`,
    );
  const covered = input.prep.repertoireGaps
    .filter((item) => item.covered)
    .slice(0, 3)
    .map((item) => `${item.openingName}: refresh the existing saved line.`);
  const userRiskAreas = lowestCapabilities(input.representation);
  const targetedSparring = input.competitive.sparringArchetypes
    .slice(0, 3)
    .map((item) => `${item.label}: ${item.behavior}`);
  const supportedCapabilities = input.representation.capabilities.filter(
    (item) => item.evidence >= 2,
  );
  const capabilityReadiness = supportedCapabilities.length
    ? supportedCapabilities.reduce((sum, item) => sum + item.score, 0) /
      supportedCapabilities.length
    : 50;
  const repertoireCoverage = input.prep.repertoireGaps.length
    ? (input.prep.repertoireGaps.filter((item) => item.covered).length /
        input.prep.repertoireGaps.length) *
      100
    : 50;
  const transferSignal = input.competitive.transferVerification.gameSignal;
  const readiness = clamp(
    capabilityReadiness * 0.42 +
      repertoireCoverage * 0.32 +
      transferSignal * 0.26,
  );
  const evidenceGames = Math.min(
    input.prep.games,
    input.representation.evidenceVolume,
  );
  const readinessConfidence = confidenceFor(evidenceGames);

  return {
    version: 1,
    opponent: input.prep.opponent,
    openingPriorities: [...gaps, ...covered].slice(0, 6),
    targetedSparring,
    userRiskAreas,
    opponentEvidenceLimits: [
      ...input.opponentDNA.unknowns,
      `Opponent profile is based on ${input.prep.games} local matching game${input.prep.games === 1 ? "" : "s"}.`,
    ].slice(0, 6),
    readiness,
    readinessConfidence,
    summary: `Preparation readiness is ${readiness}/100 with ${readinessConfidence} evidence confidence. This is a planning signal, not a prediction of match outcome.`,
  };
}

function readSessions(): TournamentSession[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(TOURNAMENT_SESSIONS_KEY) ?? "[]",
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TournamentSession =>
          Boolean(item) &&
          typeof item === "object" &&
          (item as TournamentSession).version === 1,
      )
      .slice(-MAX_SESSIONS);
  } catch {
    return [];
  }
}

function saveSessions(items: TournamentSession[]): TournamentSession[] {
  const next = items.slice(-MAX_SESSIONS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        TOURNAMENT_SESSIONS_KEY,
        JSON.stringify(next),
      );
    } catch {
      // Best-effort local persistence only.
    }
  }
  return next;
}

export function createTournamentSession(
  title: string,
  now = Date.now(),
): TournamentSession[] {
  const current = readSessions();
  const startedAt = new Date(now).toISOString();
  const session: TournamentSession = {
    version: 1,
    id: `tournament:${startedAt}`,
    title: title.trim().slice(0, 100) || "Tournament",
    startedAt,
    status: "active",
    rounds: [],
  };
  return saveSessions([...current, session]);
}

export function addTournamentRound(input: {
  sessionId: string;
  opponent: string;
  color?: TournamentRoundRecord["color"];
  now?: number;
}): TournamentSession[] {
  const sessions = readSessions();
  return saveSessions(
    sessions.map((session) => {
      if (session.id !== input.sessionId || session.status !== "active")
        return session;
      const round = session.rounds.length + 1;
      const createdAt = new Date(input.now ?? Date.now()).toISOString();
      return {
        ...session,
        rounds: [
          ...session.rounds,
          {
            id: `${session.id}:round:${round}`,
            round,
            opponent: input.opponent.trim().slice(0, 80) || "Opponent",
            color: input.color ?? "unknown",
            result: "pending" as const,
            preparationStatus: "not-started" as const,
            createdAt,
          },
        ].slice(-20),
      };
    }),
  );
}

export function readTournamentSessions(): TournamentSession[] {
  return readSessions();
}
