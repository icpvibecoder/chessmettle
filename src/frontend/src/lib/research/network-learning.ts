import type { SkillGeneralizationReport } from "@/lib/intelligence/generalization";
import type { PlayerOSModel } from "@/lib/training/player-os";

export const RESEARCH_CONSENT_KEY = "chessanvil.research-consent.v1";
export const MIN_COHORT_SIZE = 20;
export const MIN_POPULATION_EDGE_SAMPLE = 25;

export interface ResearchConsent {
  version: 1;
  enabled: boolean;
  updatedAt: string;
  scopes: {
    aggregateTrainingOutcomes: boolean;
    aggregateRetention: boolean;
    aggregateTransfer: boolean;
    aggregateCohorts: boolean;
  };
}

export interface PrivacySafeResearchContribution {
  version: 1;
  generatedAt: string;
  ratingBand: string;
  timeControlBand: string;
  experienceBand: string;
  evidenceBand: string;
  skillOutcomes: {
    skillId: string;
    scoreBand: number;
    transferBand: number;
    evidenceBand: number;
  }[];
  retentionBand: number;
  calculationRiskBand: number;
  rawGamesIncluded: false;
  rawNotesIncluded: false;
  stableUserIdIncluded: false;
}

export interface PopulationSkillEdge {
  from: string;
  to: string;
  sample: number;
  relationship: "positive-transfer" | "interference" | "dependency";
  strength: number;
  uncertainty: number;
  explanation: string;
}

export interface PopulationSkillGraph {
  generatedAt: string;
  sampleContributions: number;
  edges: PopulationSkillEdge[];
  summary: string;
}

export interface BenchmarkCohort {
  id: string;
  label: string;
  sample: number;
  criteria: {
    ratingBand?: string;
    timeControlBand?: string;
    experienceBand?: string;
    evidenceBand?: string;
    skillId: string;
  };
  mean: number;
  spread: number;
  uncertainty: number;
}

export interface CohortComparison {
  available: boolean;
  cohortId: string | null;
  userScore: number;
  cohortMean: number | null;
  difference: number | null;
  sample: number;
  uncertainty: number;
  message: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const band10 = (value: number) =>
  Math.max(0, Math.min(100, Math.round(value / 10) * 10));
const mean = (values: number[], fallback = 50) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : fallback;

export function defaultResearchConsent(now = Date.now()): ResearchConsent {
  return {
    version: 1,
    enabled: false,
    updatedAt: new Date(now).toISOString(),
    scopes: {
      aggregateTrainingOutcomes: false,
      aggregateRetention: false,
      aggregateTransfer: false,
      aggregateCohorts: false,
    },
  };
}

export function readResearchConsent(): ResearchConsent {
  if (typeof window === "undefined") return defaultResearchConsent();
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(RESEARCH_CONSENT_KEY) ?? "null",
    ) as Partial<ResearchConsent> | null;
    if (!parsed || parsed.version !== 1 || typeof parsed.enabled !== "boolean")
      return defaultResearchConsent();
    return {
      version: 1,
      enabled: parsed.enabled,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
      scopes: {
        aggregateTrainingOutcomes: Boolean(
          parsed.scopes?.aggregateTrainingOutcomes,
        ),
        aggregateRetention: Boolean(parsed.scopes?.aggregateRetention),
        aggregateTransfer: Boolean(parsed.scopes?.aggregateTransfer),
        aggregateCohorts: Boolean(parsed.scopes?.aggregateCohorts),
      },
    };
  } catch {
    return defaultResearchConsent();
  }
}

export function saveResearchConsent(consent: ResearchConsent): ResearchConsent {
  const safe: ResearchConsent = {
    ...consent,
    version: 1,
    updatedAt: new Date().toISOString(),
    scopes: { ...consent.scopes },
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RESEARCH_CONSENT_KEY, JSON.stringify(safe));
    } catch {
      /* local setting only */
    }
  }
  return safe;
}

export function prepareResearchContribution(input: {
  consent: ResearchConsent;
  playerOS: PlayerOSModel;
  generalization: SkillGeneralizationReport[];
  ratingBand?: string;
  timeControlBand?: string;
  experienceBand?: string;
  evidenceCount: number;
  now?: number;
}): PrivacySafeResearchContribution | null {
  if (!input.consent.enabled || !input.consent.scopes.aggregateTrainingOutcomes)
    return null;
  const skillOutcomes = input.generalization.slice(0, 16).map((report) => ({
    skillId: report.skillId.replace(/[^a-z0-9-]/gi, "").slice(0, 60),
    scoreBand: band10(report.training ?? report.near ?? 50),
    transferBand: band10(report.novel ?? report.far ?? report.near ?? 50),
    evidenceBand: Math.min(
      50,
      Math.floor(
        (report.evidence.training +
          report.evidence.near +
          report.evidence.far +
          report.evidence.novel) /
          5,
      ) * 5,
    ),
  }));
  return {
    version: 1,
    generatedAt: new Date(input.now ?? Date.now()).toISOString(),
    ratingBand: (input.ratingBand ?? "unknown").slice(0, 24),
    timeControlBand: (input.timeControlBand ?? "unknown").slice(0, 24),
    experienceBand: (input.experienceBand ?? "unknown").slice(0, 24),
    evidenceBand:
      input.evidenceCount >= 100
        ? "100+"
        : input.evidenceCount >= 50
          ? "50-99"
          : input.evidenceCount >= 20
            ? "20-49"
            : "under-20",
    skillOutcomes,
    retentionBand: band10(input.playerOS.memoryStability),
    calculationRiskBand: band10(input.playerOS.calculationCollapseRisk),
    rawGamesIncluded: false,
    rawNotesIncluded: false,
    stableUserIdIncluded: false,
  };
}

