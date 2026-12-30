#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const manifestPath = join(FRONTEND, "src", "data", "corpus", "phase48a-corpus-manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const failures = [];
const passes = [];
const fail = (message) => failures.push(message);
const pass = (message) => passes.push(message);

if (manifest.phase !== "48A") fail("manifest phase must be 48A");
if (manifest.capacity?.initialReferenceGames < 10_000_000) fail("initial target must support at least 10M games");
for (const target of [25_000_000, 50_000_000, 100_000_000]) {
  if (!manifest.capacity?.growthTargets?.includes(target)) fail(`growth target missing: ${target}`);
}
if (manifest.capacity?.bulkDataBundledWithApplication !== false) fail("bulkDataBundledWithApplication must be false");
else pass("bulk corpus explicitly excluded from application package");

if ((manifest.shards ?? []).length !== 0) fail("Phase 48A must not ingest/bundle corpus shards");
else pass("zero bulk shards in Phase 48A");
if ((manifest.ingestionRuns ?? []).length !== 0) fail("Phase 48A must not claim ingestion runs");
else pass("zero ingestion runs claimed");

const requiredApproved = new Set(["lichess-standard-games", "lichess-puzzles", "lichess-evaluations"]);
const approved = new Set();
for (const source of manifest.sources ?? []) {
  for (const key of ["sourceId", "source", "sourceUrl", "datasetKind", "license", "notes"]) {
    if (source[key] === undefined || source[key] === null || source[key] === "") fail(`${source.sourceId ?? "source"}: missing ${key}`);
  }
  if (!/^https:\/\//.test(source.sourceUrl ?? "")) fail(`${source.sourceId}: sourceUrl must be https`);
  const license = source.license ?? {};
  if (!/^https:\/\//.test(license.licenseUrl ?? "")) fail(`${source.sourceId}: licenseUrl must be https`);
  if (source.enabledForIngestion) {
    if (license.approval !== "APPROVED") fail(`${source.sourceId}: enabled source lacks APPROVED license`);
    if (!license.redistributionAllowed || !license.commercialUseAllowed || license.isolationRequired) fail(`${source.sourceId}: enabled source has incompatible rights flags`);
    if (license.id !== "cc0-1.0") fail(`${source.sourceId}: Phase48A approved source must be declared CC0`);
    approved.add(source.sourceId);
  }
}
for (const id of requiredApproved) if (!approved.has(id)) fail(`approved source missing: ${id}`);
if (approved.size !== requiredApproved.size) fail(`unexpected ingestion-enabled source(s): ${[...approved].filter((id) => !requiredApproved.has(id)).join(", ")}`);
else pass("only approved Lichess standard/puzzle/evaluation source classes enabled");

const broadcast = (manifest.sources ?? []).find((source) => source.sourceId === "lichess-broadcast-isolated");
if (!broadcast || broadcast.enabledForIngestion || broadcast.license?.approval !== "ISOLATED_REVIEW_REQUIRED" || !broadcast.license?.isolationRequired) {
  fail("Lichess Broadcast must remain isolated and disabled");
} else pass("Lichess Broadcast isolated from approved corpus ingestion");

const requiredTypes = [
  "CorpusManifest", "CorpusVersion", "CorpusSource", "CorpusLicense", "CorpusShard",
  "GameRecord", "PositionRecord", "MoveStatistic", "OpeningRecord", "RatingBucket",
  "TimeControlBucket", "EvaluationRecord", "PuzzleRecord", "IngestionRun", "CorpusChecksum",
];
const typesSource = readFileSync(join(FRONTEND, "src", "corpus", "types.ts"), "utf8");
for (const name of requiredTypes) if (!new RegExp(`export interface ${name}\\b`).test(typesSource)) fail(`missing typed structure: ${name}`);
if (!failures.some((f) => f.startsWith("missing typed structure"))) pass("required typed corpus structures present");

for (const field of [
  "sourceId", "sourceGameId", "license", "whiteRating", "blackRating", "result", "date", "timeControl", "ECO", "opening", "variation", "moves", "positionHashes", "termination", "corpusVersion",
]) if (!new RegExp(`\\b${field}[?:]`).test(typesSource)) fail(`GameRecord field missing: ${field}`);
for (const field of [
  "positionHash", "normalizedFEN", "games", "whiteWins", "draws", "blackWins", "nextMoves", "ratingBuckets", "timeControlBuckets", "yearBuckets", "opening", "ECO",
]) if (!new RegExp(`\\b${field}[?:]`).test(typesSource)) fail(`PositionRecord field missing: ${field}`);
pass("game and position record field contracts checked");

// Reject common bulk corpus formats and suspiciously large files anywhere in source.
const forbiddenExt = new Set([".pgn", ".zst", ".parquet", ".binpack", ".nnuepack", ".bz2", ".xz"]);
const ignoredDirs = new Set(["node_modules", "dist", ".git"]);
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (ignoredDirs.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path);
    else {
      const rel = relative(ROOT, path);
      if (forbiddenExt.has(extname(name).toLowerCase())) fail(`bulk corpus-like file bundled: ${rel}`);
      if (st.size > 25 * 1024 * 1024) fail(`unexpected >25MB source artifact: ${rel}`);
    }
  }
};
walk(ROOT);
if (!failures.some((f) => f.includes("bulk corpus-like") || f.includes(">25MB"))) pass("no bulk corpus payload detected in application source");

for (const path of [
  join(FRONTEND, "src", "corpus", "licensing.ts"),
  join(FRONTEND, "src", "corpus", "storage.ts"),
  join(FRONTEND, "src", "pages", "DataSourcesPage.tsx"),
  join(ROOT, "docs", "phase48a", "ARCHITECTURE.md"),
]) if (!existsSync(path)) fail(`required Phase48A artifact missing: ${relative(ROOT, path)}`);
else pass(`artifact present: ${relative(ROOT, path)}`);

const report = {
  schema: 1,
  phase: "48A",
  mode: "source",
  generatedAt: new Date().toISOString(),
  counts: {
    sources: manifest.sources?.length ?? 0,
    approvedSources: approved.size,
    shards: manifest.shards?.length ?? 0,
    ingestionRuns: manifest.ingestionRuns?.length ?? 0,
  },
  passes,
  failures,
};
writeFileSync(join(ROOT, "PHASE48A_SOURCE_AUDIT.json"), JSON.stringify(report, null, 2));
for (const item of passes) console.log(`[phase48a] PASS ${item}`);
if (failures.length) {
  console.error(`[phase48a] BLOCK ${failures.length} finding(s):`);
  for (const item of failures) console.error(`  - ${item}`);
  process.exit(1);
}
console.log("[phase48a] PASS — corpus architecture/licensing source audit");
