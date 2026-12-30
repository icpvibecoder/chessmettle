import type { IntegratedChessDigitalTwin } from "@/lib/intelligence/chess-digital-twin";
import type { SkillGeneralizationReport } from "@/lib/intelligence/generalization";
import type { CapabilityModel } from "@/lib/player/capability-model-v2";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { PlayerOSModel } from "@/lib/training/player-os";
import type { RetentionItem } from "@/lib/training/retention-engine";

export const PLAYER_REPRESENTATION_KEY = "chessanvil.player-representation.v1";
export const PLAYER_REPRESENTATION_HISTORY_KEY =
  "chessanvil.player-representation-history.v1";
const MAX_HISTORY = 180;

export type RepresentationConfidence =
  | "insufficient"
  | "emerging"
  | "moderate"
  | "high"
  | "established";

export interface CapabilityEstimate {
  id: string;
  label: string;
  domain:
    | "calculation"
    | "tactical"
    | "positional"
    | "opening"
    | "endgame"
    | "practical"
    | "learning";
  score: number;
  confidence: RepresentationConfidence;
  evidence: number;
  trend: "up" | "stable" | "down";
  uncertainty: number;
  sources: string[];
  explanation: string;
}

export interface PlayerRepresentationSnapshot {
  version: 1;
  generatedAt: string;
  evidenceVolume: number;
  confidence: RepresentationConfidence;
  capabilities: CapabilityEstimate[];
  strengths: string[];
  constraints: string[];
  summary: string;
}

export interface PlayerRepresentationHistory {
  version: 1;
  snapshots: PlayerRepresentationSnapshot[];
}

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));

function confidenceFor(evidence: number): RepresentationConfidence {
  if (evidence >= 28) return "established";
  if (evidence >= 16) return "high";
  if (evidence >= 8) return "moderate";
  if (evidence >= 3) return "emerging";
  return "insufficient";
}

function trendFor(
  values: Array<"up" | "stable" | "down">,
): CapabilityEstimate["trend"] {
  const up = values.filter((item) => item === "up").length;
  const down = values.filter((item) => item === "down").length;
  if (up > down) return "up";
  if (down > up) return "down";
  return "stable";
}

function uncertaintyFor(
  evidence: number,
  confidence: RepresentationConfidence,
): number {
  const confidencePenalty: Record<RepresentationConfidence, number> = {
    insufficient: 52,
    emerging: 38,
    moderate: 26,
    high: 14,
    established: 7,
  };
  return clamp(confidencePenalty[confidence] + Math.max(0, 14 - evidence));
}

function osMatches(playerOS: PlayerOSModel, tokens: string[]) {
  return playerOS.dimensions.filter((dimension) => {
    const haystack = `${dimension.id} ${dimension.label}`.toLowerCase();
    return tokens.some((token) => haystack.includes(token));
  });
}

function transferFor(
  reports: SkillGeneralizationReport[],
  label: string,
): SkillGeneralizationReport | null {
  const tokens = label
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length >= 4);
  return (
    reports.find((report) =>
      tokens.some((token) => report.skillId.toLowerCase().includes(token)),
    ) ?? null
  );
}

function capabilityDomain(id: string): CapabilityEstimate["domain"] {
  if (id.includes("calcul")) return "calculation";
  if (id.includes("tactic")) return "tactical";
  if (id.includes("open")) return "opening";
  if (id.includes("end")) return "endgame";
  if (id.includes("position") || id.includes("middle")) return "positional";
  return "practical";
}

