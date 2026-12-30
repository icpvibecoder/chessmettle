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
  "lib/training/meta-coach.ts",
  "components/training/MetaCoachPanel.tsx",
  "__tests__/meta-coach.test.ts",
];
for (const rel of required) if (!existsSync(join(SRC, rel))) fail(`missing Phase 33 file: ${rel}`);
pass("phase33-files", `${required.length} Meta-Coach source/test files present`);

const contracts = [
  ["lib/training/meta-coach.ts", [
    "buildMetaCoach", "DiagnosticExercise", "CausalHypothesis", "CurriculumScenario",
    "learningDebt", "expectedCascade", "uncertaintyMap", "masteryStability", "generalization",
    "rootCauseCandidates", "strategySwitches", "selfAudit", "compareTrainingScenarios",
    "readPolicyHistory", "persistPolicy", "buildMicroSkillMap", "halfLifeDays", "confidenceChallenges", "escalation", "sessionDesign", "goalOptimization", "antiOvertraining", "diversityFloor", "pathAdjustments", "conceptDifficulty", "failureConditions", "compoundWeaknesses", "habits", "regressionWarnings", "robustnessTests",
  ]],
  ["components/training/MetaCoachPanel.tsx", [
    "Learning optimization engine", "Active learning", "Root-cause hypotheses",
    "Curriculum simulation", "Teaching policy", "Self-audit",
  ]],
];
for (const [rel, tokens] of contracts) {
  const body = read(join(SRC, rel));
  for (const token of tokens) if (!body.includes(token)) fail(`${rel} missing contract token: ${token}`);
}
pass("phase33-contracts", "optimization, active-learning, causal, policy, uncertainty, maintenance and self-audit contracts present");

const training = read(join(SRC, "pages/TrainingPage.tsx"));
for (const token of ["MetaCoachPanel", "buildMetaCoach", "metaCoach"]) if (!training.includes(token)) fail(`TrainingPage missing Meta-Coach wiring: ${token}`);
pass("private-workspace-wiring", "Phase 33 is integrated into the existing /training workspace");

for (const rel of required.filter((x) => !x.startsWith("__tests__"))) {
  const body = read(join(SRC, rel));
  if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(body)) fail(`network transport introduced: ${rel}`);
  if (/from\s+["'](?:openai|@anthropic|@google\/generative-ai)|new\s+(?:OpenAI|Anthropic)|\b(?:openai|anthropic|gemini)\.(?:chat|messages|generate)/i.test(body)) fail(`AI/LLM integration introduced: ${rel}`);
}
pass("no-ai-no-api", "Phase 33 adds no AI SDK, remote API, fetch, XHR or WebSocket path");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbidden of ["/meta-coach", "/phase33", "/learning-policy", "/curriculum-simulator"]) if (routes.includes(`path: "${forbidden}"`)) fail(`must not add public route ${forbidden}`);
pass("route-surface", "no new Phase 33 public/indexable route was added");

const snapshot = read(join(SRC, "lib/account/cloud-snapshot.ts"));
for (const forbidden of ["metaCoach", "learningPolicy", "uncertaintyMap", "causalHypothesis", "curriculumScenario"]) if (snapshot.includes(forbidden)) fail(`derived Meta-Coach state entered cloud snapshot: ${forbidden}`);
pass("privacy", "derived Meta-Coach state remains local and outside cloud snapshots");

const dependencies = [
  "lib/player/universal-evidence-graph.ts",
  "lib/player/capability-model-v2.ts",
  "lib/player/chess-mri.ts",
  "lib/training/evidence-ledger.ts",
  "lib/training/retention-engine.ts",
  "lib/training/calculation-profiler.ts",
  "lib/training/adversarial-sparring-v2.ts",
  "lib/player/personal-chess-graph.ts",
  "lib/chess/structural-position-engine.ts",
  "lib/chess/move-lab.ts",
  "lib/chess/conversion-defense-lab.ts",
];
for (const rel of dependencies) if (!existsSync(join(SRC, rel))) fail(`required Phase 13-27 dependency missing: ${rel}`);
pass("extension-not-replacement", "Phase 33 consumes existing evidence/capability/training systems rather than replacing them");

for (const rel of ["caffeine.toml", "mops.toml", "pnpm-workspace.yaml", "package.json", "pnpm-lock.yaml", "src/frontend/caffeine.toml", "src/frontend/package.json", "src/backend/caffeine.toml", "src/backend/main.mo", "src/backend/types.mo"]) if (!existsSync(join(ROOT, rel))) fail(`protected project file missing: ${rel}`);
pass("caffeine-guardrail", "protected Caffeine/ICP structure remains present");

if (!SOURCE_ONLY) {
  if (!existsSync(join(DIST, "training", "index.html"))) fail("built /training shell missing");
  pass("built-workspace", "Phase 33 remains in the existing private training shell");
}

for (const item of passes) console.log(`[phase33] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase33] BLOCK — audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase33] PASS — ${SOURCE_ONLY ? "source" : "built"} audit completed.`);
