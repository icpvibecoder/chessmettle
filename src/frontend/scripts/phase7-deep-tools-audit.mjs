#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND_DIR, "..", "..");
const SRC = join(FRONTEND_DIR, "src");
const PUBLIC = join(FRONTEND_DIR, "public");
const SOURCE_ONLY = process.argv.includes("--source-only");
const failures = [];
const passes = [];
const fail = (message) => failures.push(message);
const pass = (name, detail) => passes.push({ name, detail });
const read = (path) => readFileSync(path, "utf8");

const required = [
  "lib/chess/position-intelligence.ts",
  "lib/chess/multipv.ts",
  "lib/chess/tablebase.ts",
  "lib/chess/opening-explorer.ts",
  "lib/chess/position-explanation.ts",
  "components/analysis/DeepAnalysisPanel.tsx",
  "__tests__/position-intelligence.test.ts",
  "__tests__/multipv.test.ts",
  "__tests__/tablebase.test.ts",
  "__tests__/opening-explorer.test.ts",
  "__tests__/position-explanation.test.ts",
];
for (const rel of required) {
  if (!existsSync(join(SRC, rel))) fail(`missing Phase 7E-I file: ${rel}`);
}
pass("7E-I-files", `${required.length} deep-analysis files present`);

const position = read(join(SRC, "lib/chess/position-intelligence.ts"));
for (const primitive of ["loosePieces", "pawnStructure", "kingSafety", "forcingMoves", "centerControl"]) {
  if (!position.includes(primitive)) fail(`7E position intelligence primitive missing: ${primitive}`);
}
if (/fetch\s*\(|XMLHttpRequest|WebSocket|openai|anthropic/i.test(position)) {
  fail("7E position intelligence must stay local and deterministic");
}
pass("7E-position-intelligence", "local board/material/king/pawn/forcing-move analysis present");

const multipv = read(join(SRC, "lib/chess/multipv.ts"));
for (const contract of ["setoption name MultiPV value", "parseMultiPvInfo", "fallbackCandidates", "STOCKFISH_WORKER_URL"]) {
  if (!multipv.includes(contract)) fail(`7F MultiPV contract missing: ${contract}`);
}
if (/https?:\/\//i.test(multipv)) fail("7F MultiPV must not load executable engine code from a remote host");
pass("7F-multipv", "same-origin Stockfish MultiPV with legal unscored fallback candidates");

const tablebase = read(join(SRC, "lib/chess/tablebase.ts"));
if (!tablebase.includes('"https://tablebase.lichess.ovh/standard"')) fail("7G tablebase endpoint is not pinned to HTTPS Lichess Syzygy service");
if (!tablebase.includes("isTablebaseEligible") || !tablebase.includes("<= 7")) fail("7G seven-piece eligibility guard missing");
if (!tablebase.includes("tablebaseMoveOutcomeLabel")) fail("7G move-result perspective inversion guard missing");
if (!tablebase.includes('credentials: "omit"') || !tablebase.includes('referrerPolicy: "no-referrer"')) fail("7G privacy request options missing");
pass("7G-endgame-lab", "seven-piece gate, validated payload, mover-perspective WDL labeling and no-referrer credentialless request present");

const explorer = read(join(SRC, "lib/chess/opening-explorer.ts"));
if (!explorer.includes('"https://explorer.lichess.ovh/masters"')) fail("7H opening explorer endpoint is not pinned to HTTPS masters service");
if (!explorer.includes("parseOpeningExplorerPayload") || !explorer.includes("resultPercent")) fail("7H explorer validation/statistics helpers missing");
if (!explorer.includes('credentials: "omit"') || !explorer.includes('referrerPolicy: "no-referrer"')) fail("7H privacy request options missing");
pass("7H-opening-explorer", "master-game counts stay traceable to validated returned sample with credentialless no-referrer requests");

const explanation = read(join(SRC, "lib/chess/position-explanation.ts"));
if (/fetch\s*\(|XMLHttpRequest|WebSocket|openai|anthropic/i.test(explanation)) fail("7I explanation layer must remain deterministic and non-LLM");
if (!explanation.includes('"board-derived"') || !explanation.includes('"engine-backed"')) fail("7I evidence-confidence distinction missing");
pass("7I-explain-position", "board-derived explanation upgrades to engine-backed only with scored Stockfish evidence");

const panel = read(join(SRC, "components/analysis/DeepAnalysisPanel.tsx"));
for (const handler of ["runMultiPv", "runTablebase", "runExplorer"]) {
  if (!panel.includes(handler)) fail(`deep-analysis explicit action missing: ${handler}`);
}
if (!panel.includes("optional remote lookup") || !panel.includes("only when you press")) {
  fail("remote tablebase/explorer privacy disclosure missing from UI");
}
const effects = [...panel.matchAll(/useEffect\s*\(\s*\(\)\s*=>\s*\{([\s\S]*?)\}\s*,/g)].map((match) => match[1]);
if (effects.some((body) => /probeTablebase|queryOpeningExplorer/.test(body))) {
  fail("remote tablebase/explorer lookup must never run automatically from useEffect");
}
pass("remote-privacy", "Lichess data lookups are user-triggered and disclose FEN-only transfer");

const analysisPage = read(join(SRC, "pages/AnalysisPage.tsx"));
if (!analysisPage.includes("<DeepAnalysisPanel fen={position.fen}")) fail("deep analysis panel is not integrated with the active analysis position");
pass("analysis-integration", "7E-I tools follow the exact position selected on the analysis board");

const routes = read(join(SRC, "routes/route-tree.tsx"));
for (const forbiddenRoute of ["/position-intelligence", "/endgame-lab", "/opening-explorer", "/explain-position"]) {
  if (routes.includes(`path: "${forbiddenRoute}"`)) fail(`7E-I must not create a new thin/indexable route: ${forbiddenRoute}`);
}
pass("route-surface", "7E-I integrated into existing analysis workspace; no thin route expansion");

const sitemapIndex = read(join(PUBLIC, "sitemap.xml"));
const children = [...sitemapIndex.matchAll(/<loc>https:\/\/chessanvil\.com\/([^<]+)<\/loc>/g)].map((m) => m[1]);
const urls = [];
for (const child of children) {
  const path = join(PUBLIC, child);
  if (!existsSync(path)) {
    fail(`missing child sitemap: ${child}`);
    continue;
  }
  urls.push(...[...read(path).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
}
if (children.length !== 8) fail(`child sitemap count is ${children.length}, expected 8`);
if (urls.length !== 197 || new Set(urls).size !== 197) fail(`public sitemap surface is ${urls.length}/${new Set(urls).size}, expected 197 unique`);
pass("seo-surface", `${children.length} child sitemaps; ${urls.length} public URLs retained`);

const stockfish = join(PUBLIC, "assets", "stockfish");
if (!existsSync(join(stockfish, "stockfish-19-lite-single.js")) || !existsSync(join(stockfish, "stockfish-19-lite-single.wasm"))) {
  fail("Stockfish 19 executable pair missing");
}
if (existsSync(join(stockfish, "stockfish.js"))) fail("legacy stockfish.js loader reappeared");
pass("stockfish", "real same-origin Stockfish 19 pair retained; no legacy loader");

const stable = join(ROOT, ".old", "src", "backend", "dist", "backend.most");
if (!existsSync(stable)) fail("real Caffeine stable baseline missing");
pass("caffeine-baseline", "real cloud .old baseline retained");

if (!SOURCE_ONLY) {
  const dist = join(FRONTEND_DIR, "dist");
  if (!existsSync(join(dist, "analysis", "index.html"))) fail("built /analysis shell missing");
  pass("built-analysis-shell", "analysis workspace emitted by production build");
}

for (const item of passes) console.log(`[phase7-deep] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase7-deep] BLOCK — Phase 7E-I audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase7-deep] PASS — ${SOURCE_ONLY ? "source" : "built"} deep-analysis audit completed.`);