export function buildPopulationSkillGraph(
  contributions: PrivacySafeResearchContribution[],
  now = Date.now(),
): PopulationSkillGraph {
  const pairs = new Map<
    string,
    { from: string; to: string; sample: number; deltas: number[] }
  >();
  for (const contribution of contributions) {
    const skills = contribution.skillOutcomes.filter(
      (item) => item.evidenceBand >= 5,
    );
    for (const from of skills) {
      for (const to of skills) {
        if (from.skillId === to.skillId) continue;
        const key = `${from.skillId}|${to.skillId}`;
        const current = pairs.get(key) ?? {
          from: from.skillId,
          to: to.skillId,
          sample: 0,
          deltas: [],
        };
        current.sample += 1;
        current.deltas.push(
          (to.transferBand - 50) * ((from.scoreBand - 50) / 50),
        );
        pairs.set(key, current);
      }
    }
  }
  const edges: PopulationSkillEdge[] = [...pairs.values()]
    .filter((pair) => pair.sample >= MIN_POPULATION_EDGE_SAMPLE)
    .map((pair) => {
      const signal = mean(pair.deltas, 0);
      const strength = clamp(50 + signal);
      const relationship: PopulationSkillEdge["relationship"] =
        signal >= 8
          ? "positive-transfer"
          : signal <= -8
            ? "interference"
            : "dependency";
      const uncertainty = clamp((100 / Math.sqrt(pair.sample)) * 2.2);
      return {
        from: pair.from,
        to: pair.to,
        sample: pair.sample,
        relationship,
        strength,
        uncertainty,
        explanation: `${pair.sample} privacy-safe aggregate contributions support this ${relationship} signal; uncertainty ${uncertainty}/100.`,
      };
    })
    .sort((a, b) => b.sample - a.sample || b.strength - a.strength)
    .slice(0, 80);
  return {
    generatedAt: new Date(now).toISOString(),
    sampleContributions: contributions.length,
    edges,
    summary: edges.length
      ? `${edges.length} population skill relationship${edges.length === 1 ? "" : "s"} meet the minimum sample threshold.`
      : `No population relationship is shown until at least ${MIN_POPULATION_EDGE_SAMPLE} aggregate contributions support an edge.`,
  };
}

export function compareWithCohort(
  userScore: number,
  cohorts: BenchmarkCohort[],
  criteria: BenchmarkCohort["criteria"],
): CohortComparison {
  const candidates = cohorts
    .filter((cohort) => {
      if (cohort.sample < MIN_COHORT_SIZE) return false;
      if (cohort.criteria.skillId !== criteria.skillId) return false;
      if (
        criteria.ratingBand &&
        cohort.criteria.ratingBand !== criteria.ratingBand
      )
        return false;
      if (
        criteria.timeControlBand &&
        cohort.criteria.timeControlBand !== criteria.timeControlBand
      )
        return false;
      if (
        criteria.experienceBand &&
        cohort.criteria.experienceBand !== criteria.experienceBand
      )
        return false;
      if (
        criteria.evidenceBand &&
        cohort.criteria.evidenceBand !== criteria.evidenceBand
      )
        return false;
      return true;
    })
    .sort((a, b) => b.sample - a.sample);
  const cohort = candidates[0];
  if (!cohort) {
    return {
      available: false,
      cohortId: null,
      userScore: clamp(userScore),
      cohortMean: null,
      difference: null,
      sample: 0,
      uncertainty: 100,
      message: `No comparison is shown until a matching anonymized cohort has at least ${MIN_COHORT_SIZE} members.`,
    };
  }
  const difference = clamp(userScore) - cohort.mean;
  return {
    available: true,
    cohortId: cohort.id,
    userScore: clamp(userScore),
    cohortMean: cohort.mean,
    difference,
    sample: cohort.sample,
    uncertainty: cohort.uncertainty,
    message: `Similar cohort mean ${cohort.mean}/100 across ${cohort.sample} anonymized observations; current result ${clamp(userScore)}/100. This is diagnostic context, not a leaderboard.`,
  };
}
