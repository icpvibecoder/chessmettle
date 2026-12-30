export const SUBJECTIVE_EVIDENCE_KEY = "chessanvil.subjective-evidence.v1";
export const MAX_SUBJECTIVE_RECORDS = 160;

export type ConfidenceBand =
  | "guessing"
  | "unsure"
  | "fairly-confident"
  | "certain";
export type CriticalMomentTag =
  | "unsure"
  | "surprised"
  | "calculated-deeply"
  | "intuitive-move"
  | "forgot-preparation"
  | "couldnt-find-plan"
  | "time-pressure";

export interface RecallBeforeReveal {
  id: string;
  gameKey: string;
  capturedAt: string;
  captureOrder: "before-engine";
  whereGameChanged: string;
  worriedMove: string;
  uncertainty: string;
  alternativesConsidered: string;
  intendedPlan: string;
  immutableAfterEngine: boolean;
}

export interface CriticalMomentMemory {
  id: string;
  gameKey: string;
  capturedAt: string;
  ply: number | null;
  note: string;
  tags: CriticalMomentTag[];
  captureOrder: "before-engine" | "post-game-pre-review";
}

export interface ConfidenceDecision {
  id: string;
  positionId: string;
  capturedAt: string;
  confidence: ConfidenceBand;
  quality: number | null;
  engineRevealed: boolean;
}

export interface SubjectiveEvidenceFile {
  version: 1;
  recall: RecallBeforeReveal[];
  moments: CriticalMomentMemory[];
  confidence: ConfidenceDecision[];
}

export interface ConfidenceCalibrationSummary {
  evidence: number;
  calibration: number;
  overconfidence: number;
  underconfidence: number;
  correctButDistrusted: number;
  incorrectButCertain: number;
  summary: string;
}

const empty = (): SubjectiveEvidenceFile => ({
  version: 1,
  recall: [],
  moments: [],
  confidence: [],
});
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function subjectiveGameKey(input: string): string {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return `game:${(value >>> 0).toString(36)}`;
}

function sanitizeText(value: string, limit = 600): string {
  return value.trim().slice(0, limit);
}

function safeFile(value: unknown): SubjectiveEvidenceFile {
  if (!value || typeof value !== "object") return empty();
  const file = value as Partial<SubjectiveEvidenceFile>;
  return {
    version: 1,
    recall: Array.isArray(file.recall)
      ? (file.recall.slice(0, MAX_SUBJECTIVE_RECORDS) as RecallBeforeReveal[])
      : [],
    moments: Array.isArray(file.moments)
      ? (file.moments.slice(
          0,
          MAX_SUBJECTIVE_RECORDS,
        ) as CriticalMomentMemory[])
      : [],
    confidence: Array.isArray(file.confidence)
      ? (file.confidence.slice(
          0,
          MAX_SUBJECTIVE_RECORDS,
        ) as ConfidenceDecision[])
      : [],
  };
}

export function readSubjectiveEvidence(): SubjectiveEvidenceFile {
  if (typeof window === "undefined") return empty();
  try {
    return safeFile(
      JSON.parse(window.localStorage.getItem(SUBJECTIVE_EVIDENCE_KEY) ?? "{}"),
    );
  } catch {
    return empty();
  }
}

function writeSubjectiveEvidence(
  file: SubjectiveEvidenceFile,
): SubjectiveEvidenceFile {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        SUBJECTIVE_EVIDENCE_KEY,
        JSON.stringify(file),
      );
    } catch {
      /* best effort local evidence */
    }
  }
  return file;
}

export function captureRecallBeforeReveal(input: {
  gameKey: string;
  whereGameChanged?: string;
  worriedMove?: string;
  uncertainty?: string;
  alternativesConsidered?: string;
  intendedPlan?: string;
  now?: number;
}): RecallBeforeReveal {
  const current = readSubjectiveEvidence();
  const capturedAt = new Date(input.now ?? Date.now()).toISOString();
  const record: RecallBeforeReveal = {
    id: `recall:${input.gameKey}:${capturedAt}`,
    gameKey: input.gameKey.slice(0, 180),
    capturedAt,
    captureOrder: "before-engine",
    whereGameChanged: sanitizeText(input.whereGameChanged ?? ""),
    worriedMove: sanitizeText(input.worriedMove ?? ""),
    uncertainty: sanitizeText(input.uncertainty ?? ""),
    alternativesConsidered: sanitizeText(input.alternativesConsidered ?? ""),
    intendedPlan: sanitizeText(input.intendedPlan ?? ""),
    immutableAfterEngine: true,
  };
  writeSubjectiveEvidence({
    ...current,
    recall: [record, ...current.recall].slice(0, MAX_SUBJECTIVE_RECORDS),
  });
  return record;
}

