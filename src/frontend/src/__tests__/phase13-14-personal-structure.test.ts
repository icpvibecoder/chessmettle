import { analyzeStructuralPosition } from "@/lib/chess/structural-position-engine";
import { buildPersonalChessGraph } from "@/lib/player/personal-chess-graph";
import type { StoredMistake } from "@/lib/training/mistake-library";
import { describe, expect, it } from "vitest";

const mistake: StoredMistake = {
  id: "m1",
  fingerprint: "f1",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastSeenAt: "2026-01-02T00:00:00.000Z",
  fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
  playedMove: "Ke2",
  bestMove: "g1f3",
  bestMoveSan: "Nf3",
  quality: "mistake",
  lossCp: 170,
  pattern: "opening-decision",
  patternLabel: "Opening decision",
  explanation: "Development was preferred.",
  openingSlug: "kings-pawn",
  openingName: "King's Pawn",
  occurrences: 3,
  attempts: 0,
  successes: 0,
  streak: 0,
  intervalDays: 0,
  nextReviewAt: "2026-01-02T00:00:00.000Z",
  lastAttemptAt: null,
};

describe("Phase 13–14 personal graph and structure engine", () => {
  it("builds graph links from private mistake evidence", () => {
    const graph = buildPersonalChessGraph({ mistakes: [mistake], records: [] });
    expect(graph.totalEvidence).toBe(3);
    expect(graph.nodes.some((node) => node.kind === "opening")).toBe(true);
    expect(graph.nodes.some((node) => node.kind === "structure")).toBe(true);
    expect(graph.strongestLinks.length).toBeGreaterThan(0);
  });

  it("extracts deterministic structural features", () => {
    const report = analyzeStructuralPosition(mistake.fen);
    expect(report.familyLabel.length).toBeGreaterThan(0);
    expect(report.pawnIslands.white).toBeGreaterThan(0);
    expect(Array.isArray(report.weakSquares.white)).toBe(true);
    expect(Array.isArray(report.transformationSignals)).toBe(true);
  });
});
