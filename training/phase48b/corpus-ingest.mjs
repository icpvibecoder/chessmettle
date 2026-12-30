#!/usr/bin/env node
/*
 * ChessAnvil Phase 48B — offline corpus ingestion.
 *
 * This file is intentionally outside src/frontend and normal CaffeineAI build
 * scripts. It streams source archives, validates games with ChessAnvil's own
 * existing dependency-free chess rules, stores checkpoint state in SQLite,
 * and emits immutable upload-ready shard files plus checksums/manifests.
 */
import { createHash } from 'node:crypto';
import {
  closeSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { once } from 'node:events';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import readline from 'node:readline';
import { DatabaseSync } from 'node:sqlite';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const PHASE48A_MANIFEST = join(ROOT, 'src', 'frontend', 'src', 'data', 'corpus', 'phase48a-corpus-manifest.json');
const BUILD_RULES = join(HERE, 'scripts', 'build-rules-runtime.mjs');
const RUNTIME_DIR = join(HERE, '.runtime', 'chess');
const STATE_DIRNAME = '.phase48b-state';
const SCHEMA_VERSION = 1;
const SHARD_SCHEMA_VERSION = 1;
const DEFAULT_CORPUS_ID = 'chessanvil-intelligence-corpus';
const VALID_RESULTS = new Set(['1-0', '0-1', '1/2-1/2']);
const VALID_TIME_BUCKETS = new Set(['classical', 'rapid', 'blitz', 'bullet', 'other']);

function die(message) {
  console.error(`[phase48b] BLOCK ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const [command = 'help', ...rest] = argv;
  const args = { command };
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith('--')) die(`unexpected argument: ${token}`);
    const key = token.slice(2);
    if (['resume', 'force-new', 'keep-state'].includes(key)) {
      args[key] = true;
      continue;
    }
    const value = rest[++i];
    if (value === undefined) die(`missing value for --${key}`);
    args[key] = value;
  }
  return args;
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    const next = {};
    for (const key of Object.keys(value).sort()) next[key] = stableValue(value[key]);
    return next;
  }
  return value;
}

function stableStringify(value, space = 0) {
  return JSON.stringify(stableValue(value), null, space);
}

function atomicWriteJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${stableStringify(value, 2)}\n`);
  renameSync(tmp, path);
}

function sha256Text(text) {
  return createHash('sha256').update(text).digest('hex');
}

function sha256File(path) {
  const hash = createHash('sha256');
  const fd = openSync(path, 'r');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    while (true) {
      const count = readSync(fd, buffer, 0, buffer.length, null);
      if (!count) break;
      hash.update(buffer.subarray(0, count));
    }
  } finally {
    closeSync(fd);
  }
  return hash.digest('hex');
}

function quickFingerprint(path) {
  const st = statSync(path);
  const fd = openSync(path, 'r');
  const chunk = 64 * 1024;
  const hash = createHash('sha256');
  const first = Buffer.alloc(Math.min(chunk, st.size));
  const last = Buffer.alloc(Math.min(chunk, st.size));
  try {
    if (first.length) {
      readSync(fd, first, 0, first.length, 0);
      hash.update(first);
    }
    if (last.length && st.size > chunk) {
      readSync(fd, last, 0, last.length, Math.max(0, st.size - last.length));
      hash.update(last);
    }
  } finally {
    closeSync(fd);
  }
  return { size: st.size, edgeSha256: hash.digest('hex') };
}

function isInside(child, parent) {
  const c = resolve(child);
  const p = resolve(parent);
  return c === p || c.startsWith(`${p}${sep}`);
}

function assertExternalOutput(output) {
  if (isInside(output, ROOT)) {
    die(`corpus output must be outside the ChessAnvil source tree: ${output}`);
  }
}

function parseIso(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) die(`${field} must be an ISO timestamp`);
  return new Date(value).toISOString();
}

function loadConfig(path) {
  const config = JSON.parse(readFileSync(path, 'utf8'));
  if (config.schemaVersion !== 1) die('config schemaVersion must be 1');
  for (const field of ['sourceId', 'datasetVersion', 'retrievedAt', 'createdAt', 'corpusVersion', 'transformVersion']) {
    if (typeof config[field] !== 'string' || !config[field].trim()) die(`config missing ${field}`);
  }
  config.retrievedAt = parseIso(config.retrievedAt, 'retrievedAt');
  config.createdAt = parseIso(config.createdAt, 'createdAt');
  config.shardGames = Number(config.shardGames ?? 75000);
  if (!config.allowSmallShardsForTesting && (config.shardGames < 50000 || config.shardGames > 100000)) {
    die('shardGames must be 50,000–100,000 outside fixture testing');
  }
  if (config.shardGames < 1) die('shardGames must be positive');
  config.checkpointEvery = Math.max(1, Number(config.checkpointEvery ?? 250));
  config.zstdLevel = Number(config.zstdLevel ?? 10);
  if (!Number.isInteger(config.zstdLevel) || config.zstdLevel < 1 || config.zstdLevel > 19) die('zstdLevel must be an integer 1–19');
  const f = config.filters ?? {};
  config.filters = {
    minimumPlies: Math.max(0, Number(f.minimumPlies ?? 10)),
    requireRatings: Boolean(f.requireRatings ?? false),
    minimumPlayerRating: f.minimumPlayerRating == null ? null : Number(f.minimumPlayerRating),
    maximumPlayerRating: f.maximumPlayerRating == null ? null : Number(f.maximumPlayerRating),
    minimumYear: f.minimumYear == null ? null : Number(f.minimumYear),
    maximumYear: f.maximumYear == null ? null : Number(f.maximumYear),
    allowedTimeControls: Array.isArray(f.allowedTimeControls) && f.allowedTimeControls.length
      ? f.allowedTimeControls.map((x) => String(x).toLowerCase())
      : ['classical', 'rapid', 'blitz', 'bullet', 'other'],
    excludeBots: f.excludeBots !== false,
    allowedTerminations: Array.isArray(f.allowedTerminations) ? f.allowedTerminations.map((x) => String(x).toLowerCase()) : [],
    allowCustomStart: Boolean(f.allowCustomStart ?? false),
  };
  for (const bucket of config.filters.allowedTimeControls) if (!VALID_TIME_BUCKETS.has(bucket)) die(`unknown time-control bucket: ${bucket}`);
  return config;
}

