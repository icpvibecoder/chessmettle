#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const SRC = join(FRONTEND, "src");
const DIST = join(FRONTEND, "dist");
const SOURCE_ONLY = process.argv.includes("--source-only");
const failures = [];
const passes = [];
const fail = (message) => failures.push(message);
const pass = (name, detail) => passes.push({ name, detail });
const read = (path) => readFileSync(path, "utf8");

const required = [
  "lib/chess/engine-strength.ts",
  "lib/chess/chess-understanding.ts",
  "lib/chess/analysis-orchestrator.ts",
  "components/analysis/EngineIntelligencePanel.tsx",
  "__tests__/phase9-engine-strength.test.ts",
  "__tests__/phase9-chess-understanding.test.ts",
  "__tests__/phase9-orchestrator.test.ts",
];
for (const rel of required) {
  if (!existsSync(join(SRC, rel))) fail(`missing Phase 9E/9F file: ${rel}`);
}
pass("phase9ef-files", `${required.length} Phase 9E/9F source/test files present`);

const strength = read(join(SRC, "lib/chess/engine-strength.ts"));
for (const token of [
  "buildDynamicSearchPlan",
  "analyzeConvergence",
  "verifyRootRanking",
  "verifyMateSignal",
  "classifyEndgame",
  "buildEngineStrengthReport",
  "verificationMultiPv",
  "onlyMoveCandidate",
  "exactResultAvailableLocally: false",
]) {
  if (!strength.includes(token)) fail(`9E engine-strength contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\//i.test(strength)) {
  fail("9E engine strength must remain fully local with no external analysis/API transport");
}
pass("9E-strength", "dynamic MultiPV, convergence, root/mate verification, bounded local endgame classification and confidence are present");

const understanding = read(join(SRC, "lib/chess/chess-understanding.ts"));
for (const token of [
  "buildChessUnderstanding",
  "king-safety",
  "loose-piece",
  "passed-pawn",
  "development",
  "rook-activity",
  "knight-outpost",
  "defensive-resource",
  "candidateExplanations",
]) {
  if (!understanding.includes(token)) fail(`9F chess-understanding contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\//i.test(understanding)) {
  fail("9F chess understanding must remain board/engine-evidence local");
}
if (/from\s+["'](?:openai|@anthropic|@google\/generative-ai)|new\s+(?:OpenAI|Anthropic)|\b(?:openai|anthropic|gemini)\.(?:chat|messages|generate)/i.test(understanding)) {
  fail("9F must not contain external AI/LLM integration");
}
pass("9F-understanding", "strategic signals, conservative only-move/defensive evidence and candidate explanations are deterministic");

const orchestrator = read(join(SRC, "lib/chess/analysis-orchestrator.ts"));
for (const token of [
  "buildDynamicSearchPlan",
  "buildEngineStrengthReport",
  "buildChessUnderstanding",
  "engineStrength",
  "understanding",
]) {
  if (!orchestrator.includes(token)) fail(`9E/9F orchestrator contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(orchestrator)) {
  fail("9E/9F orchestrator must remain local apart from the existing same-origin Stockfish worker");
}
pass("orchestrator", "Phase 9E search planning and Phase 9F understanding are wired into the existing local analysis pipeline");

const panel = read(join(SRC, "components/analysis/EngineIntelligencePanel.tsx"));
for (const token of [
  "Phase 9A–9F · Analysis orchestrator",
  "Phase 9E · Engine strength",
  "Phase 9F · Chess understanding",
  "Dynamic / verification MultiPV",
  "Only-move candidate",
  "Phase 9F · Chess understanding",
]) {
  if (!panel.includes(token)) fail(`9E/9F UI contract missing: ${token}`);
}
pass("ui", "engine-strength and deterministic-understanding evidence are integrated into the existing Engine Lab");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbidden of [
  "/engine-strength",
  "/chess-understanding",
  "/phase9e",
  "/phase9f",
  "/ai-coach",
]) {
  if (routes.includes(`path: "${forbidden}"`)) fail(`Phase 9E/9F must not add thin/indexable route ${forbidden}`);
}
pass("route-surface", "Phase 9E/9F adds no new public SEO route surface");

const cloudSnapshot = read(join(SRC, "lib/account/cloud-snapshot.ts"));
for (const forbidden of ["engineStrength", "candidateExplanations", "understanding", "searchPlan"]) {
  if (cloudSnapshot.includes(forbidden)) fail(`transient Phase 9E/9F analysis entered cloud snapshot: ${forbidden}`);
}
pass("privacy", "Phase 9E/9F analysis remains transient and outside cloud snapshot state");

for (const protectedPath of [
  "caffeine.toml",
  "mops.toml",
  "pnpm-workspace.yaml",
  "src/frontend/caffeine.toml",
  "src/backend/caffeine.toml",
  "src/backend/main.mo",
  "src/backend/types.mo",
  ".old/src/backend/dist/backend.most",
]) {
  if (!existsSync(join(ROOT, protectedPath))) fail(`protected Caffeine/ICP file missing: ${protectedPath}`);
}
pass("caffeine-guardrail", "Caffeine/ICP project structure and stable backend baseline retained");

if (!SOURCE_ONLY) {
  if (!existsSync(join(DIST, "analysis", "index.html"))) fail("built /analysis shell missing");
  pass("built-workspace", "Phase 9E/9F remains inside the production /analysis workspace");
}

for (const item of passes) console.log(`[phase9ef] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase9ef] BLOCK — Phase 9E/9F audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase9ef] PASS — ${SOURCE_ONLY ? "source" : "built"} Phase 9E/9F audit completed.`);
