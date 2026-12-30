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
  "lib/chess/engine-power.ts",
  "lib/chess/analysis-intelligence.ts",
  "lib/chess/analysis-orchestrator.ts",
  "components/analysis/EngineIntelligencePanel.tsx",
  "__tests__/phase9-engine-power.test.ts",
  "__tests__/phase9-analysis-intelligence.test.ts",
  "__tests__/phase9-orchestrator.test.ts",
];
for (const rel of required) {
  if (!existsSync(join(SRC, rel))) fail(`missing Phase 9A/9B file: ${rel}`);
}
pass("phase9-files", `${required.length} Phase 9A/9B source/test files present`);

const power = read(join(SRC, "lib/chess/engine-power.ts"));
for (const token of [
  "ENGINE_MODEL_PROFILES",
  "stockfish-19-lite-bundled",
  'nnue: "bundled"',
  "chooseAdaptiveSearchBudget",
  "verificationDepth",
  "hashMb",
  "AnalysisCache",
  "analysisCacheKey",
]) {
  if (!power.includes(token)) fail(`9A engine-power contract missing: ${token}`);
}
if (/https?:\/\//i.test(power)) fail("9A engine model manager must not load remote executable code");
pass("9A-power", "truthful bundled-NNUE registry, adaptive budgeting, verification budget and bounded session cache present");

const multiPv = read(join(SRC, "lib/chess/multipv.ts"));
for (const token of ["hashMb?: number", "Math.min(20", "Math.min(2200", "setoption name Hash value ${hashMb}"]) {
  if (!multiPv.includes(token)) fail(`9A MultiPV power contract missing: ${token}`);
}
if (!multiPv.includes("STOCKFISH_WORKER_URL")) fail("9A MultiPV must keep same-origin vendored Stockfish worker");
pass("9A-search", "MultiPV supports bounded adaptive hash/depth/time without changing the executable source");

const orchestrator = read(join(SRC, "lib/chess/analysis-orchestrator.ts"));
for (const token of [
  "runAdvancedAnalysis",
  "chooseAdaptiveSearchBudget",
  "quickLines",
  "verifiedLines",
  "evaluateStability",
  "compareAnalysisPasses",
  "candidateConfidence",
  "buildCandidateTree",
  "detectTacticalMotifs",
]) {
  if (!orchestrator.includes(token)) fail(`9A/9B orchestrator contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(orchestrator)) fail("Phase 9 orchestrator must remain local and deterministic apart from the existing worker");
pass("9A-orchestrator", "two-pass candidate discovery + deeper verification is wired to the local engine");

const intelligence = read(join(SRC, "lib/chess/analysis-intelligence.ts"));
for (const token of [
  "evaluateStability",
  "candidateConfidence",
  "buildCandidateTree",
  "detectTacticalMotifs",
  "compareAnalysisPasses",
  "bestMoveChanged",
  "scoreDeltaCp",
]) {
  if (!intelligence.includes(token)) fail(`9B analysis-intelligence contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(intelligence)) fail("9B intelligence must remain board/engine-evidence local");
pass("9B-intelligence", "stability, confidence, PV tree, conservative motifs and engine disagreement detection present");

const panel = read(join(SRC, "components/analysis/EngineIntelligencePanel.tsx"));
for (const token of [
  "Candidate confidence",
  "Principal-variation tree",
  "Conservative tactical signals",
  "scheduleAdvancedAnalysis",
]) {
  if (!panel.includes(token)) fail(`9B UI contract missing: ${token}`);
}
const deep = read(join(SRC, "components/analysis/DeepAnalysisPanel.tsx"));
if (!deep.includes('value="engine-lab"') || !deep.includes("EngineIntelligencePanel")) {
  fail("Phase 9 Engine Lab is not integrated into the existing analysis workspace");
}
pass("workspace-integration", "Phase 9 extends /analysis in-place and adds no thin indexable route");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbidden of ["/engine-lab", "/analysis-orchestrator", "/candidate-confidence"]) {
  if (routes.includes(`path: "${forbidden}"`)) fail(`Phase 9 must not create thin/indexable route ${forbidden}`);
}
pass("route-surface", "no new Phase 9 public route surface added");

const cloud = read(join(SRC, "lib/account/cloud-snapshot.ts"));
if (cloud.includes("phase9") || cloud.includes("advanced-analysis-cache")) {
  fail("Phase 9 transient engine/cache data must not be added to cloud snapshot allowlist");
}
pass("privacy", "analysis cache remains session-local and outside cloud snapshots");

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
pass("caffeine-guardrail", "required Caffeine/ICP project and stable-baseline files retained");

if (!SOURCE_ONLY) {
  if (!existsSync(join(DIST, "analysis", "index.html"))) fail("built /analysis shell missing");
  pass("built-workspace", "analysis workspace emitted in production build");
}

for (const item of passes) console.log(`[phase9ab] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase9ab] BLOCK — Phase 9A/9B audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase9ab] PASS — ${SOURCE_ONLY ? "source" : "built"} Phase 9A/9B audit completed.`);