function loadSourcePolicy(sourceId) {
  const registry = JSON.parse(readFileSync(PHASE48A_MANIFEST, 'utf8'));
  const source = registry.sources.find((item) => item.sourceId === sourceId);
  if (!source) die(`sourceId ${sourceId} is not registered by Phase 48A`);
  const license = source.license ?? {};
  if (!source.enabledForIngestion || license.approval !== 'APPROVED' || !license.redistributionAllowed || !license.commercialUseAllowed || license.isolationRequired) {
    die(`sourceId ${sourceId} is not approved for main-corpus ingestion`);
  }
  return source;
}

function configFingerprint(config, source) {
  return sha256Text(stableStringify({ config, sourceId: source.sourceId, license: source.license.id }));
}

function requireCommand(name) {
  const result = spawnSync(name, ['--version'], { encoding: 'utf8' });
  if (result.status !== 0) die(`${name} is required for Phase 48B`);
  return `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n')[0];
}

function ensureRulesRuntime() {
  const target = join(RUNTIME_DIR, 'game-controller.js');
  if (!existsSync(target)) {
    const result = spawnSync(process.execPath, [BUILD_RULES], { cwd: ROOT, stdio: 'inherit' });
    if (result.status !== 0) die('could not build offline rules runtime');
  }
}

async function loadRules() {
  ensureRulesRuntime();
  const controller = await import(`${pathToFileURL(join(RUNTIME_DIR, 'game-controller.js')).href}?v=${Date.now()}`);
  const pgn = await import(`${pathToFileURL(join(RUNTIME_DIR, 'pgn.js')).href}?v=${Date.now()}`);
  return { ...controller, ...pgn };
}

function ratingBucket(rating) {
  if (!Number.isFinite(rating)) return null;
  if (rating < 1200) return '<1200';
  if (rating < 1600) return '1200–1599';
  if (rating < 1900) return '1600–1899';
  if (rating < 2200) return '1900–2199';
  if (rating < 2400) return '2200–2399';
  return '2400+';
}

function ratingRange(label) {
  switch (label) {
    case '<1200': return { minRating: undefined, maxRating: 1199 };
    case '1200–1599': return { minRating: 1200, maxRating: 1599 };
    case '1600–1899': return { minRating: 1600, maxRating: 1899 };
    case '1900–2199': return { minRating: 1900, maxRating: 2199 };
    case '2200–2399': return { minRating: 2200, maxRating: 2399 };
    case '2400+': return { minRating: 2400, maxRating: undefined };
    default: return {};
  }
}

function parseTimeControl(raw) {
  if (typeof raw !== 'string') return { raw: undefined, bucket: 'other' };
  const text = raw.trim();
  const match = /^(\d+)\+(\d+)$/.exec(text);
  if (!match) return { raw: text || undefined, bucket: 'other' };
  const base = Number(match[1]);
  const increment = Number(match[2]);
  const estimate = base + 40 * increment;
  if (estimate < 180) return { raw: text, bucket: 'bullet' };
  if (estimate < 480) return { raw: text, bucket: 'blitz' };
  if (estimate < 1500) return { raw: text, bucket: 'rapid' };
  return { raw: text, bucket: 'classical' };
}

function parseRating(value) {
  if (value == null || value === '' || value === '?') return undefined;
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parseYear(date) {
  const match = /^(\d{4})[.\-/]/.exec(String(date ?? ''));
  return match ? Number(match[1]) : undefined;
}

function resultCounts(result) {
  return result === '1-0' ? [1, 0, 0] : result === '0-1' ? [0, 0, 1] : [0, 1, 0];
}

function playerIsBot(headers, color) {
  return String(headers[`${color}Title`] ?? '').toUpperCase() === 'BOT';
}

function normalizeSan(value) {
  return String(value)
    .trim()
    .replace(/^0-0-0/i, 'O-O-O')
    .replace(/^0-0/i, 'O-O')
    .replace(/\s*e\.p\.?$/i, '')
    .replace(/[!?]+/g, '')
    .replace(/[+#]+$/g, '')
    .replace(/([a-h][18])([QRBN])$/i, '$1=$2');
}

function normalizeFen(fen) {
  return String(fen).trim().split(/\s+/).slice(0, 4).join(' ');
}

function positionHash(fen) {
  return sha256Text(normalizeFen(fen));
}

function sourceGameId(headers, rawPgn) {
  for (const key of ['GameId', 'LichessID', 'Site']) {
    const value = String(headers[key] ?? '').trim();
    if (!value) continue;
    if (key === 'Site') {
      const match = /lichess\.org\/([A-Za-z0-9_-]+)/.exec(value);
      if (match) return match[1];
    }
    return value;
  }
  return `sha256:${sha256Text(rawPgn).slice(0, 24)}`;
}

function loadEcoBook(path) {
  if (!path) return [];
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(data)) die('ecoBook must be a JSON array');
  return data
    .filter((x) => Array.isArray(x.uci) && x.uci.length && x.ECO && x.opening)
    .map((x) => ({ ...x, signature: x.uci.join(' ') }))
    .sort((a, b) => b.uci.length - a.uci.length);
}

function applyEcoFallback(headers, uciMoves, book) {
  const existing = {
    ECO: headers.ECO || undefined,
    opening: headers.Opening || undefined,
    variation: headers.Variation || undefined,
  };
  if (existing.ECO && existing.opening) return existing;
  const text = uciMoves.join(' ');
  const hit = book.find((entry) => text === entry.signature || text.startsWith(`${entry.signature} `));
  if (!hit) return existing;
  return {
    ECO: existing.ECO ?? hit.ECO,
    opening: existing.opening ?? hit.opening,
    variation: existing.variation ?? hit.variation,
  };
}

function resolveLegalMove(state, san, rules) {
  const parsed = state;
  const legal = rules.allLegalMoves(parsed.board, parsed.turn, parsed.fen.split(/\s+/)[3] ?? '-', parsed.fen.split(/\s+/)[2] ?? '-');
  const token = normalizeSan(san);
  if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(token)) {
    const lower = token.toLowerCase();
    const move = legal.find((candidate) => rules.moveToUci(candidate) === lower);
    return move ?? null;
  }
  const fenParts = parsed.fen.split(/\s+/);
  const enPassant = fenParts[3] ?? '-';
  const castling = fenParts[2] ?? '-';
  const matches = legal.filter((move) => normalizeSan(rules.toSan(parsed.board, move, enPassant, legal, castling)) === token);
  return matches.length === 1 ? matches[0] : null;
}

function passesFilters(meta, config) {
  const f = config.filters;
  if (!VALID_RESULTS.has(meta.result)) return 'invalid_result';
  if (meta.variant !== 'standard') return 'non_standard_variant';
  if (!f.allowCustomStart && meta.customStart) return 'custom_start';
  if (meta.plies < f.minimumPlies) return 'too_short';
  if (f.requireRatings && (!Number.isFinite(meta.whiteRating) || !Number.isFinite(meta.blackRating))) return 'missing_rating';
  for (const rating of [meta.whiteRating, meta.blackRating]) {
    if (!Number.isFinite(rating)) continue;
    if (f.minimumPlayerRating != null && rating < f.minimumPlayerRating) return 'rating_below_min';
    if (f.maximumPlayerRating != null && rating > f.maximumPlayerRating) return 'rating_above_max';
  }
  if (!f.allowedTimeControls.includes(meta.timeControlBucket)) return 'time_control_filtered';
  if (f.minimumYear != null && (!Number.isFinite(meta.year) || meta.year < f.minimumYear)) return 'year_below_min';
  if (f.maximumYear != null && (!Number.isFinite(meta.year) || meta.year > f.maximumYear)) return 'year_above_max';
  if (f.excludeBots && (meta.whiteBot || meta.blackBot)) return 'bot_filtered';
  if (f.allowedTerminations.length && !f.allowedTerminations.includes(String(meta.termination ?? '').toLowerCase())) return 'termination_filtered';
  return null;
}

function createDb(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=NORMAL;
    PRAGMA temp_store=MEMORY;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rejections(reason TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS seen_games(game_hash TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS current_games(ordinal INTEGER PRIMARY KEY, game_hash TEXT NOT NULL, json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS positions(position_hash TEXT PRIMARY KEY, fen TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, eco TEXT, opening TEXT);
    CREATE TABLE IF NOT EXISTS position_moves(position_hash TEXT NOT NULL, move TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, move));
    CREATE TABLE IF NOT EXISTS position_rating(position_hash TEXT NOT NULL, bucket TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, bucket));
    CREATE TABLE IF NOT EXISTS position_rating_moves(position_hash TEXT NOT NULL, bucket TEXT NOT NULL, move TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, bucket, move));
    CREATE TABLE IF NOT EXISTS position_time(position_hash TEXT NOT NULL, bucket TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, bucket));
    CREATE TABLE IF NOT EXISTS position_time_moves(position_hash TEXT NOT NULL, bucket TEXT NOT NULL, move TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, bucket, move));
    CREATE TABLE IF NOT EXISTS position_year(position_hash TEXT NOT NULL, year INTEGER NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, year));
    CREATE TABLE IF NOT EXISTS position_year_moves(position_hash TEXT NOT NULL, year INTEGER NOT NULL, move TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(position_hash, year, move));
    CREATE TABLE IF NOT EXISTS openings(opening_key TEXT PRIMARY KEY, eco TEXT NOT NULL, opening TEXT NOT NULL, variation TEXT, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, representative_hash TEXT);
    CREATE TABLE IF NOT EXISTS opening_rating(opening_key TEXT NOT NULL, bucket TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(opening_key, bucket));
    CREATE TABLE IF NOT EXISTS opening_time(opening_key TEXT NOT NULL, bucket TEXT NOT NULL, games INTEGER NOT NULL, white_wins INTEGER NOT NULL, draws INTEGER NOT NULL, black_wins INTEGER NOT NULL, PRIMARY KEY(opening_key, bucket));
  `);
  return db;
}

