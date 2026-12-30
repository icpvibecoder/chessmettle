import type {
  CapabilityGroup,
  CapabilityModel,
} from "@/lib/player/capability-model-v2";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { UniversalEvidenceGraph } from "@/lib/player/universal-evidence-graph";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { TrainingEvent } from "@/lib/training/progress";

export interface MriFinding {
  id: string;
  title: string;
  score: number;
  severity: number;
  evidence: number;
  confidence: "insufficient" | "emerging" | "moderate" | "high" | "established";
  trend: "improving" | "stable" | "worsening";
  expectedReturn: number;
  explanation: string;
}

export interface TrainingEffect {
  id: string;
  label: string;
  baseline: number | null;
  recent: number | null;
  change: number | null;
  evidence: number;
  verdict: "insufficient" | "improving" | "flat" | "regressing";
  immediate?: number | null;
  transfer?: number | null;
  delayed?: number | null;
}

export interface ChessMRI {
  findings: MriFinding[];
  effects: TrainingEffect[];
  highestReturn: MriFinding | null;
  summary: string;
}

function confidence(evidence: number): MriFinding["confidence"] {
  if (evidence >= 18) return "established";
  if (evidence >= 10) return "high";
  if (evidence >= 5) return "moderate";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function groupEvidence(group: CapabilityGroup): number {
  return group.children.reduce((sum, child) => sum + child.evidence, 0);
}

function successRate(events: TrainingEvent[]): number | null {
  if (!events.length) return null;
  return Math.round(
    (events.filter((event) => event.success).length / events.length) * 100,
  );
}

function buildEffects(history: TrainingEvent[]): TrainingEffect[] {
  // C4: ordinary practice events are activity, not intervention-effect evidence.
  const qualified = history.filter(
    (event) =>
      event.evidenceKind === "intervention-outcome" &&
      event.interventionId &&
      event.outcomeStage &&
      typeof event.outcomeScore === "number" &&
      event.assisted !== true,
  );
  const ids = [
    ...new Set(qualified.map((event) => event.interventionId!)),
  ].slice(0, 16);
  return ids
    .map((id) => {
      const events = qualified
        .filter((event) => event.interventionId === id)
        .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
      const _byStage = (stage: TrainingEvent["outcomeStage"]) =>
        events
          .filter((e) => e.outcomeStage === stage)
          .map((e) => e.outcomeScore!)
          .filter(Number.isFinite);
      const immediate = successRate(
        events
          .filter((e) => e.outcomeStage === "immediate")
          .map((e) => ({ ...e, success: (e.outcomeScore ?? 0) >= 60 })),
      );
      const transfer = successRate(
        events
          .filter((e) => e.outcomeStage === "transfer")
          .map((e) => ({ ...e, success: (e.outcomeScore ?? 0) >= 60 })),
      );
      const delayed = successRate(
        events
          .filter((e) => e.outcomeStage === "delayed")
          .map((e) => ({ ...e, success: (e.outcomeScore ?? 0) >= 60 })),
      );
      const intervention = events.filter(
        (e) => e.assignment === "intervention",
      );
      const comparison = events.filter((e) => e.assignment === "comparison");
      const iMean = intervention.length
        ? intervention.reduce((a, e) => a + (e.outcomeScore ?? 0), 0) /
          intervention.length
        : null;
      const cMean = comparison.length
        ? comparison.reduce((a, e) => a + (e.outcomeScore ?? 0), 0) /
          comparison.length
        : null;
      const change =
        iMean === null || cMean === null ? null : Math.round(iMean - cMean);
      const evidence = events.length;
      const verdict: TrainingEffect["verdict"] =
        evidence < 4 || transfer === null || change === null
          ? "insufficient"
          : change >= 12 && (delayed ?? transfer) >= 60
            ? "improving"
            : change <= -12
              ? "regressing"
              : "flat";
      return {
        id,
        label: `intervention: ${id}`,
        baseline: cMean === null ? null : Math.round(cMean),
        recent: iMean === null ? null : Math.round(iMean),
        change,
        evidence,
        verdict,
        immediate,
        transfer,
        delayed,
      } as TrainingEffect & {
        immediate: number | null;
        transfer: number | null;
        delayed: number | null;
      };
    })
    .sort((a, b) => b.evidence - a.evidence);
}

/** Phase 25: interpretable bottleneck ranking and proof-of-improvement summary. */
export function buildChessMRI(input: {
  capability: CapabilityModel;
  graph: UniversalEvidenceGraph;
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  history: TrainingEvent[];
}): ChessMRI {
  const findings = input.capability.groups
    .filter((group) => groupEvidence(group) > 0)
    .map((group) => {
      const evidence = groupEvidence(group);
      const relatedMistakes = input.mistakes.filter((item) => {
        const label = `${item.patternLabel} ${item.explanation}`.toLowerCase();
        return group.id === "tactical"
          ? /tactic|fork|pin|mate|capture|piece/.test(label)
          : group.id === "opening"
            ? Boolean(item.openingSlug)
            : group.id === "endgame"
              ? item.pattern === "endgame-technique"
              : group.id === "calculation"
                ? item.pattern === "calculation" || /calculation/.test(label)
                : group.id === "practical"
                  ? item.quality === "blunder"
                  : true;
      });
      const recurrence = relatedMistakes.reduce(
        (sum, item) => sum + item.occurrences,
        0,
      );
      const averageLoss = relatedMistakes.length
        ? relatedMistakes.reduce((sum, item) => sum + item.lossCp, 0) /
          relatedMistakes.length
        : 0;
      const severity = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (100 - group.score) * 0.65 +
              Math.min(30, recurrence * 2) +
              Math.min(20, averageLoss / 20),
          ),
        ),
      );
      const trail = input.graph.trails.find((item) =>
        item.title
          .toLowerCase()
          .includes(group.label.toLowerCase().split(" ")[0] ?? ""),
      );
      const trend: MriFinding["trend"] =
        trail?.trend ?? (group.score >= 75 ? "improving" : "stable");
      const expectedReturn = Math.max(
        0,
        Math.min(100, Math.round(severity * 0.7 + Math.min(30, evidence * 2))),
      );
      return {
        id: group.id,
        title: group.label,
        score: group.score,
        severity,
        evidence,
        confidence: confidence(evidence),
        trend,
        expectedReturn,
        explanation: `${group.label} is ${group.score}/100 from ${evidence} supporting evidence points; ${recurrence} recurring mistake occurrence${recurrence === 1 ? "" : "s"} contribute to this diagnosis.`,
      };
    })
    .sort((a, b) => b.expectedReturn - a.expectedReturn);

  const effects = buildEffects(input.history);
  const highestReturn = findings[0] ?? null;
  return {
    findings,
    effects,
    highestReturn,
    summary: highestReturn
      ? `Highest expected training return: ${highestReturn.title} (${highestReturn.confidence} confidence).`
      : "More reviewed games are needed before ChessMettle can rank training return.",
  };
}