function mapCapabilityGroup(
  group: CapabilityModel["groups"][number],
  playerOS: PlayerOSModel,
  generalization: SkillGeneralizationReport[],
): CapabilityEstimate {
  const matches = osMatches(playerOS, [
    group.id.toLowerCase(),
    ...group.label
      .toLowerCase()
      .split(/\W+/)
      .filter((token) => token.length >= 5),
  ]);
  const childEvidence = group.children.reduce(
    (sum, child) => sum + child.evidence,
    0,
  );
  const evidence =
    childEvidence + matches.reduce((sum, item) => sum + item.evidence, 0);
  const transfer = transferFor(generalization, group.label);
  const independent =
    transfer?.novel ?? transfer?.far ?? transfer?.near ?? null;
  const transferEvidence = transfer
    ? transfer.evidence.near + transfer.evidence.far + transfer.evidence.novel
    : 0;
  const score =
    independent === null
      ? group.score
      : clamp(group.score * 0.78 + independent * 0.22);
  const totalEvidence = evidence + transferEvidence;
  const confidence = confidenceFor(totalEvidence);
  return {
    id: `representation:${group.id}`,
    label: group.label,
    domain: capabilityDomain(group.id),
    score,
    confidence,
    evidence: totalEvidence,
    trend: trendFor(matches.map((item) => item.trend)),
    uncertainty: uncertaintyFor(totalEvidence, confidence),
    sources: [
      "Capability Model",
      matches.length ? "PlayerOS" : "",
      transfer ? "Generalization" : "",
    ].filter(Boolean),
    explanation:
      independent === null
        ? `${group.label} is represented from local capability and PlayerOS evidence.`
        : `${group.label} includes separated transfer evidence (${Math.round(independent)}/100) rather than training performance alone.`,
  };
}

function calculationEstimates(
  calculation: CalculationFingerprint,
): CapabilityEstimate[] {
  const evidence = calculation.evidence;
  const confidence = confidenceFor(evidence);
  const make = (
    id: string,
    label: string,
    score: number,
  ): CapabilityEstimate => ({
    id: `representation:${id}`,
    label,
    domain: "calculation",
    score: clamp(score),
    confidence,
    evidence,
    trend: "stable",
    uncertainty: uncertaintyFor(evidence, confidence),
    sources: ["Human Calculation Profiler"],
    explanation: `${label} is derived from pre-existing local calculation traces; it does not infer non-chess traits.`,
  });
  const values: Array<[string, string, number | null]> = [
    [
      "candidate-generation",
      "Candidate generation",
      calculation.candidateGeneration,
    ],
    ["visualization", "Visualization", calculation.visualization],
    [
      "opponent-resources",
      "Opponent-resource detection",
      calculation.opponentResourceDetection,
    ],
    ["search-efficiency", "Search efficiency", calculation.searchEfficiency],
  ];
  return values.flatMap(([id, label, score]) =>
    score === null ? [] : [make(id, label, score)],
  );
}

function learningEstimate(
  playerOS: PlayerOSModel,
  retention: RetentionItem[],
  twin: IntegratedChessDigitalTwin,
): CapabilityEstimate {
  const retentionEvidence = retention.reduce(
    (sum, item) => sum + Math.max(1, item.level),
    0,
  );
  const evidence = retentionEvidence + twin.evidenceVolume;
  const confidence = confidenceFor(evidence);
  return {
    id: "representation:learning-adaptation",
    label: "Learning and adaptation",
    domain: "learning",
    score: clamp(
      playerOS.adaptationReadiness * 0.45 +
        playerOS.memoryStability * 0.35 +
        (twin.calibrationScore ?? 50) * 0.2,
    ),
    confidence,
    evidence,
    trend: trendFor(
      playerOS.dimensions
        .filter(
          (item) => item.id.includes("adapt") || item.id.includes("memory"),
        )
        .map((item) => item.trend),
    ),
    uncertainty: uncertaintyFor(evidence, confidence),
    sources: ["PlayerOS", "Retention Engine", "Chess Digital Twin"],
    explanation:
      twin.calibrationScore === null
        ? "This is a chess-learning signal based on retention and adaptation evidence. Forecast calibration is still unknown, so no calibrated-prediction claim is made."
        : "This is a chess-learning signal based on retention, adaptation and resolved forecast calibration; it is not a personality or psychological assessment.",
  };
}

function dedupeCapabilities(items: CapabilityEstimate[]): CapabilityEstimate[] {
  const map = new Map<string, CapabilityEstimate>();
  for (const item of items) {
    const key = `${item.domain}:${item.label.toLowerCase()}`;
    const current = map.get(key);
    if (!current || item.evidence > current.evidence) map.set(key, item);
  }
  return [...map.values()].sort(
    (a, b) => a.score - b.score || b.evidence - a.evidence,
  );
}

