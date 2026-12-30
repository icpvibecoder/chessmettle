import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(root, "../..");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail });
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const squashCode = (value) => value.replace(/\s+/g, "");
const hasCode = (source, snippet) => squashCode(source).includes(squashCode(snippet));

const controller = read("src/lib/chess/game-controller.ts");
const stockfish = read("src/lib/chess/stockfish-adapter.ts");
const review = read("src/lib/chess/game-review.ts");
const analysisPage = read("src/pages/AnalysisPage.tsx");
const importPanel = read("src/components/training/GameImportPanel.tsx");
const ledger = read("src/lib/player/review-ledger.ts");
const openings = read("src/lib/chess/opening-recognition.ts");
const puzzles = read("src/data/puzzles.ts");
const endgames = read("src/data/endgames.ts");
const tactics = read("src/data/tactics.ts");
const intelligence = read("src/lib/player/player-intelligence.ts");
const intelligencePanel = read("src/components/training/PlayerIntelligencePanel.tsx");
const mistakes = read("src/lib/training/mistake-library.ts");
const chessMri = read("src/lib/player/chess-mri.ts");
const metaCoach = read("src/lib/training/meta-coach.ts");
const playerRepresentation = read("src/lib/player/player-representation-model.ts");
const playerOs = read("src/lib/training/player-os.ts");
const closedLoopPanel = read("src/components/training/ClosedLoopImprovementPanel.tsx");
const testPath = resolve(root, "src/__tests__/repair-r1-chess-truth.test.ts");
const oldBaseline = resolve(repoRoot, ".old/src/backend/dist/backend.most");

check(
  "terminal mate evaluation is non-neutral",
  stockfish.includes("TERMINAL_MATE_CP") &&
    stockfish.includes("mateIn: -1") &&
    stockfish.includes("terminalEvaluation(request.fen"),
);
check(
  "repetition uses effective legal en-passant",
  controller.includes("hasLegalEnPassant") && controller.includes("export function repetitionKey"),
);
check(
  "dead positions and FIDE draw thresholds are separated",
  controller.includes("isDeadPosition(parsed.board)") && controller.includes("parsed.halfmoveClock >= 150") && controller.includes('drawClaims.push("fifty-move")'),
);
check(
  "claimable 50-move and threefold conditions do not auto-end before automatic thresholds",
  controller.includes('positionCounts[key] >= 5') && controller.includes('halfmoveClock >= 150') && controller.includes("export function claimDraw"),
);
check(
  "game review supports player-side scope",
  review.includes("playerColor?: Color") && review.includes("moves.filter((move) => move.mover === playerColor)"),
);
check(
  "analysis personal summary is selected-side only",
  analysisPage.includes("personalReview") &&
    analysisPage.includes("buildGameReview(analysis, reviewColor)") &&
    analysisPage.includes("personalReview.insights.filter"),
);
check(
  "import review filters selected player",
  importPanel.includes("buildGameReview(result.analysis, playerColor)") && importPanel.includes("summary: personalSummary"),
);
check(
  "ledger recomputes player-only summary",
  ledger.includes("buildGameReview(input.analysis, input.playerColor)") &&
    ledger.includes("extractClockTelemetry(input.pgn, personalSummary, input.playerColor)"),
);
check(
  "coaching evidence stores are versioned past contaminated v1",
  mistakes.includes('MISTAKE_LIBRARY_KEY = "chessanvil.mistakes.v2"') &&
    ledger.includes('REVIEW_LEDGER_KEY = "chessanvil.review-ledger.v2"'),
);
check(
  "opening recognition rejects ambiguous families",
  openings.includes("familySlugs.size !== 1") && openings.includes("return null"),
);
for (const bad of ["center-fork-01", "pin-the-knight-01", "rook-file-01"]) {
  check(`unsound seed removed: ${bad}`, !puzzles.includes(`id: "${bad}"`));
}
check(
  "queen-vs-king teaching FEN corrected",
  endgames.includes('fen: "8/8/8/4k3/8/8/Q3K3/8 w - - 0 1"'),
);
check(
  "fork illustration corrected",
  tactics.includes('exampleFen: "1k6/2r5/5q2/3N4/8/8/8/4K3 w - - 0 1"'),
);
check(
  "empty skill scores are null",
  intelligence.includes("score: number | null") && intelligence.includes("score: evidence > 0 ? clampScore(base) : null"),
);
check(
  "empty mastery is null",
  intelligence.includes("mastery: number | null") && intelligence.includes(": null;"),
);
check(
  "player intelligence UI suppresses unmeasured numbers",
  intelligencePanel.includes('model.mastery ?? "—"') && intelligencePanel.includes('skill.score ?? "—"'),
);
check(
  "Chess MRI excludes zero-evidence capability scores",
  hasCode(chessMri, "filter((group) => groupEvidence(group) > 0).map"),
);
check(
  "Meta-Coach excludes zero-evidence capability scores",
  hasCode(metaCoach, "filter((group) => groupEvidence(group) > 0).map"),
);
check(
  "unified player representation excludes zero-evidence estimates",
  playerRepresentation.includes(").filter((item) => item.evidence > 0);"),
);
check(
  "PlayerOS does not surface zero-evidence dimensions",
  hasCode(playerOs, "].filter((item) => item.evidence > 0).sort"),
);
check(
  "closed-loop UI suppresses zero-evidence capability and calculation numbers",
  hasCode(closedLoopPanel, 'props.calculation.evidence > 0 ? props.calculation.primaryFailure : "Not measured yet"') &&
    hasCode(closedLoopPanel, 'children.some((child) => child.evidence > 0)'),
);
check("behavioral regression suite exists", existsSync(testPath));
if (existsSync(testPath)) {
  const regression = readFileSync(testPath, "utf8");
  check("regression covers terminal mate/stalemate", regression.includes("terminal checkmate") && regression.includes("stalemate"));
  check("regression covers effective en-passant repetition", regression.includes("normalizes uncapturable en-passant") && regression.includes("const pinned =") && regression.includes("const capturable ="));
  check("regression covers claimable/automatic draw thresholds", regression.includes("50-move") && regression.includes("75-move"));
  check("regression covers selected-player evidence isolation", regression.includes("selected side only") && regression.includes("record.qualityCounts.blunder"));
  check("regression covers opening ambiguity", regression.includes("ambiguous opening prefixes"));
}
check("Phase 5 corpus/product audit retained", existsSync(resolve(root, "scripts/corpus-reference-phase5-audit.mjs")));
check("real .old backend baseline retained", existsSync(oldBaseline));
if (existsSync(oldBaseline)) {
  const actual = sha256(oldBaseline);
  const expected = "642f2c61bd6706130974fbd396650abd8e467291bcd7c7ae7e87ca251d859f9d";
  check(".old backend baseline hash unchanged", actual === expected, actual);
}

const passed = checks.filter((item) => item.ok).length;
const failed = checks.length - passed;
for (const item of checks) {
  console.log(`${item.ok ? "PASS" : "BLOCK"}  ${item.name}${item.detail ? ` — ${item.detail}` : ""}`);
}
console.log(`\nRepair R1 chess-truth audit: ${passed}/${checks.length} PASS`);
if (failed) process.exit(1);