function getMeta(db, key, fallback = undefined) {
  const row = db.prepare('SELECT value FROM meta WHERE key=?').get(key);
  return row ? row.value : fallback;
}

function setMeta(db, key, value) {
  db.prepare('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
}

function incrementReject(db, reason) {
  db.prepare('INSERT INTO rejections(reason,count) VALUES(?,1) ON CONFLICT(reason) DO UPDATE SET count=count+1').run(reason);
}

function prepareStatements(db) {
  const counter = (table, keys, extras = []) => {
    const cols = [...keys, ...extras, 'games', 'white_wins', 'draws', 'black_wins'];
    const placeholders = cols.map(() => '?').join(',');
    const conflict = keys.join(',');
    const updates = ['games=games+excluded.games', 'white_wins=white_wins+excluded.white_wins', 'draws=draws+excluded.draws', 'black_wins=black_wins+excluded.black_wins'];
    for (const extra of extras) updates.push(`${extra}=COALESCE(${table}.${extra}, excluded.${extra})`);
    return db.prepare(`INSERT INTO ${table}(${cols.join(',')}) VALUES(${placeholders}) ON CONFLICT(${conflict}) DO UPDATE SET ${updates.join(',')}`);
  };
  return {
    seen: db.prepare('INSERT OR IGNORE INTO seen_games(game_hash) VALUES(?)'),
    hasSeen: db.prepare('SELECT 1 AS ok FROM seen_games WHERE game_hash=?'),
    game: db.prepare('INSERT INTO current_games(ordinal,game_hash,json) VALUES(?,?,?)'),
    position: counter('positions', ['position_hash'], ['fen', 'eco', 'opening']),
    move: counter('position_moves', ['position_hash', 'move']),
    rating: counter('position_rating', ['position_hash', 'bucket']),
    ratingMove: counter('position_rating_moves', ['position_hash', 'bucket', 'move']),
    time: counter('position_time', ['position_hash', 'bucket']),
    timeMove: counter('position_time_moves', ['position_hash', 'bucket', 'move']),
    year: counter('position_year', ['position_hash', 'year']),
    yearMove: counter('position_year_moves', ['position_hash', 'year', 'move']),
    opening: counter('openings', ['opening_key'], ['eco', 'opening', 'variation', 'representative_hash']),
    openingRating: counter('opening_rating', ['opening_key', 'bucket']),
    openingTime: counter('opening_time', ['opening_key', 'bucket']),
  };
}

function applyCounter(stmt, prefix, counts) {
  stmt.run(...prefix, 1, ...counts);
}

function recordAcceptedGame(db, stmts, game, observations, config) {
  const counts = resultCounts(game.result);
  const ordinal = Number(getMeta(db, 'currentShardAccepted', '0')) + 1;
  stmts.game.run(ordinal, game.gameHash, stableStringify(game));
  stmts.seen.run(game.gameHash);

  for (const observation of observations) {
    const { hash, fen, move, moverRating, timeBucket, year, ECO, opening } = observation;
    applyCounter(stmts.position, [hash, fen, ECO ?? null, opening ?? null], counts);
    if (move) applyCounter(stmts.move, [hash, move], counts);
    const rb = ratingBucket(moverRating);
    if (rb) {
      applyCounter(stmts.rating, [hash, rb], counts);
      if (move) applyCounter(stmts.ratingMove, [hash, rb, move], counts);
    }
    applyCounter(stmts.time, [hash, timeBucket], counts);
    if (move) applyCounter(stmts.timeMove, [hash, timeBucket, move], counts);
    if (Number.isFinite(year)) {
      applyCounter(stmts.year, [hash, year], counts);
      if (move) applyCounter(stmts.yearMove, [hash, year, move], counts);
    }
  }

  if (game.ECO || game.opening) {
    const eco = game.ECO ?? '---';
    const opening = game.opening ?? 'Unknown';
    const variation = game.variation ?? null;
    const key = `${eco}\u001f${opening}\u001f${variation ?? ''}`;
    const representative = game.positionHashes[Math.min(game.positionHashes.length - 1, 16)] ?? game.positionHashes[0] ?? null;
    applyCounter(stmts.opening, [key, eco, opening, variation, representative], counts);
    const ratings = [game.whiteRating, game.blackRating].filter(Number.isFinite);
    if (ratings.length) {
      const rb = ratingBucket(Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length));
      if (rb) applyCounter(stmts.openingRating, [key, rb], counts);
    }
    applyCounter(stmts.openingTime, [key, game.timeControlBucket], counts);
  }

  setMeta(db, 'currentShardAccepted', ordinal);
  setMeta(db, 'acceptedTotal', Number(getMeta(db, 'acceptedTotal', '0')) + 1);
}

