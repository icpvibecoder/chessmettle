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
const fail = (m) => failures.push(m);
const pass = (n,d) => passes.push({name:n,detail:d});
const read = (p) => readFileSync(p,"utf8");

const required = [
  "lib/training/evidence-ledger.ts",
  "lib/training/endgame-mastery.ts",
  "lib/training/calculation-profiler.ts",
  "lib/repertoire/repertoire-intelligence.ts",
  "lib/training/adversarial-sparring-v2.ts",
  "lib/training/retention-engine.ts",
  "lib/player/capability-model-v2.ts",
  "components/training/ClosedLoopImprovementPanel.tsx",
  "__tests__/phase17-18-mastery-calculation.test.ts",
  "__tests__/phase19-22-closed-loop.test.ts",
];
for (const rel of required) if (!existsSync(join(SRC, rel))) fail(`missing Phase 17-22 file: ${rel}`);
pass("phase17-22-files", `${required.length} source/test files present`);

const contracts = [
  ["lib/training/endgame-mastery.ts", ["buildEndgameMastery","knowledge-gap","recognition-gap","execution-gap","relapsing","prerequisites"]],
  ["lib/training/calculation-profiler.ts", ["CalculationTrace","candidateGeneration","opponentResourceDetection","confidenceCalibration","primaryFailure"]],
  ["lib/repertoire/repertoire-intelligence.ts", ["recall","understanding","handling","studyEfficiency","risk"]],
  ["lib/training/adversarial-sparring-v2.ts", ["grinder","defender","tactician","endgame-specialist","repertoire-punisher","swindler","SparringDimensions"]],
  ["lib/training/retention-engine.ts", ["probability","level","mastered","relapsing","retraining"]],
  ["lib/player/capability-model-v2.ts", ["Tactical ability","Calculation","Opening ability","Endgames","Practical chess","curriculum"]],
  ["lib/training/evidence-ledger.ts", ["weightedEvidence","recurrenceRate","improvementRate","high-confidence","improving","relapsing"]],
];
for (const [rel,tokens] of contracts) {
  const body = read(join(SRC, rel));
  for (const token of tokens) if (!body.includes(token)) fail(`${rel} missing contract token: ${token}`);
}
pass("closed-loop-contracts", "Phases 17-22 expose deterministic mastery, reasoning, repertoire, sparring, memory, capability and evidence contracts");

const calcTrainer = read(join(SRC,"components/training/CalculationTrainerV2.tsx"));
for (const token of ["Candidate moves","Expected opponent reply","Intended continuation","Confidence %","saveCalculationTrace"]) if (!calcTrainer.includes(token)) fail(`Phase 18 calculation capture missing: ${token}`);
const training = read(join(SRC,"pages/TrainingPage.tsx"));
for (const token of ["ClosedLoopImprovementPanel","buildEndgameMastery","buildRepertoireIntelligence","buildAdversarialSparringPlan","buildRetentionModel","buildCapabilityModel"]) if (!training.includes(token)) fail(`Phase 17-22 training wiring missing: ${token}`);
pass("training-wiring", "closed-loop outputs are consumed inside the existing private training workspace");

const phaseFiles = required.filter((r)=>!r.startsWith("__tests__")).map((r)=>join(SRC,r));
phaseFiles.push(join(SRC,"components/training/CalculationTrainerV2.tsx"));
for (const path of phaseFiles) {
  const body = read(path);
  if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(body)) fail(`network transport introduced: ${path}`);
  if (/from\s+["'](?:openai|@anthropic|@google\/generative-ai)|new\s+(?:OpenAI|Anthropic)|\b(?:openai|anthropic|gemini)\.(?:chat|messages|generate)/i.test(body)) fail(`AI/LLM integration introduced: ${path}`);
}
pass("no-ai-no-api", "Phase 17-22 adds no AI SDK, external analysis API, fetch, XHR or WebSocket path");

const routes = read(join(SRC,"routes/route-tree.tsx"));
for (const forbidden of ["/endgame-mastery","/calculation-profiler","/repertoire-intelligence","/adversarial-sparring","/retention-engine","/capability-model","/curriculum","/phase17","/phase18","/phase19","/phase20","/phase21","/phase22"]) if (routes.includes(`path: "${forbidden}"`)) fail(`must not add public route ${forbidden}`);
pass("route-surface", "no Phase 17-22 public/indexable route was added");

const snapshot = read(join(SRC,"lib/account/cloud-snapshot.ts"));
for (const forbidden of ["calculationTraces","endgameMastery","repertoireIntelligence","retentionModel","capabilityModel","personalCurriculum","evidenceLedger"]) if (snapshot.includes(forbidden)) fail(`derived private state entered cloud snapshot: ${forbidden}`);
pass("privacy", "new derived learning state is not added to cloud snapshots");

for (const rel of [
  "lib/player/personal-chess-graph.ts","lib/chess/structural-position-engine.ts","lib/chess/move-lab.ts","lib/chess/conversion-defense-lab.ts"
]) if (!existsSync(join(SRC,rel))) fail(`Phase 13-16 dependency missing: ${rel}`);
pass("phase13-16-extension", "Phase 17-22 extends rather than replaces the Phase 13-16 architecture");

for (const protectedPath of ["caffeine.toml","mops.toml","pnpm-workspace.yaml","package.json","pnpm-lock.yaml","src/frontend/caffeine.toml","src/frontend/package.json","src/backend/caffeine.toml","src/backend/main.mo","src/backend/types.mo",".old/src/backend/dist/backend.most"]) if (!existsSync(join(ROOT, protectedPath))) fail(`protected Caffeine/ICP file missing: ${protectedPath}`);
pass("caffeine-guardrail", "protected Caffeine/ICP structure and backend baseline are present");

if (!SOURCE_ONLY) {
  if (!existsSync(join(DIST,"training","index.html"))) fail("built /training shell missing");
  pass("built-workspace", "Phase 17-22 remains in existing /training shell");
}
for (const item of passes) console.log(`[phase17-22] PASS ${item.name}: ${item.detail}`);
if (failures.length) { console.error("[phase17-22] BLOCK — audit failed:"); for (const m of failures) console.error(`  - ${m}`); process.exit(1); }
console.log(`[phase17-22] PASS — ${SOURCE_ONLY ? "source" : "built"} audit completed.`);
