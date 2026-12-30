#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url));
const FRONTEND = join(SCRIPT_DIR, '..');
const ROOT = join(FRONTEND, '..', '..');
const PHASE = join(ROOT, 'training', 'phase48b');
const failures = [];
const passes = [];
const fail = (m) => failures.push(m);
const pass = (m) => passes.push(m);

for (const rel of [
  'training/phase48b/corpus-ingest.mjs',
  'training/phase48b/run.sh',
  'training/phase48b/config.example.json',
  'training/phase48b/tsconfig.rules.json',
  'training/phase48b/scripts/build-rules-runtime.mjs',
  'training/phase48b/tests/run-fixture-tests.mjs',
  'training/phase48b/fixtures/mini-standard.pgn.fixture',
  'docs/phase48b/PIPELINE.md',
  'PHASE48B_VALIDATE_USERLAND.sh',
  'PHASE48B_HANDOFF.md',
  'PHASE48B_SOURCE_VERIFICATION.md',
  'PHASE48B_STATUS.json',
  'PHASE48B_PIPELINE_ARCHITECTURE.md',
]) {
  if (!existsSync(join(ROOT, rel))) fail(`missing Phase48B artifact: ${rel}`);
  else pass(`artifact present: ${rel}`);
}

const config = JSON.parse(readFileSync(join(PHASE, 'config.example.json'), 'utf8'));
if (config.shardGames < 50000 || config.shardGames > 100000) fail('production example shardGames must be 50,000–100,000');
else pass(`production shard target=${config.shardGames}`);

const pipeline = readFileSync(join(PHASE, 'corpus-ingest.mjs'), 'utf8');
for (const token of [
  "spawn('zstd'", 'readline.createInterface', 'DatabaseSync', 'sourceGamesProcessed', 'CHECKPOINTED_PARTIAL',
  'gameHash', 'positionHash', 'ratingBucket', 'parseTimeControl', 'illegal_or_unparseable_move',
  'manifest.json', 'upload-manifest.json', 'assertExternalOutput',
]) if (!pipeline.includes(token)) fail(`pipeline capability token missing: ${token}`);
if (!failures.some((x) => x.startsWith('pipeline capability'))) pass('streaming/filtering/checkpoint/dedup/shard pipeline capabilities present');

const frontendPackage = JSON.parse(readFileSync(join(FRONTEND, 'package.json'), 'utf8'));
const normalScripts = ['build', 'dev', 'typecheck', 'test', 'check'];
for (const name of normalScripts) {
  if (String(frontendPackage.scripts?.[name] ?? '').includes('phase48b') || String(frontendPackage.scripts?.[name] ?? '').includes('corpus-ingest')) {
    fail(`normal frontend ${name} script must not run Phase48B ingestion`);
  }
}
if (!failures.some((x) => x.includes('normal frontend'))) pass('normal Caffeine/frontend build scripts do not invoke heavy ingestion');

const phase48a = JSON.parse(readFileSync(join(FRONTEND, 'src', 'data', 'corpus', 'phase48a-corpus-manifest.json'), 'utf8'));
if ((phase48a.shards ?? []).length || (phase48a.ingestionRuns ?? []).length) fail('Phase48A application manifest must remain architecture-only with zero bundled shards/runs');
else pass('Phase48A application manifest still contains zero corpus shards and ingestion runs');

const forbiddenExact = new Set(['.pgn', '.zst', '.parquet', '.binpack', '.bz2', '.xz']);
const ignored = new Set(['node_modules', 'dist', '.git', '.runtime', 'phase48a-validation-logs', 'phase48b-validation-logs']);
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (ignored.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path);
    else {
      const rel = relative(ROOT, path);
      if (forbiddenExact.has(extname(name).toLowerCase())) fail(`bulk/generated corpus extension bundled in source: ${rel}`);
      if (st.size > 25 * 1024 * 1024) fail(`unexpected >25MB source artifact: ${rel}`);
    }
  }
}
walk(ROOT);
if (!failures.some((x) => x.includes('bulk/generated') || x.includes('>25MB'))) pass('no generated corpus shards or large dataset payloads bundled into application source');

const report = { schema: 1, phase: '48B', generatedAt: new Date().toISOString(), passes, failures };
writeFileSync(join(ROOT, 'PHASE48B_SOURCE_AUDIT.json'), JSON.stringify(report, null, 2));
for (const item of passes) console.log(`[phase48b] PASS ${item}`);
if (failures.length) {
  console.error(`[phase48b] BLOCK ${failures.length} finding(s):`);
  for (const item of failures) console.error(`  - ${item}`);
  process.exit(1);
}
console.log('[phase48b] PASS — offline corpus ingestion source audit');