function clearStaging(db) {
  db.exec(`
    DELETE FROM current_games;
    DELETE FROM positions;
    DELETE FROM position_moves;
    DELETE FROM position_rating;
    DELETE FROM position_rating_moves;
    DELETE FROM position_time;
    DELETE FROM position_time_moves;
    DELETE FROM position_year;
    DELETE FROM position_year_moves;
    DELETE FROM openings;
    DELETE FROM opening_rating;
    DELETE FROM opening_time;
  `);
  setMeta(db, 'currentShardAccepted', 0);
}

class GroupedRows {
  constructor(statement, keyField = 'position_hash') {
    this.iterator = statement.iterate()[Symbol.iterator]();
    this.keyField = keyField;
    this.current = this.iterator.next();
  }
  take(key) {
    const rows = [];
    while (!this.current.done && this.current.value[this.keyField] === key) {
      rows.push(this.current.value);
      this.current = this.iterator.next();
    }
    return rows;
  }
}

function statObject(row) {
  return { move: row.move, games: row.games, whiteWins: row.white_wins, draws: row.draws, blackWins: row.black_wins };
}

async function writeLine(stream, object) {
  if (!stream.write(`${stableStringify(object)}\n`)) await once(stream, 'drain');
}

async function exportGames(db, path) {
  const out = createWriteStream(path, { encoding: 'utf8' });
  let count = 0;
  for (const row of db.prepare('SELECT json FROM current_games ORDER BY ordinal').iterate()) {
    if (!out.write(`${row.json}\n`)) await once(out, 'drain');
    count += 1;
  }
  out.end();
  await once(out, 'finish');
  return count;
}

function bucketNested(stats, moveStats, kind) {
  const moveMap = new Map();
  for (const row of moveStats) {
    const key = kind === 'year' ? String(row.year) : row.bucket;
    if (!moveMap.has(key)) moveMap.set(key, []);
    moveMap.get(key).push(statObject(row));
  }
  return stats.map((row) => {
    const key = kind === 'year' ? String(row.year) : row.bucket;
    if (kind === 'rating') return { ...ratingRange(row.bucket), games: row.games, whiteWins: row.white_wins, draws: row.draws, blackWins: row.black_wins, nextMoves: moveMap.get(key) ?? [] };
    if (kind === 'year') return { year: row.year, games: row.games, whiteWins: row.white_wins, draws: row.draws, blackWins: row.black_wins, nextMoves: moveMap.get(key) ?? [] };
    return { label: row.bucket, games: row.games, whiteWins: row.white_wins, draws: row.draws, blackWins: row.black_wins, nextMoves: moveMap.get(key) ?? [] };
  });
}

async function exportPositions(db, path, corpusVersion) {
  const out = createWriteStream(path, { encoding: 'utf8' });
  const moves = new GroupedRows(db.prepare('SELECT * FROM position_moves ORDER BY position_hash, move'));
  const ratings = new GroupedRows(db.prepare('SELECT * FROM position_rating ORDER BY position_hash, bucket'));
  const ratingMoves = new GroupedRows(db.prepare('SELECT * FROM position_rating_moves ORDER BY position_hash, bucket, move'));
  const times = new GroupedRows(db.prepare('SELECT * FROM position_time ORDER BY position_hash, bucket'));
  const timeMoves = new GroupedRows(db.prepare('SELECT * FROM position_time_moves ORDER BY position_hash, bucket, move'));
  const years = new GroupedRows(db.prepare('SELECT * FROM position_year ORDER BY position_hash, year'));
  const yearMoves = new GroupedRows(db.prepare('SELECT * FROM position_year_moves ORDER BY position_hash, year, move'));
  let count = 0;
  for (const row of db.prepare('SELECT * FROM positions ORDER BY position_hash').iterate()) {
    const hash = row.position_hash;
    await writeLine(out, {
      positionHash: hash,
      normalizedFEN: row.fen,
      games: row.games,
      whiteWins: row.white_wins,
      draws: row.draws,
      blackWins: row.black_wins,
      nextMoves: moves.take(hash).map(statObject),
      ratingBuckets: bucketNested(ratings.take(hash), ratingMoves.take(hash), 'rating'),
      timeControlBuckets: bucketNested(times.take(hash), timeMoves.take(hash), 'time'),
      yearBuckets: bucketNested(years.take(hash), yearMoves.take(hash), 'year'),
      opening: row.opening ?? undefined,
      ECO: row.eco ?? undefined,
      corpusVersion,
    });
    count += 1;
  }
  out.end();
  await once(out, 'finish');
  return count;
}

