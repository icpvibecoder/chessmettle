import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { RepertoireBranchIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import type { EndgameConceptMastery } from "@/lib/training/endgame-mastery";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { TrainingEvent } from "@/lib/training/progress";
import type { RetentionItem } from "@/lib/training/retention-engine";

export type EvidenceNodeKind =
  | "pattern"
  | "opening"
  | "phase"
  | "position"
  | "training"
  | "retention"
  | "endgame"
  | "repertoire";

export interface UniversalEvidenceNode {
  id: string;
  kind: EvidenceNodeKind;
  label: string;
  evidence: number;
  successes: number;
  failures: number;
  lastSeenAt: string | null;
}

export interface UniversalEvidenceEdge {
  from: string;
  to: string;
  weight: number;
  relationship: string;
}

export interface EvidenceTrail {
  id: string;
  title: string;
  evidence: number;
  confidence: "insufficient" | "emerging" | "moderate" | "high" | "established";
  trend: "improving" | "stable" | "worsening";
  nodes: string[];
  explanation: string;
}

export interface UniversalEvidenceGraph {
  nodes: UniversalEvidenceNode[];
  edges: UniversalEvidenceEdge[];
  trails: EvidenceTrail[];
  totalEvidence: number;
  summary: string;
}

function addNode(
  map: Map<string, UniversalEvidenceNode>,
  node: UniversalEvidenceNode,
): void {
  const current = map.get(node.id);
  if (!current) {
    map.set(node.id, { ...node });
    return;
  }
  current.evidence += node.evidence;
  current.successes += node.successes;
  current.failures += node.failures;
  if (
    node.lastSeenAt &&
    (!current.lastSeenAt ||
      Date.parse(node.lastSeenAt) > Date.parse(current.lastSeenAt))
  ) {
    current.lastSeenAt = node.lastSeenAt;
  }
}

function addEdge(
  map: Map<string, UniversalEvidenceEdge>,
  edge: UniversalEvidenceEdge,
): void {
  const key = `${edge.from}|${edge.relationship}|${edge.to}`;
  const current = map.get(key);
  if (current) current.weight += edge.weight;
  else map.set(key, { ...edge });
}

function confidence(evidence: number): EvidenceTrail["confidence"] {
  if (evidence >= 18) return "established";
  if (evidence >= 10) return "high";
  if (evidence >= 5) return "moderate";
  if (evidence >= 2) return "emerging";
  return "insufficient";
}

function stableFenKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(" ");
}

/**
 * Phase 23: one deterministic evidence graph across reviews, training,
 * retention, repertoire and endgame systems. It does not replace the Phase 13
 * Personal Chess Graph; it consumes the same evidence and adds cross-system
 * links for longitudinal inspection.
 */
