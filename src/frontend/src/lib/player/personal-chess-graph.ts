import { fingerprintPosition } from "@/lib/player/personal-chess-brain";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";

export type ChessGraphNodeKind = "pattern" | "opening" | "phase" | "structure";

export interface ChessGraphNode {
  id: string;
  kind: ChessGraphNodeKind;
  label: string;
  weight: number;
}

export interface ChessGraphEdge {
  from: string;
  to: string;
  weight: number;
  evidence: string;
}

export interface PersonalChessGraph {
  nodes: ChessGraphNode[];
  edges: ChessGraphEdge[];
  strongestLinks: ChessGraphEdge[];
  totalEvidence: number;
  summary: string;
}

function structureLabel(fen: string): string {
  const fp = fingerprintPosition(fen);
  const open =
    fp.openFilesMask === 0 ? "closed-files" : `open-${fp.openFilesMask}`;
  return `${fp.material}|${fp.whiteKingZone}|${fp.blackKingZone}|${open}`;
}

function displayStructure(key: string): string {
  const [, whiteKing = "unknown", blackKing = "unknown", files = "structure"] =
    key.split("|");
  return `${whiteKing} / ${blackKing} · ${files.replaceAll("-", " ")}`;
}

function addNode(map: Map<string, ChessGraphNode>, node: ChessGraphNode): void {
  const current = map.get(node.id);
  if (current) current.weight += node.weight;
  else map.set(node.id, { ...node });
}

function addEdge(
  map: Map<string, ChessGraphEdge>,
  from: string,
  to: string,
  weight: number,
  evidence: string,
): void {
  const key = `${from}→${to}`;
  const current = map.get(key);
  if (current) current.weight += weight;
  else map.set(key, { from, to, weight, evidence });
}

/**
 * Phase 13: a deterministic personal chess graph built only from the player's
 * locally stored mistakes and review ledger. No generated text or remote data.
 */
export function buildPersonalChessGraph(input: {
  mistakes: StoredMistake[];
  records: ReviewLedgerRecord[];
}): PersonalChessGraph {
  const nodes = new Map<string, ChessGraphNode>();
  const edges = new Map<string, ChessGraphEdge>();
  let totalEvidence = 0;

  for (const mistake of input.mistakes) {
    const patternId = `pattern:${mistake.pattern}`;
    const structureKey = structureLabel(mistake.fen);
    const structureId = `structure:${structureKey}`;
    const occurrences = Math.max(1, mistake.occurrences);
    totalEvidence += occurrences;

    addNode(nodes, {
      id: patternId,
      kind: "pattern",
      label: mistake.patternLabel,
      weight: occurrences,
    });
    addNode(nodes, {
      id: structureId,
      kind: "structure",
      label: displayStructure(structureKey),
      weight: occurrences,
    });
    addEdge(
      edges,
      patternId,
      structureId,
      occurrences,
      `${occurrences} saved occurrence${occurrences === 1 ? "" : "s"}`,
    );

    if (mistake.openingSlug && mistake.openingName) {
      const openingId = `opening:${mistake.openingSlug}`;
      addNode(nodes, {
        id: openingId,
        kind: "opening",
        label: mistake.openingName,
        weight: occurrences,
      });
      addEdge(
        edges,
        openingId,
        patternId,
        occurrences,
        `${mistake.openingName} → ${mistake.patternLabel}`,
      );
    }
  }

  for (const record of input.records) {
    for (const moment of record.criticalMoments) {
      const patternId = `pattern:${moment.pattern}`;
      const phaseId = `phase:${moment.phase}`;
      addNode(nodes, {
        id: patternId,
        kind: "pattern",
        label: moment.patternLabel,
        weight: 1,
      });
      addNode(nodes, {
        id: phaseId,
        kind: "phase",
        label: moment.phase,
        weight: 1,
      });
      addEdge(
        edges,
        patternId,
        phaseId,
        1,
        `${moment.patternLabel} in the ${moment.phase}`,
      );
      if (record.openingSlug && record.openingName) {
        const openingId = `opening:${record.openingSlug}`;
        addNode(nodes, {
          id: openingId,
          kind: "opening",
          label: record.openingName,
          weight: 1,
        });
        addEdge(
          edges,
          openingId,
          patternId,
          1,
          `${record.openingName} review evidence`,
        );
      }
    }
  }

  const nodeList = [...nodes.values()].sort((a, b) => b.weight - a.weight);
  const edgeList = [...edges.values()].sort((a, b) => b.weight - a.weight);
  const strongest = edgeList.slice(0, 8);
  const top = strongest[0];
  return {
    nodes: nodeList.slice(0, 60),
    edges: edgeList.slice(0, 120),
    strongestLinks: strongest,
    totalEvidence,
    summary: top
      ? `Strongest recurring link: ${nodes.get(top.from)?.label ?? top.from} → ${nodes.get(top.to)?.label ?? top.to} (${top.weight} evidence points).`
      : "Review more games to build a reliable personal chess graph.",
  };
}