async function exportOpenings(db, path, corpusVersion) {
  const out = createWriteStream(path, { encoding: 'utf8' });
  const ratings = new GroupedRows(db.prepare('SELECT opening_key AS position_hash, bucket, games, white_wins, draws, black_wins FROM opening_rating ORDER BY opening_key, bucket'));
  const times = new GroupedRows(db.prepare('SELECT opening_key AS position_hash, bucket, games, white_wins, draws, black_wins FROM opening_time ORDER BY opening_key, bucket'));
  let count = 0;
  for (const row of db.prepare('SELECT * FROM openings ORDER BY eco, opening, variation').iterate()) {
    const key = row.opening_key;
    await writeLine(out, {
      ECO: row.eco,
      opening: row.opening,
      variation: row.variation ?? undefined,
      games: row.games,
      whiteWins: row.white_wins,
      draws: row.draws,
      blackWins: row.black_wins,
      representativePositionHashes: row.representative_hash ? [row.representative_hash] : [],
      ratingBuckets: ratings.take(key).map((r) => ({ ...ratingRange(r.bucket), games: r.games, whiteWins: r.white_wins, draws: r.draws, blackWins: r.black_wins, nextMoves: [] })),
      timeControlBuckets: times.take(key).map((r) => ({ label: r.bucket, games: r.games, whiteWins: r.white_wins, draws: r.draws, blackWins: r.black_wins, nextMoves: [] })),
      corpusVersion,
    });
    count += 1;
  }
  out.end();
  await once(out, 'finish');
  return count;
}

function compressZstd(input, output, level) {
  const result = spawnSync('zstd', ['-q', '-f', `-${level}`, '-T1', '--check', input, '-o', output], { encoding: 'utf8' });
  if (result.status !== 0) die(`zstd compression failed: ${result.stderr || result.stdout}`);
}

function shardDescriptor({ kind, index, relPath, absPath, recordCount, config, source, createdAt, sourceChecksum = null }) {
  return {
    shardId: `${kind.toLowerCase()}-${String(index).padStart(6, '0')}`,
    kind,
    path: relPath,
    schemaVersion: SHARD_SCHEMA_VERSION,
    sourceId: source.sourceId,
    source: source.source,
    sourceUrl: source.sourceUrl,
    license: source.license.id,
    licenseUrl: source.license.licenseUrl,
    datasetVersion: config.datasetVersion,
    corpusVersion: config.corpusVersion,
    transformVersion: config.transformVersion,
    createdAt,
    encoding: 'JSONL',
    compression: 'ZSTD',
    recordCount,
    byteSize: statSync(absPath).size,
    checksum: { algorithm: 'SHA256', value: sha256File(absPath) },
    sourceChecksum: sourceChecksum ? { algorithm: 'SHA256', value: sourceChecksum } : null,
  };
}

function initialManifest(config, source, inputFingerprint, toolchain) {
  return {
    schemaVersion: SCHEMA_VERSION,
    phase: '48B',
    corpusId: DEFAULT_CORPUS_ID,
    corpusVersion: config.corpusVersion,
    status: 'RUNNING',
    createdAt: config.createdAt,
    transformVersion: config.transformVersion,
    source: {
      sourceId: source.sourceId,
      source: source.source,
      sourceUrl: source.sourceUrl,
      license: source.license.id,
      licenseUrl: source.license.licenseUrl,
      retrievedAt: config.retrievedAt,
      datasetVersion: config.datasetVersion,
      inputChecksum: null,
      inputFingerprint,
    },
    deterministicConfigSha256: configFingerprint(config, source),
    toolchain,
    filters: config.filters,
    shardTargetGames: config.shardGames,
    shards: [],
    counters: { sourceGamesProcessed: 0, acceptedGames: 0, rejectedGames: 0, rejectionReasons: {} },
    outputLayout: ['manifest.json', 'games/', 'positions/', 'openings/', 'evaluations/', 'puzzles/'],
    notes: [
      'Bulk corpus bytes are external to the ChessAnvil application source.',
      'Zstandard input is decompressed as a stream; no full source decompression is created on disk.',
      'For .zst resume, the compressed stream restarts from byte 0 and fast-skips already checkpointed PGN records; committed output is not duplicated.',
    ],
  };
}

