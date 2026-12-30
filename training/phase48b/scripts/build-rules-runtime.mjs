#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const PHASE = resolve(HERE, '..');
const ROOT = resolve(PHASE, '..', '..');
const RUNTIME = join(PHASE, '.runtime', 'chess');
const CONFIG = join(PHASE, 'tsconfig.rules.json');

rmSync(join(PHASE, '.runtime'), { recursive: true, force: true });
mkdirSync(RUNTIME, { recursive: true });

const result = spawnSync('tsc', ['-p', CONFIG, '--pretty', 'false'], {
  cwd: ROOT,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.status !== 0) {
  console.error('[phase48b] failed to compile the existing ChessAnvil rules engine');
  process.exit(result.status ?? 1);
}

const rewrites = new Map([
  ['@/lib/chess/fen', './fen.js'],
  ['@/lib/chess/types', './types.js'],
]);
for (const name of ['game-controller.js', 'fen.js', 'pgn.js', 'types.js']) {
  const path = join(RUNTIME, name);
  if (!existsSync(path)) continue;
  let text = readFileSync(path, 'utf8');
  for (const [from, to] of rewrites) text = text.replaceAll(`"${from}"`, `"${to}"`).replaceAll(`'${from}'`, `'${to}'`);
  if (text.includes('@/')) {
    console.error(`[phase48b] unresolved frontend alias remains in ${name}`);
    process.exit(1);
  }
  writeFileSync(path, text);
}

writeFileSync(join(PHASE, '.runtime', 'package.json'), '{"type":"module"}\n');
console.log(`[phase48b] rules runtime built from existing ChessAnvil code at ${RUNTIME}`);
