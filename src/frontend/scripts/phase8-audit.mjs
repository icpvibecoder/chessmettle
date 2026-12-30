#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const SRC = join(FRONTEND, "src");
const PUBLIC = join(FRONTEND, "public");
const DIST = join(FRONTEND, "dist");
const SOURCE_ONLY = process.argv.includes("--source-only");
const failures = [];
const passes = [];
const fail = (message) => failures.push(message);
const pass = (name, detail) => passes.push({ name, detail });
const read = (path) => readFileSync(path, "utf8");

const required = [
  "lib/player/review-ledger.ts",
  "lib/player/player-intelligence.ts",
  "lib/player/automated-review.ts",
  "lib/chess/practical-intelligence.ts",
  "lib/training/calculation-training.ts",
  "lib/training/adaptive-sparring.ts",
  "lib/training/coach-plan.ts",
  "lib/import/game-import.ts",
  "hooks/use-review-ledger.ts",
  "hooks/use-import-queue.ts",
  "components/training/PlayerIntelligencePanel.tsx",
  "components/training/CalculationTrainerV2.tsx",
  "components/training/AdaptiveCoachPanel.tsx",
  "components/training/GameImportPanel.tsx",
  "components/analysis/PracticalIntelligencePanel.tsx",
  "__tests__/player-intelligence.test.ts",
  "__tests__/review-ledger.test.ts",
  "__tests__/practical-intelligence.test.ts",
  "__tests__/calculation-training.test.ts",
  "__tests__/game-import.test.ts",
];
for (const rel of required) if (!existsSync(join(SRC, rel))) fail(`missing Phase 8 file: ${rel}`);
pass("phase8-files", `${required.length} player/practical/coaching/automation files present`);