function readManifest(output) {
  const path = join(output, 'manifest.json');
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

function writeManifest(output, manifest) {
  atomicWriteJson(join(output, 'manifest.json'), manifest);
}

function rejectionSummary(db) {
  const result = {};
  for (const row of db.prepare('SELECT reason,count FROM rejections ORDER BY reason').all()) result[row.reason] = row.count;
  return result;
}

async function finalizeShard(db, output, manifest, config, source) {
  const count = Number(getMeta(db, 'currentShardAccepted', '0'));
  if (!count) return manifest;
  const index = Number(getMeta(db, 'currentShardIndex', '1'));
  const label = String(index).padStart(6, '0');
  const stateDir = join(output, STATE_DIRNAME);
  const exports = [
    { kind: 'GAME_RECORDS', dir: 'games', base: `games-${label}`, fn: exportGames },
    { kind: 'POSITION_RECORDS', dir: 'positions', base: `positions-${label}`, fn: (dbx, p) => exportPositions(dbx, p, config.corpusVersion) },
    { kind: 'OPENING_RECORDS', dir: 'openings', base: `openings-${label}`, fn: (dbx, p) => exportOpenings(dbx, p, config.corpusVersion) },
  ];
  const descriptors = [];
  for (const item of exports) {
    const jsonl = join(stateDir, `${item.base}.jsonl`);
    const finalPath = join(output, item.dir, `${item.base}.jsonl.zst`);
    rmSync(jsonl, { force: true });
    const recordCount = await item.fn(db, jsonl);
    compressZstd(jsonl, finalPath, config.zstdLevel);
    rmSync(jsonl, { force: true });
    const descriptor = shardDescriptor({
      kind: item.kind,
      index,
      relPath: relative(output, finalPath).split(sep).join('/'),
      absPath: finalPath,
      recordCount,
      config,
      source,
      createdAt: config.createdAt,
    });
    atomicWriteJson(`${finalPath}.meta.json`, descriptor);
    descriptors.push(descriptor);
  }
  manifest.shards = manifest.shards.filter((s) => !descriptors.some((d) => d.shardId === s.shardId));
  manifest.shards.push(...descriptors);
  manifest.shards.sort((a, b) => a.shardId.localeCompare(b.shardId));
  writeManifest(output, manifest);
  db.exec('BEGIN IMMEDIATE');
  clearStaging(db);
  setMeta(db, 'currentShardIndex', index + 1);
  db.exec('COMMIT');
  console.log(`[phase48b] finalized shard ${label}: ${count} games`);
  return manifest;
}

function outputDirs(output) {
  mkdirSync(output, { recursive: true });
  for (const dir of ['games', 'positions', 'openings', 'evaluations', 'puzzles', STATE_DIRNAME]) mkdirSync(join(output, dir), { recursive: true });
}

function reconcileState(db, manifest) {
  if (!manifest) return;
  const gameShards = manifest.shards.filter((s) => s.kind === 'GAME_RECORDS');
  const maxIndex = gameShards.reduce((max, shard) => Math.max(max, Number(/(\d+)$/.exec(shard.shardId)?.[1] ?? 0)), 0);
  const current = Number(getMeta(db, 'currentShardIndex', '1'));
  if (maxIndex >= current) {
    db.exec('BEGIN IMMEDIATE');
    clearStaging(db);
    setMeta(db, 'currentShardIndex', maxIndex + 1);
    db.exec('COMMIT');
  }
}

function openInputStream(input) {
  const hash = createHash('sha256');
  const source = createReadStream(input);
  source.on('data', (chunk) => hash.update(chunk));
  let stream = source;
  let child = null;
  let cancelled = false;
  if (input.toLowerCase().endsWith('.zst')) {
    child = spawn('zstd', ['-dc', '--no-progress', '-'], { stdio: ['pipe', 'pipe', 'pipe'] });
    source.pipe(child.stdin);
    stream = child.stdout;
  }
  const done = new Promise((resolvePromise, reject) => {
    let sourceDone = false;
    let childDone = child === null;
    let settled = false;
    const finish = (value) => { if (!settled) { settled = true; resolvePromise(value); } };
    const fail = (error) => { if (!settled && !cancelled) { settled = true; reject(error); } };
    const maybe = () => {
      if (cancelled) finish(null);
      else if (sourceDone && childDone) finish(hash.digest('hex'));
    };
    source.on('error', fail);
    source.on('end', () => { sourceDone = true; maybe(); });
    source.on('close', () => { if (cancelled) finish(null); });
    if (child) {
      let stderr = '';
      child.stderr.on('data', (chunk) => { stderr += chunk; });
      child.on('error', fail);
      child.on('close', (code) => {
        if (!cancelled && code !== 0) fail(new Error(`zstd decompression exited ${code}: ${stderr}`));
        else { childDone = true; maybe(); }
      });
    }
  });
  const cancel = () => {
    cancelled = true;
    source.destroy();
    if (child && !child.killed) child.kill('SIGTERM');
  };
  return { stream, done, cancel };
}

async function* splitPgnGames(stream) {
  const lines = readline.createInterface({ input: stream, crlfDelay: Infinity });
  let buffer = [];
  let sawMovetext = false;
  for await (const line of lines) {
    const trimmed = line.trim();
    const isTag = trimmed.startsWith('[') && trimmed.endsWith(']');
    if (isTag && sawMovetext && buffer.length) {
      yield `${buffer.join('\n').trim()}\n`;
      buffer = [];
      sawMovetext = false;
    }
    buffer.push(line);
    if (trimmed && !isTag) sawMovetext = true;
  }
  if (buffer.some((line) => line.trim())) yield `${buffer.join('\n').trim()}\n`;
}

function parseGame(rawPgn, rules, config, source, ecoBook) {
  let parsed;
  try {
    parsed = rules.parsePgn(rawPgn);
  } catch (error) {
    return { reject: 'corrupt_pgn', detail: String(error) };
  }
  const headers = parsed.headers;
  const result = String(headers.Result ?? '*');
  const variantRaw = String(headers.Variant ?? 'Standard').trim().toLowerCase();
  const variant = variantRaw === '' || variantRaw === 'standard' || variantRaw === 'from position' ? 'standard' : variantRaw;
  const customStart = headers.SetUp === '1' || Boolean(headers.FEN);
  const whiteRating = parseRating(headers.WhiteElo);
  const blackRating = parseRating(headers.BlackElo);
  const time = parseTimeControl(headers.TimeControl);
  const year = parseYear(headers.Date);
  const whiteBot = playerIsBot(headers, 'White');
  const blackBot = playerIsBot(headers, 'Black');
  const meta = {
    result,
    variant,
    customStart,
    whiteRating,
    blackRating,
    timeControlBucket: time.bucket,
    year,
    whiteBot,
    blackBot,
    termination: headers.Termination || undefined,
    plies: parsed.moves.length,
  };
  const filtered = passesFilters(meta, config);
  if (filtered) return { reject: filtered };

  let state;
  try {
    state = rules.createInitialState(customStart ? headers.FEN : undefined);
  } catch (error) {
    return { reject: 'invalid_start_position', detail: String(error) };
  }
  const positionHashes = [];
  const observations = [];
  const uciMoves = [];
  const seenPositions = new Set();
  for (const san of parsed.moves) {
    const fen = normalizeFen(state.fen);
    const hash = positionHash(fen);
    const move = resolveLegalMove(state, san, rules);
    if (!move) return { reject: 'illegal_or_unparseable_move', detail: san };
    const uci = rules.moveToUci(move);
    if (!seenPositions.has(hash)) {
      observations.push({
        hash,
        fen,
        move: uci,
        moverRating: state.turn === 'white' ? whiteRating : blackRating,
        timeBucket: time.bucket,
        year,
      });
      seenPositions.add(hash);
    }
    positionHashes.push(hash);
    uciMoves.push(uci);
    const next = rules.applyGameMove(state, move);
    if (next === state || next.fen === state.fen) return { reject: 'illegal_or_unparseable_move', detail: san };
    state = next;
  }
  const finalFen = normalizeFen(state.fen);
  const finalHash = positionHash(finalFen);
  if (!seenPositions.has(finalHash)) {
    observations.push({
      hash: finalHash,
      fen: finalFen,
      move: null,
      moverRating: state.turn === 'white' ? whiteRating : blackRating,
      timeBucket: time.bucket,
      year,
    });
    seenPositions.add(finalHash);
  }
  positionHashes.push(finalHash);

  const opening = applyEcoFallback(headers, uciMoves, ecoBook);
  for (const observation of observations) {
    observation.ECO = opening.ECO;
    observation.opening = opening.opening;
  }
  const startFen = customStart ? normalizeFen(headers.FEN) : normalizeFen(rules.createInitialState().fen);
  const gameHash = sha256Text(stableStringify({ startFen, moves: uciMoves, result }));
  const record = {
    sourceId: source.sourceId,
    sourceGameId: sourceGameId(headers, rawPgn),
    license: source.license.id,
    whiteRating,
    blackRating,
    result,
    date: headers.Date || undefined,
    timeControl: time.raw,
    timeControlBucket: time.bucket,
    whiteBot,
    blackBot,
    ECO: opening.ECO,
    opening: opening.opening,
    variation: opening.variation,
    moves: uciMoves,
    positionHashes,
    termination: headers.Termination || undefined,
    corpusVersion: config.corpusVersion,
    gameHash,
  };
  return { record, observations };
}

async function ingest(args) {
  if (!args.input || !args.output || !args.config) die('ingest requires --input, --output and --config');
  const input = resolve(args.input);
  const output = resolve(args.output);
  const configPath = resolve(args.config);
  if (!existsSync(input)) die(`input not found: ${input}`);
  if (!existsSync(configPath)) die(`config not found: ${configPath}`);
  assertExternalOutput(output);
  const config = loadConfig(configPath);
  const source = loadSourcePolicy(config.sourceId);
  const zstdVersion = requireCommand('zstd');
  const tscVersion = requireCommand('tsc');
  const nodeVersion = process.version;
  const rules = await loadRules();
  const ecoBook = loadEcoBook(config.ecoBook ? resolve(dirname(configPath), config.ecoBook) : null);
  outputDirs(output);
  const statePath = join(output, STATE_DIRNAME, 'state.sqlite3');
  if (args['force-new']) {
    rmSync(output, { recursive: true, force: true });
    outputDirs(output);
  }
  const fingerprint = quickFingerprint(input);
  const db = createDb(statePath);
  const configSha = configFingerprint(config, source);
  const existingConfigSha = getMeta(db, 'configSha');
  const existingFingerprint = getMeta(db, 'inputFingerprint');
  if (existingConfigSha && existingConfigSha !== configSha) die('resume state config does not match current config; use a new output directory or --force-new');
  if (existingFingerprint && existingFingerprint !== stableStringify(fingerprint)) die('resume state input file does not match the original source');
  setMeta(db, 'configSha', configSha);
  setMeta(db, 'inputFingerprint', stableStringify(fingerprint));
  if (!getMeta(db, 'currentShardIndex')) setMeta(db, 'currentShardIndex', 1);
  if (!getMeta(db, 'currentShardAccepted')) setMeta(db, 'currentShardAccepted', 0);
  if (!getMeta(db, 'sourceGamesProcessed')) setMeta(db, 'sourceGamesProcessed', 0);
  if (!getMeta(db, 'acceptedTotal')) setMeta(db, 'acceptedTotal', 0);

  let manifest = readManifest(output) ?? initialManifest(config, source, fingerprint, { node: nodeVersion, tsc: tscVersion, zstd: zstdVersion, rules: 'ChessAnvil existing game-controller.ts' });
  if (manifest.deterministicConfigSha256 !== configSha) die('existing output manifest config hash mismatch');
  reconcileState(db, manifest);
  const alreadyProcessed = Number(getMeta(db, 'sourceGamesProcessed', '0'));
  if (alreadyProcessed && !args.resume) die(`checkpoint state exists (${alreadyProcessed} source games); rerun with --resume or use --force-new`);

  const stmts = prepareStatements(db);
  const maxSourceGames = args['max-source-games'] ? Number(args['max-source-games']) : Infinity;
  let sourceIndex = 0;
  let processedThisRun = 0;
  let stoppedEarly = false;
  let stopRequested = false;
  const requestStop = () => { stopRequested = true; console.error('[phase48b] interruption requested; committing the current checkpoint safely'); };
  process.once('SIGINT', requestStop);
  process.once('SIGTERM', requestStop);
  const opened = openInputStream(input);
  db.exec('BEGIN IMMEDIATE');
  try {
    for await (const rawPgn of splitPgnGames(opened.stream)) {
      sourceIndex += 1;
      if (sourceIndex <= alreadyProcessed) continue;
      if (processedThisRun >= maxSourceGames || stopRequested) { stoppedEarly = true; break; }
      processedThisRun += 1;
      const parsed = parseGame(rawPgn, rules, config, source, ecoBook);
      if (parsed.reject) {
        incrementReject(db, parsed.reject);
      } else if (stmts.hasSeen.get(parsed.record.gameHash)) {
        incrementReject(db, 'duplicate');
      } else {
        recordAcceptedGame(db, stmts, parsed.record, parsed.observations, config);
      }
      setMeta(db, 'sourceGamesProcessed', sourceIndex);

      const current = Number(getMeta(db, 'currentShardAccepted', '0'));
      const checkpointDue = sourceIndex % config.checkpointEvery === 0;
      const shardDue = current >= config.shardGames;
      if (checkpointDue || shardDue) {
        db.exec('COMMIT');
        manifest.counters = {
          sourceGamesProcessed: sourceIndex,
          acceptedGames: Number(getMeta(db, 'acceptedTotal', '0')),
          rejectedGames: Object.values(rejectionSummary(db)).reduce((a, b) => a + b, 0),
          rejectionReasons: rejectionSummary(db),
        };
        writeManifest(output, manifest);
        if (shardDue) manifest = await finalizeShard(db, output, manifest, config, source);
        db.exec('BEGIN IMMEDIATE');
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    manifest.status = 'INTERRUPTED';
    manifest.counters = {
      sourceGamesProcessed: Number(getMeta(db, 'sourceGamesProcessed', '0')),
      acceptedGames: Number(getMeta(db, 'acceptedTotal', '0')),
      rejectedGames: Object.values(rejectionSummary(db)).reduce((a, b) => a + b, 0),
      rejectionReasons: rejectionSummary(db),
    };
    writeManifest(output, manifest);
    db.close();
    throw error;
  }

  process.removeListener('SIGINT', requestStop);
  process.removeListener('SIGTERM', requestStop);
  const reasons = rejectionSummary(db);
  if (stoppedEarly || (Number.isFinite(maxSourceGames) && processedThisRun >= maxSourceGames)) {
    opened.cancel();
    await opened.done;
    manifest.status = 'CHECKPOINTED_PARTIAL';
    manifest.source.inputChecksum = null;
    manifest.counters = {
      sourceGamesProcessed: Number(getMeta(db, 'sourceGamesProcessed', '0')),
      acceptedGames: Number(getMeta(db, 'acceptedTotal', '0')),
      rejectedGames: Object.values(reasons).reduce((a, b) => a + b, 0),
      rejectionReasons: reasons,
    };
    writeManifest(output, manifest);
    db.close();
    console.log(`[phase48b] CHECKPOINTED_PARTIAL: processed=${manifest.counters.sourceGamesProcessed} accepted=${manifest.counters.acceptedGames}`);
    console.log('[phase48b] rerun with --resume to continue without changing shard boundaries');
    return;
  }

  const sourceChecksum = await opened.done;
  manifest = await finalizeShard(db, output, manifest, config, source);
  manifest.status = 'COMPLETE';
  manifest.source.inputChecksum = { algorithm: 'SHA256', value: sourceChecksum };
  manifest.counters = {
    sourceGamesProcessed: Number(getMeta(db, 'sourceGamesProcessed', '0')),
    acceptedGames: Number(getMeta(db, 'acceptedTotal', '0')),
    rejectedGames: Object.values(reasons).reduce((a, b) => a + b, 0),
    rejectionReasons: reasons,
  };
  for (const shard of manifest.shards) shard.sourceChecksum = manifest.source.inputChecksum;
  writeManifest(output, manifest);
  for (const shard of manifest.shards) {
    const path = join(output, shard.path);
    atomicWriteJson(`${path}.meta.json`, shard);
  }
  const uploadPlan = {
    schemaVersion: 1,
    corpusVersion: config.corpusVersion,
    manifest: 'manifest.json',
    files: manifest.shards.flatMap((shard) => [shard.path, `${shard.path}.meta.json`]),
    excludedLocalState: `${STATE_DIRNAME}/`,
  };
  atomicWriteJson(join(output, 'upload-manifest.json'), uploadPlan);
  writeFileSync(join(output, 'READY'), `${config.corpusVersion}\n`);
  db.close();
  console.log(`[phase48b] COMPLETE: processed=${manifest.counters.sourceGamesProcessed} accepted=${manifest.counters.acceptedGames} rejected=${manifest.counters.rejectedGames}`);
  console.log(`[phase48b] output=${output}`);
}

function verifyOutput(output) {
  const manifest = readManifest(output);
  const failures = [];
  const pass = [];
  if (!manifest) failures.push('manifest.json missing');
  else {
    if (manifest.phase !== '48B') failures.push('manifest phase is not 48B');
    if (!['COMPLETE', 'CHECKPOINTED_PARTIAL'].includes(manifest.status)) failures.push(`manifest status not recognized: ${manifest.status}`);
    if (manifest.status === 'COMPLETE' && !manifest.source?.inputChecksum?.value) failures.push('complete manifest source input checksum missing');
    for (const dir of ['games', 'positions', 'openings', 'evaluations', 'puzzles']) {
      if (!existsSync(join(output, dir))) failures.push(`directory missing: ${dir}`);
    }
    for (const shard of manifest.shards ?? []) {
      const path = join(output, shard.path);
      if (!existsSync(path)) { failures.push(`shard missing: ${shard.path}`); continue; }
      const actual = sha256File(path);
      if (actual !== shard.checksum?.value) failures.push(`checksum mismatch: ${shard.path}`);
      if (!existsSync(`${path}.meta.json`)) failures.push(`sidecar missing: ${shard.path}.meta.json`);
      if (!Number.isInteger(shard.recordCount) || shard.recordCount < 0) failures.push(`invalid recordCount: ${shard.path}`);
    }
    const gameShards = manifest.shards?.filter((s) => s.kind === 'GAME_RECORDS') ?? [];
    const gameCount = gameShards.reduce((sum, s) => sum + s.recordCount, 0);
    if (gameCount !== manifest.counters?.acceptedGames) failures.push(`accepted game count ${manifest.counters?.acceptedGames} != game shard rows ${gameCount}`);
    if (!failures.length) pass.push(`verified ${manifest.shards.length} shard files and ${gameCount} accepted games`);
  }
  for (const item of pass) console.log(`[phase48b] PASS ${item}`);
  if (failures.length) {
    for (const item of failures) console.error(`[phase48b] BLOCK ${item}`);
    process.exit(1);
  }
  console.log('[phase48b] PASS — output manifest/checksum verification');
}

function printHelp() {
  console.log(`ChessAnvil Phase 48B offline corpus pipeline\n\nCommands:\n  ingest --input DATASET.pgn.zst --output /external/path/corpus --config config.json [--resume] [--force-new]\n  verify --output /external/path/corpus\n\nThe output directory is required to be outside the ChessAnvil source tree.`);
}

const args = parseArgs(process.argv.slice(2));
try {
  if (args.command === 'ingest') await ingest(args);
  else if (args.command === 'verify') {
    if (!args.output) die('verify requires --output');
    verifyOutput(resolve(args.output));
  } else printHelp();
} catch (error) {
  console.error(`[phase48b] BLOCK ${error?.stack ?? error}`);
  process.exit(1);
}