export function buildUniversalEvidenceGraph(input: {
  mistakes: StoredMistake[];
  records: ReviewLedgerRecord[];
  history: TrainingEvent[];
  retention: RetentionItem[];
  endgames: EndgameConceptMastery[];
  repertoire: RepertoireBranchIntelligence[];
}): UniversalEvidenceGraph {
  const nodes = new Map<string, UniversalEvidenceNode>();
  const edges = new Map<string, UniversalEvidenceEdge>();

  for (const item of input.mistakes) {
    const patternId = `pattern:${item.pattern}`;
    const positionId = `position:${stableFenKey(item.fen)}`;
    const evidence = Math.max(1, item.occurrences);
    addNode(nodes, {
      id: patternId,
      kind: "pattern",
      label: item.patternLabel,
      evidence,
      successes: item.successes,
      failures: Math.max(0, item.attempts - item.successes),
      lastSeenAt: item.lastSeenAt,
    });
    addNode(nodes, {
      id: positionId,
      kind: "position",
      label: item.patternLabel,
      evidence,
      successes: item.successes,
      failures: Math.max(0, item.attempts - item.successes),
      lastSeenAt: item.lastSeenAt,
    });
    addEdge(edges, {
      from: patternId,
      to: positionId,
      weight: evidence,
      relationship: "appeared-in",
    });
    if (item.openingSlug) {
      const openingId = `opening:${item.openingSlug}`;
      addNode(nodes, {
        id: openingId,
        kind: "opening",
        label: item.openingName ?? item.openingSlug,
        evidence,
        successes: 0,
        failures: 0,
        lastSeenAt: item.lastSeenAt,
      });
      addEdge(edges, {
        from: openingId,
        to: patternId,
        weight: evidence,
        relationship: "exposes",
      });
    }
  }

  for (const record of input.records) {
    for (const moment of record.criticalMoments) {
      const patternId = `pattern:${moment.pattern}`;
      const phaseId = `phase:${moment.phase}`;
      addNode(nodes, {
        id: phaseId,
        kind: "phase",
        label: moment.phase,
        evidence: 1,
        successes: 0,
        failures: 1,
        lastSeenAt: record.reviewedAt,
      });
      addNode(nodes, {
        id: patternId,
        kind: "pattern",
        label: moment.patternLabel,
        evidence: 1,
        successes: 0,
        failures: 1,
        lastSeenAt: record.reviewedAt,
      });
      addEdge(edges, {
        from: patternId,
        to: phaseId,
        weight: 1,
        relationship: "recurs-in",
      });
    }
  }

  for (const event of input.history) {
    const nodeId = `training:${event.kind}:${event.label}`;
    addNode(nodes, {
      id: nodeId,
      kind: "training",
      label: `${event.kind}: ${event.label}`,
      evidence: 1,
      successes: event.success ? 1 : 0,
      failures: event.success ? 0 : 1,
      lastSeenAt: event.occurredAt,
    });
  }

  for (const item of input.retention.slice(0, 40)) {
    const id = `retention:${item.id}`;
    addNode(nodes, {
      id,
      kind: "retention",
      label: item.label,
      evidence: 1,
      successes: item.probability >= 75 ? 1 : 0,
      failures: item.probability < 55 ? 1 : 0,
      lastSeenAt: item.nextReviewAt,
    });
    addEdge(edges, {
      from: `pattern:${item.id}`,
      to: id,
      weight: 1,
      relationship: "retention-state",
    });
  }

  for (const item of input.endgames.slice(0, 20)) {
    if (item.mastery === null || item.evidence.evidence <= 0) continue;
    const id = `endgame:${item.id}`;
    addNode(nodes, {
      id,
      kind: "endgame",
      label: item.label,
      evidence: item.evidence.evidence,
      successes: item.mastery >= 75 ? 1 : 0,
      failures: item.mastery < 60 ? 1 : 0,
      lastSeenAt: item.evidence.lastEncountered,
    });
  }

  for (const item of input.repertoire.slice(0, 30)) {
    if (item.risk === null || item.evidence <= 0) continue;
    const id = `repertoire:${item.id}`;
    addNode(nodes, {
      id,
      kind: "repertoire",
      label: `${item.opening}: ${item.line}`,
      evidence: item.evidence,
      successes: item.risk < 40 ? 1 : 0,
      failures: item.risk >= 65 ? 1 : 0,
      lastSeenAt: null,
    });
  }

  const nodeList = [...nodes.values()].sort((a, b) => b.evidence - a.evidence);
  const edgeList = [...edges.values()].sort((a, b) => b.weight - a.weight);
  const trails: EvidenceTrail[] = nodeList
    .filter(
      (node) =>
        node.kind === "pattern" ||
        node.kind === "endgame" ||
        node.kind === "repertoire",
    )
    .map((node) => {
      const linked = edgeList.filter(
        (edge) => edge.from === node.id || edge.to === node.id,
      );
      const evidence =
        node.evidence + linked.reduce((sum, edge) => sum + edge.weight, 0);
      const measurable = node.successes + node.failures;
      const successRate = measurable ? node.successes / measurable : 0.5;
      const trend: EvidenceTrail["trend"] =
        successRate >= 0.7
          ? "improving"
          : successRate <= 0.35 && measurable >= 2
            ? "worsening"
            : "stable";
      return {
        id: `trail:${node.id}`,
        title: node.label,
        evidence,
        confidence: confidence(evidence),
        trend,
        nodes: [
          node.id,
          ...linked
            .slice(0, 6)
            .map((edge) => (edge.from === node.id ? edge.to : edge.from)),
        ],
        explanation: `${evidence} weighted local evidence links this signal across ${linked.length} relationship${linked.length === 1 ? "" : "s"}.`,
      };
    })
    .sort((a, b) => b.evidence - a.evidence)
    .slice(0, 12);

  const totalEvidence = nodeList.reduce((sum, node) => sum + node.evidence, 0);
  return {
    nodes: nodeList.slice(0, 120),
    edges: edgeList.slice(0, 240),
    trails,
    totalEvidence,
    summary: trails[0]
      ? `Highest-evidence learning trail: ${trails[0].title} (${trails[0].confidence}).`
      : "Import and review games to build cross-system learning evidence.",
  };
}
