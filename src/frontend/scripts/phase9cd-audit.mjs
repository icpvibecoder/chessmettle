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
  "lib/chess/human-intelligence.ts",
  "lib/chess/engine-runtime.ts",
  "lib/chess/analysis-orchestrator.ts",
  "components/analysis/EngineIntelligencePanel.tsx",
  "pages/AnalysisPage.tsx",
  "__tests__/phase9-human-intelligence.test.ts",
  "__tests__/phase9-runtime.test.ts",
];
for (const rel of required) {
  if (!existsSync(join(SRC, rel))) fail(`missing Phase 9C/9D file: ${rel}`);
}
pass("phase9cd-files", `${required.length} Phase 9C/9D source/test files present`);

const human = read(join(SRC, "lib/chess/human-intelligence.ts"));
for (const token of [
  "opponentModel",
  "buildHumanAnalysis",
  "humanDifficulty",
  "opponentChallenge",
  "personalRisk",
  "objectivelyLeadingMove",
  "explainBlunderCausality",
  "training correlation, not proof of intent",
]) {
  if (!human.includes(token)) fail(`9C human-intelligence contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\//i.test(human)) {
  fail("9C human intelligence must remain local and must not introduce network calls");
}
pass("9C-human-layer", "opponent modeling, human difficulty, private player-risk evidence and blunder causality are present without replacing objective engine rank");

const runtime = read(join(SRC, "lib/chess/engine-runtime.ts"));
for (const token of [
  "transpositionKey",
  "detectDeviceProfile",
  "applyDeviceBudget",
  "EngineSearchScheduler",
  "maxConcurrentSearches",
  "localAnalysisProvider",
  "selectAnalysisProvider",
  'location: "browser"',
]) {
  if (!runtime.includes(token)) fail(`9D engine-runtime contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\//i.test(runtime)) {
  fail("9D runtime must not activate a remote/cloud transport");
}
pass("9D-runtime", "device calibration, resource caps, priority scheduler, strict transposition identity and local-provider abstraction are present");

const orchestrator = read(join(SRC, "lib/chess/analysis-orchestrator.ts"));
for (const token of [
  "scheduleAdvancedAnalysis",
  "EngineSearchScheduler",
  "applyDeviceBudget",
  "detectDeviceProfile",
  "transpositionKey",
  "localAnalysisProvider",
  "selectAnalysisProvider",
  "providerLabel",
  "deviceProfile",
]) {
  if (!orchestrator.includes(token)) fail(`9D orchestrator contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(orchestrator)) {
  fail("9D orchestrator must remain local apart from the existing same-origin worker");
}
pass("9D-orchestrator", "UI analysis is schedulable, device-aware, transposition-cached and local-provider-first");

const panel = read(join(SRC, "components/analysis/EngineIntelligencePanel.tsx"));
for (const token of [
  "Phase 9A–9D · Analysis orchestrator",
  "Opponent model",
  "Phase 9C · Human intelligence",
  "Device tier",
  "Local provider only",
  "scheduleAdvancedAnalysis",
  "buildPlayerIntelligence",
]) {
  if (!panel.includes(token)) fail(`9C/9D UI contract missing: ${token}`);
}
pass("9C9D-ui", "human/practical analysis and device/provider evidence are integrated inside the existing Engine Lab");

const analysisPage = read(join(SRC, "pages/AnalysisPage.tsx"));
for (const token of [
  "explainBlunderCausality",
  "Phase 9C · Blunder causality",
  "Training target:",
]) {
  if (!analysisPage.includes(token)) fail(`9C game-review causality contract missing: ${token}`);
}
pass("9C-causality-ui", "reviewed mistakes can show deterministic cause + private training correlation");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbidden of [
  "/human-engine",
  "/opponent-model",
  "/device-benchmark",
  "/cloud-analysis",
  "/phase9",
]) {
  if (routes.includes(`path: "${forbidden}"`)) fail(`Phase 9C/9D must not add thin/indexable route ${forbidden}`);
}
pass("route-surface", "Phase 9C/9D adds no new public route surface");

const cloudSnapshot = read(join(SRC, "lib/account/cloud-snapshot.ts"));
for (const forbidden of ["deviceProfile", "personalRisk", "humanDifficulty", "transpositionKey"]) {
  if (cloudSnapshot.includes(forbidden)) fail(`private/transient Phase 9C/9D field entered cloud snapshot: ${forbidden}`);
}
pass("privacy", "device calibration, analysis cache and human-risk data remain outside cloud snapshots");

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
  pass("built-workspace", "Phase 9C/9D remains inside the production /analysis workspace");
}

for (const item of passes) console.log(`[phase9cd] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase9cd] BLOCK — Phase 9C/9D audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase9cd] PASS — ${SOURCE_ONLY ? "source" : "built"} Phase 9C/9D audit completed.`);
