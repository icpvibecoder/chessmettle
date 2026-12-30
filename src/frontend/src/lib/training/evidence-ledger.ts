export type EvidenceConfidence =
  | "insufficient-evidence"
  | "emerging"
  | "low-confidence"
  | "moderate-confidence"
  | "high-confidence"
  | "established"
  | "improving"
  | "relapsing";

export interface EvidencePoint {
  id: string;
  occurredAt: string;
  weight: number;
  success?: boolean;
  lossCp?: number;
  source:
    | "game"
    | "mistake"
    | "training"
    | "repertoire"
    | "calculation"
    | "endgame";
  label: string;
  fen?: string;
}

export interface EvidenceSummary {
  evidence: number;
  weightedEvidence: number;
  confidence: EvidenceConfidence;
  firstDetected: string | null;
  lastEncountered: string | null;
  recurrenceRate: number;
  improvementRate: number;
  averageLossCp: number | null;
  successes: number;
  failures: number;
}

const DAY = 86_400_000;

export function recencyWeight(occurredAt: string, now = Date.now()): number {
  const at = Date.parse(occurredAt);
  if (!Number.isFinite(at)) return 0.4;
  const days = Math.max(0, (now - at) / DAY);
  return Math.max(0.2, 0.5 ** (days / 90));
}

export function summarizeEvidence(
  points: EvidencePoint[],
  now = Date.now(),
): EvidenceSummary {
  const ordered = [...points].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt),
  );
  const weightedEvidence = ordered.reduce(
    (sum, point) =>
      sum + Math.max(0.1, point.weight) * recencyWeight(point.occurredAt, now),
    0,
  );
  const successes = ordered.filter((point) => point.success === true).length;
  const failures = ordered.filter((point) => point.success === false).length;
  const recent = ordered.slice(-Math.max(2, Math.ceil(ordered.length / 3)));
  const prior = ordered.slice(0, Math.max(0, ordered.length - recent.length));
  const rate = (items: EvidencePoint[]) => {
    const known = items.filter((item) => typeof item.success === "boolean");
    return known.length
      ? known.filter((item) => item.success).length / known.length
      : 0.5;
  };
  const improvementRate = Math.round((rate(recent) - rate(prior)) * 100);
  const losses = ordered
    .map((item) => item.lossCp)
    .filter((value): value is number => typeof value === "number");
  const averageLossCp = losses.length
    ? Math.round(losses.reduce((a, b) => a + b, 0) / losses.length)
    : null;
  const recurrenceRate =
    ordered.length > 1
      ? Math.min(
          100,
          Math.round(
            (ordered.length /
              Math.max(
                1,
                (Date.parse(ordered.at(-1)!.occurredAt) -
                  Date.parse(ordered[0]!.occurredAt)) /
                  DAY +
                  7,
              )) *
              30,
          ),
        )
      : 0;

  let confidence: EvidenceConfidence = "insufficient-evidence";
  if (weightedEvidence >= 18) confidence = "established";
  else if (weightedEvidence >= 10) confidence = "high-confidence";
  else if (weightedEvidence >= 6) confidence = "moderate-confidence";
  else if (weightedEvidence >= 3) confidence = "low-confidence";
  else if (weightedEvidence >= 1.5) confidence = "emerging";
  if (weightedEvidence >= 6 && improvementRate >= 15) confidence = "improving";
  if (weightedEvidence >= 6 && improvementRate <= -15) confidence = "relapsing";

  return {
    evidence: ordered.length,
    weightedEvidence: Math.round(weightedEvidence * 10) / 10,
    confidence,
    firstDetected: ordered[0]?.occurredAt ?? null,
    lastEncountered: ordered.at(-1)?.occurredAt ?? null,
    recurrenceRate,
    improvementRate,
    averageLossCp,
    successes,
    failures,
  };
}
