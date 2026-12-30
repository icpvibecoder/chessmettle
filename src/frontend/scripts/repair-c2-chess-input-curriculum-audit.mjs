#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(here, "..");
const root = path.resolve(frontend, "..", "..");
const read = (relative) => fs.readFileSync(path.join(frontend, relative), "utf8");
const exists = (relative) => fs.existsSync(path.join(frontend, relative));
const checks = [];
const add = (name, pass, detail = "") => checks.push({ name, pass: Boolean(pass), detail });

const validation = read("src/lib/chess/fen-validation.ts");
const controller = read("src/lib/chess/game-controller.ts");
const types = read("src/lib/chess/types.ts");
const hook = read("src/hooks/use-chess-game.ts");
const engine = read("src/lib/phase45/engine-profiles.ts");
const trainer = read("src/lib/training/trainer-integrity.ts");
const positionTrainer = read("src/components/training/PositionTrainer.tsx");
const analysis = read("src/lib/chess/analysis.ts");
const toolPage = read("src/pages/ToolDetailPage.tsx");
const status = read("src/components/chess/GameStatusBar.tsx");
const controls = read("src/components/chess/GameControls.tsx");
const play = read("src/pages/PlayComputerPage.tsx");
const reference = read("src/pages/ReferenceExplorerPage.tsx");
const referencePanel = read("src/components/corpus/ReferencePositionPanel.tsx");
const puzzles = read("src/data/puzzles.ts");
const endgames = read("src/data/endgames.ts");
const test = read("src/__tests__/repair-c2-chess-input-curriculum.test.ts");

add("shared strict FEN validator exists", exists("src/lib/chess/fen-validation.ts") && validation.includes("validateStrictFen") && validation.includes("Kings may not occupy adjacent squares") && validation.includes("side that just moved"));
add("strict validator checks castling/en-passant/material invariants", validation.includes("validateCastling") && validation.includes("validateEnPassant") && validation.includes("more than eight pawns") && validation.includes("first or eighth rank"));
add("player FEN loading uses shared strict validation", hook.includes("validateStrictFen(fen)"));
add("engine profile FEN ingress uses shared strict validation", engine.includes("requireStrictFen(fen)"));
add("training task ingress uses shared strict validation", trainer.includes("requireStrictFen(fen)"));
add("trainer supports verified equivalent solution variants", trainer.includes("validateTrainingLines") && positionTrainer.includes("alternativeSolutions") && positionTrainer.includes("candidateLineIndices") && positionTrainer.includes("solutionLines[index]?.[step]"));
add("PGN FEN header ingress uses shared strict validation", analysis.includes("requireStrictFen"));
add("FEN tools use the shared strict validator", toolPage.includes("return validateStrictFen(value).errors") && (toolPage.match(/requireStrictFen/g) ?? []).length >= 6);
add("reference corpus searches validate positions before hashing/querying", reference.includes("requireStrictFen(fen)") && referencePanel.includes("requireStrictFen(fen)"));
add("king capture cannot be generated as a legal move", controller.includes('board[move.to]?.type === "k"'));
add("same-complex bishop dead positions ignore ownership", controller.includes("Any number of bishops confined to one colour complex") && controller.includes("nonKings.every(({ piece }) => piece.type === \"b\")"));
add("draw state carries typed reasons and claimability", types.includes("DrawClaimReason") && types.includes("fivefold-repetition") && types.includes("seventy-five-move") && types.includes("claimed-threefold"));
add("threefold/fifty are claims while fivefold/75 are automatic", controller.includes('positionCounts[key] >= 3') && controller.includes('positionCounts[key] >= 5') && controller.includes('halfmoveClock >= 100') && controller.includes('halfmoveClock >= 150') && controller.includes("export function claimDraw"));
add("draw UI distinguishes terminal reasons", status.includes("deadPosition") && status.includes("fivefold") && status.includes("seventyFive") && status.includes("claimedThreefold") && status.includes("claimedFifty"));
add("play surface exposes draw claim action only to player to move", controls.includes("onClaimDraw") && play.includes("game.isPlayerTurn") && play.includes("game.claimDraw"));
add("computer claims an available draw rather than searching another move", hook.includes("The computer takes a valid") && hook.includes("claimGameDraw(current)"));
add("audited opening seed now grades Nxe5", puzzles.includes('id: "loose-center-01"') && puzzles.includes('solution: ["f3e5"]') && puzzles.includes("Nxe5"));
add("Lucena fixture is a real bridge-building structure", endgames.includes('fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1"') && endgames.includes('["c1c8", "d8e7", "c8c4"]'));
add("Philidor fixture uses the defensive third-rank structure", endgames.includes('fen: "8/4k3/r7/4PK2/8/8/8/4R3 b - - 0 1"') && endgames.includes('solution: ["a6c6"]'));
add("rook-pawn exercise now includes the opposing rook", endgames.includes('fen: "r7/5pk1/6p1/8/4P3/6P1/5PK1/3R4 w - - 0 1"'));
add("C2 adversarial regression suite is present", test.includes("Repair C2 — strict chess input integrity") && test.includes("captures the opposing king") && test.includes("same-complex bishops") && test.includes("Lucena") && test.includes("Philidor"));
add("C2 executable runtime probe is present", exists("scripts/repair-c2-runtime-probes.cjs"));

const report = {
  schema: "chessmettle.repair-c2.source-audit.v1",
  generatedAt: new Date().toISOString(),
  phase: "C2 — Chess Input & Curriculum Integrity",
  checks,
  passed: checks.filter((item) => item.pass).length,
  total: checks.length,
  pass: checks.every((item) => item.pass),
};
fs.writeFileSync(path.join(root, "CHESSMETTLE_REPAIR_C2_SOURCE_AUDIT.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
if (!report.pass) process.exit(1);