export function buildPlayerRepresentation(input: {
  capability: CapabilityModel;
  playerOS: PlayerOSModel;
  calculation: CalculationFingerprint;
  retention: RetentionItem[];
  generalization: SkillGeneralizationReport[];
  twin: IntegratedChessDigitalTwin;
  now?: number;
}): PlayerRepresentationSnapshot {
  const capabilities = dedupeCapabilities([
    ...input.capability.groups.map((group) =>
      mapCapabilityGroup(group, input.playerOS, input.generalization),
    ),
    ...calculationEstimates(input.calculation),
    learningEstimate(input.playerOS, input.retention, input.twin),
  ]).filter((item) => item.evidence > 0);
  const evidenceVolume = capabilities.reduce(
    (sum, item) => sum + item.evidence,
    0,
  );
  const confidence = confidenceFor(
    evidenceVolume / Math.max(1, capabilities.length),
  );
  const strengths = [...capabilities]
    .filter((item) => item.evidence >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.label);
  const constraints = capabilities
    .filter((item) => item.evidence >= 2)
    .slice(0, 4)
    .map((item) => item.label);
  const weakest = capabilities.find((item) => item.evidence >= 2) ?? null;
  const strongest =
    [...capabilities]
      .filter((item) => item.evidence >= 2)
      .sort((a, b) => b.score - a.score)[0] ?? null;

  return {
    version: 1,
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    evidenceVolume,
    confidence,
    capabilities,
    strengths,
    constraints,
    summary:
      weakest && strongest
        ? `${weakest.label} is currently the most constrained represented capability; ${strongest.label} has the strongest supported score. Confidence remains ${confidence}.`
        : "ChessMettle is collecting enough local evidence to form a stable unified player representation.",
  };
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function readPlayerRepresentationHistory(): PlayerRepresentationHistory {
  if (typeof window === "undefined") return { version: 1, snapshots: [] };
  const parsed = safeParse<PlayerRepresentationHistory>(
    window.localStorage.getItem(PLAYER_REPRESENTATION_HISTORY_KEY),
  );
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.snapshots)) {
    return { version: 1, snapshots: [] };
  }
  return {
    version: 1,
    snapshots: parsed.snapshots.slice(-MAX_HISTORY),
  };
}

/**
 * Stores only compact derived capability state. Raw PGNs, FENs and private notes
 * are deliberately excluded. Same-day snapshots are replaced to bound storage.
 */
export function recordPlayerRepresentationSnapshot(
  snapshot: PlayerRepresentationSnapshot,
): PlayerRepresentationHistory {
  if (typeof window === "undefined")
    return { version: 1, snapshots: [snapshot] };
  const history = readPlayerRepresentationHistory();
  const day = snapshot.generatedAt.slice(0, 10);
  const withoutToday = history.snapshots.filter(
    (item) => item.generatedAt.slice(0, 10) !== day,
  );
  const next: PlayerRepresentationHistory = {
    version: 1,
    snapshots: [...withoutToday, snapshot].slice(-MAX_HISTORY),
  };
  try {
    window.localStorage.setItem(
      PLAYER_REPRESENTATION_KEY,
      JSON.stringify(snapshot),
    );
    window.localStorage.setItem(
      PLAYER_REPRESENTATION_HISTORY_KEY,
      JSON.stringify(next),
    );
  } catch {
    // Local persistence is best-effort; the in-memory representation still works.
  }
  return next;
}

export function capabilityTrendFromHistory(
  capabilityId: string,
  history = readPlayerRepresentationHistory(),
): {
  sevenDay: number | null;
  thirtyDay: number | null;
  ninetyDay: number | null;
} {
  const latest = history.snapshots.at(-1);
  if (!latest) return { sevenDay: null, thirtyDay: null, ninetyDay: null };
  const current = latest.capabilities.find(
    (item) => item.id === capabilityId,
  )?.score;
  if (current === undefined)
    return { sevenDay: null, thirtyDay: null, ninetyDay: null };
  const latestAt = Date.parse(latest.generatedAt);
  const delta = (days: number) => {
    const cutoff = latestAt - days * 86_400_000;
    const baseline = [...history.snapshots]
      .reverse()
      .find((snapshot) => Date.parse(snapshot.generatedAt) <= cutoff)
      ?.capabilities.find((item) => item.id === capabilityId)?.score;
    return baseline === undefined ? null : clamp(current - baseline, -100, 100);
  };
  return { sevenDay: delta(7), thirtyDay: delta(30), ninetyDay: delta(90) };
}
