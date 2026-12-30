#!/usr/bin/env node
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const PHASE = resolve(HERE, '..');
const CLI = join(PHASE, 'corpus-ingest.mjs');
const INPUT = join(PHASE, 'fixtures', 'mini-standard.pgn.fixture');
const CONFIG = join(PHASE, 'fixtures', 'fixture-config.json');

function run(args, cwd = PHASE) {
  const result = spawnSync(process.execPath, ['--no-warnings', CLI, ...args], { cwd, encoding: 'utf8' });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) throw new Error(`command failed: ${args.join(' ')}`);
}

function sh(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.stderr || result.stdout}`);
  return result.stdout;
}

function hash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const base = mkdtempSync(join(tmpdir(), 'chessanvil-phase48b-test-'));
try {
  const fullA = join(base, 'full-a');
  const fullB = join(base, 'full-b');
  const resumed = join(base, 'resumed');
  const zstOut = join(base, 'zst');
  const zstInput = join(base, 'fixture.pgn.zst');

  run(['ingest', '--input', INPUT, '--output', fullA, '--config', CONFIG, '--force-new']);
  run(['verify', '--output', fullA]);
  const manifest = JSON.parse(readFileSync(join(fullA, 'manifest.json'), 'utf8'));
  if (manifest.counters.acceptedGames !== 2) throw new Error('fixture expected 2 accepted games');
  const expectedRejects = { bot_filtered: 1, duplicate: 1, illegal_or_unparseable_move: 1 };
  for (const [key, value] of Object.entries(expectedRejects)) {
    if (manifest.counters.rejectionReasons[key] !== value) throw new Error(`fixture rejection ${key} expected ${value}`);
  }

  run(['ingest', '--input', INPUT, '--output', fullB, '--config', CONFIG, '--force-new']);
  run(['ingest', '--input', INPUT, '--output', resumed, '--config', CONFIG, '--force-new', '--max-source-games', '1']);
  const partial = JSON.parse(readFileSync(join(resumed, 'manifest.json'), 'utf8'));
  if (partial.status !== 'CHECKPOINTED_PARTIAL' || partial.source.inputChecksum !== null) throw new Error('partial checkpoint state incorrect');
  run(['ingest', '--input', INPUT, '--output', resumed, '--config', CONFIG, '--resume']);
  run(['verify', '--output', resumed]);

  for (const rel of [
    'games/games-000001.jsonl.zst',
    'positions/positions-000001.jsonl.zst',
    'openings/openings-000001.jsonl.zst',
  ]) {
    const a = hash(join(fullA, rel));
    const b = hash(join(fullB, rel));
    const c = hash(join(resumed, rel));
    if (a !== b || a !== c) throw new Error(`determinism/resume checksum mismatch for ${rel}`);
  }

  sh('zstd', ['-q', '-f', '-T1', '--check', INPUT, '-o', zstInput]);
  run(['ingest', '--input', zstInput, '--output', zstOut, '--config', CONFIG, '--force-new']);
  run(['verify', '--output', zstOut]);
  const zstManifest = JSON.parse(readFileSync(join(zstOut, 'manifest.json'), 'utf8'));
  if (zstManifest.counters.acceptedGames !== 2) throw new Error('streaming zst fixture accepted count mismatch');

  const gameText = sh('zstd', ['-dc', join(fullA, 'games', 'games-000001.jsonl.zst')]);
  const games = gameText.trim().split(/\n+/).map(JSON.parse);
  if (games.length !== 2) throw new Error('game shard row count mismatch');
  if (!games.every((game) => game.positionHashes?.length === game.moves.length + 1)) throw new Error('position hash chain missing');
  if (!games.some((game) => game.timeControlBucket === 'rapid')) throw new Error('rapid cohort missing');
  if (!games.some((game) => game.timeControlBucket === 'blitz')) throw new Error('blitz cohort missing');

  console.log('[phase48b] PASS — fixture ingestion, filtering, legality, zstd streaming, checksums, deterministic reruns and resume');
} finally {
  rmSync(base, { recursive: true, force: true });
}
