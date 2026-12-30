export interface CalculationTrace {
  id: string;
  fen: string;
  occurredAt: string;
  candidates: string[];
  expectedReply: string;
  intendedLine: string[];
  evaluation: number;
  engineEvaluationCp: number | null;
  confidence: number;
  thinkingSeconds: number | null;
  solution: string[];
  score: number;
  /** C4: only pre-reveal, independently scored fields qualify as measured dimensions. */
  preReveal?: boolean;
  candidateQuality?: number | null;
  opponentResourceQuality?: number | null;
  visualizationQuality?: number | null;
  lineQuality?: number | null;
  evaluationQuality?: number | null;
}

export interface CalculationFingerprint {
  candidateGeneration: number | null;
  forcingMoveDetection: number | null;
  opponentResourceDetection: number | null;
  visualization: number | null;
  calculationDepth: number | null;
  evaluationAccuracy: number | null;
  searchDiscipline: number | null;
  searchEfficiency: number | null;
  confidenceCalibration: number | null;
  primaryFailure: string;
  evidence: number;
  measured?: boolean;
}

const KEY = "chessanvil.calculation-traces.v1";
const MAX = 80;
export function readCalculationTraces(): CalculationTrace[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.slice(0, MAX) : [];
  } catch {
    return [];
  }
}
export function saveCalculationTrace(trace: CalculationTrace): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify([trace, ...readCalculationTraces()].slice(0, MAX)),
    );
  } catch {
    /* best effort */
  }
}
function avg(values: number[]): number | null {
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
}
function metric(
  traces: CalculationTrace[],
  key:
    | "candidateQuality"
    | "opponentResourceQuality"
    | "visualizationQuality"
    | "lineQuality"
    | "evaluationQuality",
): number | null {
  const values = traces
    .filter((t) => t.preReveal === true)
    .map((t) => t[key])
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const value = avg(values);
  return value === null ? null : Math.round(Math.max(0, Math.min(100, value)));
}
export function buildCalculationFingerprint(
  traces: CalculationTrace[],
): CalculationFingerprint {
  const qualified = traces.filter((t) => t.preReveal === true);
  if (!qualified.length)
    return {
      candidateGeneration: null,
      forcingMoveDetection: null,
      opponentResourceDetection: null,
      visualization: null,
      calculationDepth: null,
      evaluationAccuracy: null,
      searchDiscipline: null,
      searchEfficiency: null,
      confidenceCalibration: null,
      primaryFailure: "insufficient evidence",
      evidence: 0,
      measured: false,
    };
  const candidateGeneration = metric(qualified, "candidateQuality");
  const opponentResourceDetection = metric(
    qualified,
    "opponentResourceQuality",
  );
  const visualization = metric(qualified, "visualizationQuality");
  const calculationDepth = metric(qualified, "lineQuality");
  const evaluationAccuracy = metric(qualified, "evaluationQuality");
  const confidenceValues = qualified
    .filter((t) => typeof t.score === "number")
    .map((t) => 100 - Math.abs(t.confidence - t.score));
  const confidenceRaw = avg(confidenceValues);
  const confidenceCalibration =
    confidenceRaw === null ? null : Math.round(confidenceRaw);
  const timed = qualified.filter(
    (t) => t.thinkingSeconds !== null && typeof t.score === "number",
  );
  const efficiencyRaw = avg(
    timed.map((t) =>
      Math.max(
        0,
        Math.min(
          100,
          t.score - Math.max(0, (t.thinkingSeconds ?? 0) - 90) * 0.15,
        ),
      ),
    ),
  );
  const searchEfficiency =
    efficiencyRaw === null ? null : Math.round(efficiencyRaw);
  const disciplineParts = [
    candidateGeneration,
    opponentResourceDetection,
    calculationDepth,
  ].filter((v): v is number => v !== null);
  const disciplineRaw = avg(disciplineParts);
  const searchDiscipline =
    disciplineRaw === null ? null : Math.round(disciplineRaw);
  const forcingParts = [opponentResourceDetection, visualization].filter(
    (v): v is number => v !== null,
  );
  const forcingRaw = avg(forcingParts);
  const forcingMoveDetection =
    forcingRaw === null ? null : Math.round(forcingRaw);
  const ranked: [[string, number | null], ...Array<[string, number | null]>] = [
    ["candidate blindness", candidateGeneration],
    ["opponent-resource blindness", opponentResourceDetection],
    ["visualization errors", visualization],
    ["line-calculation errors", calculationDepth],
    ["position-evaluation errors", evaluationAccuracy],
    ["confidence calibration", confidenceCalibration],
    ["search efficiency", searchEfficiency],
  ];
  const measured = ranked.filter((x): x is [string, number] => x[1] !== null);
  const primaryFailure =
    measured.sort((a, b) => a[1] - b[1])[0]?.[0] ??
    "insufficient qualified dimension evidence";
  return {
    candidateGeneration,
    forcingMoveDetection,
    opponentResourceDetection,
    visualization,
    calculationDepth,
    evaluationAccuracy,
    searchDiscipline,
    searchEfficiency,
    confidenceCalibration,
    primaryFailure,
    evidence: qualified.length,
    measured: measured.length > 0,
  };
}
