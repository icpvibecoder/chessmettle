import { analyzeStructuralPosition } from "@/lib/chess/structural-position-engine";
import type { StoredMistake } from "@/lib/training/mistake-library";

export interface PositionDNA {
  fen: string;
  phase: "opening" | "middlegame" | "endgame";
  material: string;
  pawnFilesWhite: string;
  pawnFilesBlack: string;
  openFiles: string[];
  semiOpenWhite: string[];
  semiOpenBlack: string[];
  kingZones: string;
  structure: string;
  passedPawns: number;
  isolatedPawns: number;
  doubledPawns: number;
  weakSquares: number;
  outposts: number;
  forcingDensity: number;
  signature: string;
}

export interface PositionSearchFilters {
  query?: string;
  opening?: string;
  pattern?: string;
  phase?: PositionDNA["phase"] | "any";
  minimumLossCp?: number;
}

export interface PositionSearchResult {
  item: StoredMistake;
  dna: PositionDNA;
  score: number;
  reasons: string[];
}

const FILES = "abcdefgh";

function parseBoard(fen: string): string[][] {
  const rows = fen.trim().split(/\s+/)[0]?.split("/") ?? [];
  return rows.map((row) => {
    const cells: string[] = [];
    for (const token of row) {
      const empty = Number(token);
      if (Number.isInteger(empty) && empty > 0)
        cells.push(...Array(empty).fill("."));
      else cells.push(token);
    }
    return cells.slice(0, 8);
  });
}

function count(board: string[][], pieces: string): number {
  return board.flat().filter((piece) => pieces.includes(piece)).length;
}

function pawnFiles(board: string[][], pawn: "P" | "p"): string {
  return FILES.split("")
    .map((file, index) =>
      board.some((row) => row[index] === pawn) ? file : "",
    )
    .join("");
}

function materialSignature(board: string[][]): string {
  const order = ["Q", "R", "B", "N", "P", "q", "r", "b", "n", "p"];
  return order.map((piece) => `${piece}${count(board, piece)}`).join("");
}

function phase(board: string[][]): PositionDNA["phase"] {
  const queens = count(board, "Qq");
  const nonPawns = count(board, "QRBNqrbn");
  if (nonPawns <= 6 || (queens === 0 && nonPawns <= 10)) return "endgame";
  const developedMaterial = count(board, "QRBNqrbn");
  return developedMaterial >= 12 ? "opening" : "middlegame";
}

function kingZone(board: string[][], king: "K" | "k"): string {
  for (let rank = 0; rank < board.length; rank += 1) {
    const file = board[rank]?.indexOf(king) ?? -1;
    if (file >= 0) return `${FILES[file] ?? "?"}${8 - rank}`;
  }
  return "unknown";
}

/** Phase 24: richer deterministic position fingerprint for local similarity/search. */
export function buildPositionDNA(fen: string): PositionDNA {
  const board = parseBoard(fen);
  const structure = analyzeStructuralPosition(fen);
  const openFiles = structure.openFiles ?? [];
  const semiOpenWhite = structure.semiOpenFiles.white ?? [];
  const semiOpenBlack = structure.semiOpenFiles.black ?? [];
  const passedPawns =
    structure.passedPawns.white.length + structure.passedPawns.black.length;
  const isolatedPawns =
    structure.isolatedPawns.white.length + structure.isolatedPawns.black.length;
  const doubledPawns =
    structure.doubledPawns.white.length + structure.doubledPawns.black.length;
  const weakSquares =
    structure.weakSquares.white.length + structure.weakSquares.black.length;
  const outposts =
    structure.knightOutposts.white.length +
    structure.knightOutposts.black.length;
  const forcingDensity = Math.min(
    100,
    Math.round(
      openFiles.length * 8 + weakSquares * 4 + passedPawns * 6 + outposts * 5,
    ),
  );
  const result: Omit<PositionDNA, "signature"> = {
    fen,
    phase: phase(board),
    material: materialSignature(board),
    pawnFilesWhite: pawnFiles(board, "P"),
    pawnFilesBlack: pawnFiles(board, "p"),
    openFiles,
    semiOpenWhite,
    semiOpenBlack,
    kingZones: `${kingZone(board, "K")}|${kingZone(board, "k")}`,
    structure: structure.family,
    passedPawns,
    isolatedPawns,
    doubledPawns,
    weakSquares,
    outposts,
    forcingDensity,
  };
  return {
    ...result,
    signature: [
      result.phase,
      result.structure,
      result.material,
      result.pawnFilesWhite,
      result.pawnFilesBlack,
      result.kingZones,
      result.openFiles.join(""),
    ].join("|"),
  };
}

function jaccard(a: string[], b: string[]): number {
  const left = new Set(a);
  const right = new Set(b);
  const union = new Set([...left, ...right]);
  if (!union.size) return 1;
  return (
    [...union].filter((item) => left.has(item) && right.has(item)).length /
    union.size
  );
}

export function positionDnaSimilarity(
  a: PositionDNA,
  b: PositionDNA,
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  if (a.phase === b.phase) {
    score += 12;
    reasons.push(`same ${a.phase} phase`);
  }
  if (a.structure === b.structure) {
    score += 20;
    reasons.push(`${a.structure} structure`);
  }
  if (a.material === b.material) {
    score += 16;
    reasons.push("same material balance");
  }
  if (a.pawnFilesWhite === b.pawnFilesWhite) {
    score += 12;
    reasons.push("same White pawn-file skeleton");
  }
  if (a.pawnFilesBlack === b.pawnFilesBlack) {
    score += 12;
    reasons.push("same Black pawn-file skeleton");
  }
  if (a.kingZones === b.kingZones) {
    score += 8;
    reasons.push("same king zones");
  }
  score += Math.round(jaccard(a.openFiles, b.openFiles) * 10);
  const featureGap =
    Math.abs(a.passedPawns - b.passedPawns) +
    Math.abs(a.isolatedPawns - b.isolatedPawns) +
    Math.abs(a.outposts - b.outposts);
  score += Math.max(0, 10 - featureGap * 2);
  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export function searchPersonalPositions(
  items: StoredMistake[],
  filters: PositionSearchFilters,
  referenceFen?: string | null,
  limit = 24,
): PositionSearchResult[] {
  const query = filters.query?.trim().toLowerCase() ?? "";
  const reference = referenceFen ? buildPositionDNA(referenceFen) : null;
  return items
    .filter(
      (item) =>
        !filters.opening ||
        filters.opening === "any" ||
        item.openingSlug === filters.opening,
    )
    .filter(
      (item) =>
        !filters.pattern ||
        filters.pattern === "any" ||
        item.pattern === filters.pattern,
    )
    .filter((item) => item.lossCp >= (filters.minimumLossCp ?? 0))
    .map((item) => ({ item, dna: buildPositionDNA(item.fen) }))
    .filter(
      ({ dna }) =>
        !filters.phase ||
        filters.phase === "any" ||
        dna.phase === filters.phase,
    )
    .filter(
      ({ item, dna }) =>
        !query ||
        [
          item.patternLabel,
          item.openingName ?? "",
          item.explanation,
          dna.structure,
          dna.phase,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
    )
    .map(({ item, dna }) => {
      const similar = reference
        ? positionDnaSimilarity(reference, dna)
        : {
            score: Math.min(
              100,
              Math.round(item.lossCp / 4) + item.occurrences * 6,
            ),
            reasons: [],
          };
      return { item, dna, score: similar.score, reasons: similar.reasons };
    })
    .sort(
      (a, b) => b.score - a.score || b.item.occurrences - a.item.occurrences,
    )
    .slice(0, limit);
}
