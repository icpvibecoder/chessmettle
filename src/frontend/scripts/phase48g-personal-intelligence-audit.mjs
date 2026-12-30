import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const frontend = resolve(process.cwd());
const root = resolve(frontend, '../..');
const required = [
  'src/corpus/personal-intelligence.ts',
  'src/lib/player/review-ledger.ts',
  '../../training/phase48g/tests/personal-intelligence.test.ts',
  '../../docs/phase48g/README.md',
];
const fail = (message) => { console.error(JSON.stringify({ status: 'BLOCK', phase: '48G', error: message }, null, 2)); process.exit(1); };
for (const path of required) if (!existsSync(join(frontend, path))) fail(`missing ${path}`);
const source = readFileSync(join(frontend, 'src/corpus/personal-intelligence.ts'), 'utf8');
const ledger = readFileSync(join(frontend, 'src/lib/player/review-ledger.ts'), 'utf8');
const pkg = JSON.parse(readFileSync(join(frontend, 'package.json'), 'utf8'));

const classifications = [
  'UNCOMMON_MOVE', 'STATISTICALLY_UNDERPERFORMING_MOVE', 'ENGINE_INFERIOR_MOVE',
  'PERSONALLY_UNSUCCESSFUL_MOVE', 'MISUNDERSTOOD_POSITION', 'DELIBERATE_VIABLE_ALTERNATIVE',
  'INSUFFICIENT_EVIDENCE',
];
for (const value of classifications) if (!source.includes(value)) fail(`missing classification ${value}`);
const targets = [
  'PERSONAL_CHESS_GRAPH', 'CHESS_MRI', 'POSITION_DNA', 'DIGITAL_TWIN', 'CAPABILITY_MODEL',
  'REPERTOIRE_INTELLIGENCE', 'META_COACH', 'PERSONAL_CURRICULUM', 'HUMAN_CALCULATION_PROFILER',
  'ADVERSARIAL_SPARRING', 'RETENTION', 'CONVERSION_DEFENSE', 'ENDGAME_MASTERY', 'UNIVERSAL_EVIDENCE_GRAPH',
];
for (const value of targets) if (!source.includes(value)) fail(`missing integration target ${value}`);
if (!ledger.includes('decisions?: ReviewDecisionEvidence[]')) fail('review ledger does not preserve local decision evidence');
if (!ledger.includes('.filter((move) => move.mover === input.playerColor)')) fail('decision trace is not restricted to player moves');
if (!source.includes('uploadedPlayerData: false') || !source.includes('crossUserProfileSharing: false')) fail('privacy invariants missing');
if (!source.includes('minimumCorpusPositionGames') || !source.includes('underperformanceZ')) fail('sample/statistical gates missing');
if (!source.includes('Rarity is descriptive, not a quality judgment')) fail('uncommon/bad distinction missing');
if (!source.includes('positionHash') || !source.includes('similarRating') || !source.includes('strongPlayers')) fail('population comparison fields missing');
if (!source.includes('suitablePuzzles') || !source.includes('representativeGames') || !source.includes('returnInDays') || !source.includes('improvementMeasurement')) fail('training loop incomplete');
if (String(pkg.scripts?.build ?? '').includes('phase48g') || String(pkg.scripts?.dev ?? '').includes('phase48g')) fail('Phase 48G must not be a normal build-time corpus job');

const forbiddenExt = new Set(['.pgn', '.zst', '.sqlite', '.parquet']);
const bulk = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.phase48g-test-build'].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else {
      const lower = entry.name.toLowerCase();
      if ([...forbiddenExt].some((ext) => lower.endsWith(ext)) && statSync(path).size > 1024) bulk.push(relative(root, path));
    }
  }
}
walk(root);
if (bulk.length) fail(`bulk corpus artifacts bundled: ${bulk.join(', ')}`);

console.log(JSON.stringify({
  status: 'PASS', phase: '48G', checks: 12,
  privateDecisionTrace: true,
  sampleGates: true,
  classificationSeparation: true,
  integrationTargets: targets.length,
  trainingLoop: true,
  userDataUpload: false,
  crossUserProfileSharing: false,
  bulkCorpusBundled: false,
}, null, 2));