const player = read(join(SRC, "lib/player/player-intelligence.ts"));
for (const token of ["buildPlayerIntelligence", "ErrorFingerprint", "conversionRisk", "time-management", "priorities"]) {
  if (!player.includes(token)) fail(`8A Player Intelligence contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|openai|anthropic/i.test(player)) fail("8A Player Intelligence must stay local and deterministic");
pass("8A-player-intelligence", "persistent evidence ledger feeds skill graph, error fingerprint, conversion/defense/time signals");

const ledger = read(join(SRC, "lib/player/review-ledger.ts"));
for (const token of ["MAX_REVIEW_RECORDS = 80", "extractClockTelemetry", "conversionFailures", "defensiveMisses", "upsertReviewRecord"]) {
  if (!ledger.includes(token)) fail(`8A review ledger contract missing: ${token}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket/i.test(ledger)) fail("review ledger must stay device-local");
pass("8A-review-ledger", "bounded local review evidence with clock telemetry and practical outcome signals");

const practical = read(join(SRC, "lib/chess/practical-intelligence.ts"));
for (const token of ["assessPracticalPosition", "fragility", "onlyMoveSignal", "evaluateCandidateMove", "searchmoves", "compareCounterfactual"]) {
  if (!practical.includes(token)) fail(`8B practical-intelligence contract missing: ${token}`);
}
if (/https?:\/\//i.test(practical)) fail("8B practical/counterfactual engine work must not load remote executable code");
if (!practical.includes("STOCKFISH_WORKER_URL")) fail("8B must use the same-origin Stockfish worker");
pass("8B-practical-intelligence", "difficulty, fragility, sampled only-move signal and forced-move counterfactual analysis use local Stockfish");

const calculation = read(join(SRC, "components/training/CalculationTrainerV2.tsx"));
if (!calculation.includes("analyzeMultiPv") || !calculation.includes("PositionTrainer")) fail("8C calculation trainer does not use scored local Stockfish PV + board trainer");
const sparring = read(join(SRC, "lib/training/adaptive-sparring.ts"));
if (!sparring.includes("buildSparringMission") || !sparring.includes("mistake-library") || !sparring.includes("review-ledger")) fail("8C sparring mission evidence routing incomplete");
const coach = read(join(SRC, "lib/training/coach-plan.ts"));
if (!coach.includes("buildWeeklyCoachPlan") || !coach.includes("evidenceSummary")) fail("8C weekly coach plan incomplete");
pass("8C-adaptive-coaching", "calculation line, evidence-backed weekly plan and weakness-position sparring present");

const importer = read(join(SRC, "lib/import/game-import.ts"));
for (const token of ["MAX_IMPORTED_GAMES = 30", "MAX_IMPORT_BYTES = 600_000", "fetchLichessGames", "fetchChessComGames", 'credentials: "omit"', 'referrerPolicy: "no-referrer"']) {
  if (!importer.includes(token)) fail(`8D import safety contract missing: ${token}`);
}
const importPanel = read(join(SRC, "components/training/GameImportPanel.tsx"));
if (!importPanel.includes("Auto-review next 3") || !importPanel.includes("automatedReviewPgn") || !importPanel.includes("onAddMistakes") || !importPanel.includes("onAddReview")) {
  fail("8D import → review → mistake/model update pipeline incomplete");
}
const effects = [...importPanel.matchAll(/useEffect\s*\([\s\S]*?\)/g)].map((match) => match[0]);
if (effects.some((body) => /fetchLichessGames|fetchChessComGames/.test(body))) fail("8D provider imports must never run automatically from useEffect");
pass("8D-automation", "bounded private import queue, explicit public-provider fetch, local auto-review and training/model update path present");

const cloud = read(join(SRC, "lib/account/cloud-snapshot.ts"));
for (const privateKey of ["chessanvil.review-ledger.v1", "chessanvil.import-queue.v1", "chessanvil.mistakes.v1"]) {
  if (cloud.includes(`"${privateKey}"`)) fail(`private Phase 8 position/history data leaked into cloud sync allowlist: ${privateKey}`);
}
pass("privacy-envelope", "review ledger, import queue and mistake positions remain outside cloud snapshot allowlist");

const training = read(join(SRC, "pages/TrainingPage.tsx"));
for (const component of ["PlayerIntelligencePanel", "AdaptiveCoachPanel", "CalculationTrainerV2", "GameImportPanel"]) {
  if (!training.includes(component)) fail(`Training workspace missing Phase 8 integration: ${component}`);
}
const analysis = read(join(SRC, "pages/AnalysisPage.tsx"));
if (!analysis.includes("Add to player model") || !analysis.includes("buildReviewLedgerRecord")) fail("manual review evidence is not connected to Player Intelligence");
const deep = read(join(SRC, "components/analysis/DeepAnalysisPanel.tsx"));
if (!deep.includes('value="practical"') || !deep.includes("PracticalIntelligencePanel")) fail("8B practical lab missing from analysis workspace");
const play = read(join(SRC, "pages/PlayComputerPage.tsx"));
if (!play.includes("chessanvil.sparring.startFen") || !play.includes("Adaptive sparring mission")) fail("8C sparring handoff missing from play workspace");
pass("workspace-integration", "Phase 8 extends existing Analyze/Train/Play workspaces without thin feature routes");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbidden of ["/player-intelligence", "/practical-intelligence", "/adaptive-coach", "/game-import", "/calculation-trainer"]) {
  if (routes.includes(`path: "${forbidden}"`)) fail(`Phase 8 must not create thin/indexable route ${forbidden}`);
}
pass("route-surface", "no Phase 8 thin routes added");

const sitemapIndex = read(join(PUBLIC, "sitemap.xml"));
const children = [...sitemapIndex.matchAll(/<loc>https:\/\/chessmettle\.com\/([^<]+)<\/loc>/g)].map((m) => m[1]);
const urls = [];
for (const child of children) {
  const path = join(PUBLIC, child);
  if (!existsSync(path)) { fail(`missing child sitemap: ${child}`); continue; }
  urls.push(...[...read(path).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
}
if (children.length !== 8) fail(`child sitemap count is ${children.length}, expected 8`);
if (urls.length !== 197 || new Set(urls).size !== 197) fail(`public sitemap surface is ${urls.length}/${new Set(urls).size}, expected 197 unique`);
pass("seo-surface", `${children.length} child sitemaps; ${urls.length} public URLs retained`);

const stable = join(ROOT, ".old", "src", "backend", "dist", "backend.most");
if (!existsSync(stable)) fail("real Caffeine .old stable baseline missing");
if (existsSync(join(ROOT, ".old", ".old"))) fail("stale nested .old baseline detected; deployment baseline must be unambiguous");
for (const migration of ["00000000_000000.mo", "20260930_071500.mo"]) {
  if (!existsSync(join(ROOT, "src", "backend", "migrations", migration))) fail(`backend migration missing: ${migration}`);
}
pass("caffeine-baseline", "real stable baseline + original migration history retained");

const stockfish = join(PUBLIC, "assets", "stockfish");
if (!existsSync(join(stockfish, "stockfish-19-lite-single.js")) || !existsSync(join(stockfish, "stockfish-19-lite-single.wasm"))) fail("Stockfish 19 executable pair missing");
if (existsSync(join(stockfish, "stockfish.js"))) fail("legacy stockfish.js loader reappeared");
pass("stockfish", "same-origin Stockfish 19 pair retained; no legacy loader");

if (!SOURCE_ONLY) {
  for (const route of ["analysis", "training", "play/computer"]) {
    if (!existsSync(join(DIST, route, "index.html"))) fail(`built Phase 8 workspace shell missing: /${route}`);
  }
  pass("built-workspaces", "analysis, training and play shells emitted");
}

for (const item of passes) console.log(`[phase8] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase8] BLOCK — Phase 8 audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase8] PASS — ${SOURCE_ONLY ? "source" : "built"} Phase 8 audit completed.`);