export function captureCriticalMomentMemory(input: {
  gameKey: string;
  ply?: number | null;
  note?: string;
  tags: CriticalMomentTag[];
  captureOrder?: CriticalMomentMemory["captureOrder"];
  now?: number;
}): CriticalMomentMemory {
  const current = readSubjectiveEvidence();
  const capturedAt = new Date(input.now ?? Date.now()).toISOString();
  const tags = [...new Set(input.tags)]
    .filter((tag): tag is CriticalMomentTag =>
      [
        "unsure",
        "surprised",
        "calculated-deeply",
        "intuitive-move",
        "forgot-preparation",
        "couldnt-find-plan",
        "time-pressure",
      ].includes(tag),
    )
    .slice(0, 7);
  const record: CriticalMomentMemory = {
    id: `moment:${input.gameKey}:${capturedAt}`,
    gameKey: input.gameKey.slice(0, 180),
    capturedAt,
    ply:
      typeof input.ply === "number" && input.ply > 0
        ? Math.floor(input.ply)
        : null,
    note: sanitizeText(input.note ?? ""),
    tags,
    captureOrder: input.captureOrder ?? "post-game-pre-review",
  };
  writeSubjectiveEvidence({
    ...current,
    moments: [record, ...current.moments].slice(0, MAX_SUBJECTIVE_RECORDS),
  });
  return record;
}

export function captureConfidenceDecision(input: {
  positionId: string;
  confidence: ConfidenceBand;
  quality?: number | null;
  engineRevealed?: boolean;
  now?: number;
}): ConfidenceDecision {
  const current = readSubjectiveEvidence();
  const capturedAt = new Date(input.now ?? Date.now()).toISOString();
  const record: ConfidenceDecision = {
    id: `confidence:${input.positionId}:${capturedAt}`,
    positionId: input.positionId.slice(0, 180),
    capturedAt,
    confidence: input.confidence,
    quality:
      input.quality === null || input.quality === undefined
        ? null
        : clamp(input.quality),
    engineRevealed: Boolean(input.engineRevealed),
  };
  writeSubjectiveEvidence({
    ...current,
    confidence: [record, ...current.confidence].slice(
      0,
      MAX_SUBJECTIVE_RECORDS,
    ),
  });
  return record;
}

function confidenceValue(band: ConfidenceBand): number {
  return band === "guessing"
    ? 25
    : band === "unsure"
      ? 45
      : band === "fairly-confident"
        ? 72
        : 92;
}

export function buildConfidenceCalibration(
  records: ConfidenceDecision[],
): ConfidenceCalibrationSummary {
  const measurable = records.filter(
    (item) => item.quality !== null && !item.engineRevealed,
  );
  if (!measurable.length) {
    return {
      evidence: 0,
      calibration: 50,
      overconfidence: 0,
      underconfidence: 0,
      correctButDistrusted: 0,
      incorrectButCertain: 0,
      summary: "No uncontaminated confidence decisions have been scored yet.",
    };
  }
  let overconfidence = 0;
  let underconfidence = 0;
  let correctButDistrusted = 0;
  let incorrectButCertain = 0;
  let totalError = 0;
  for (const item of measurable) {
    const expected = confidenceValue(item.confidence);
    const quality = item.quality ?? 50;
    const gap = expected - quality;
    totalError += Math.abs(gap);
    if (gap >= 20) overconfidence += 1;
    if (gap <= -20) underconfidence += 1;
    if (quality >= 75 && expected <= 50) correctButDistrusted += 1;
    if (quality <= 45 && expected >= 85) incorrectButCertain += 1;
  }
  const calibration = clamp(100 - totalError / measurable.length);
  return {
    evidence: measurable.length,
    calibration,
    overconfidence,
    underconfidence,
    correctButDistrusted,
    incorrectButCertain,
    summary: `Confidence calibration is ${calibration}/100 across ${measurable.length} uncontaminated decision${measurable.length === 1 ? "" : "s"}.`,
  };
}
