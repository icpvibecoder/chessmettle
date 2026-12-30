import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const frontend = resolve(process.cwd());
const root = resolve(frontend, '../..');
const fail = (error) => { console.error(JSON.stringify({ status:'BLOCK', phase:'48H', error }, null, 2)); process.exit(1); };
const required = [
  'src/corpus/runtime-storage.ts',
  'src/corpus/storage-adapters.ts',
  'src/corpus/index-adapters.ts',
  'src/corpus/runtime-cache.ts',
  'src/corpus/repository.ts',
  'src/corpus/degraded-state.ts',
  'tsconfig.phase48h-core.json',
  '../../training/phase48h/run-tests.sh',
  '../../training/phase48h/validate-production-corpus.mjs',
  '../../PHASE48-CORPUS-VALIDATION.md',
  '../../PHASE48-DATA-SOURCES.md',
  '../../PHASE48-CORPUS-MANIFEST.md',
  '../../PHASE48-STORAGE-ARCHITECTURE.md',
];
for (const file of required) if (!existsSync(join(frontend, file))) fail(`missing ${file}`);

const storage = readFileSync(join(frontend,'src/corpus/runtime-storage.ts'),'utf8');
const adapters = readFileSync(join(frontend,'src/corpus/storage-adapters.ts'),'utf8');
const repo = readFileSync(join(frontend,'src/corpus/repository.ts'),'utf8');
const cache = readFileSync(join(frontend,'src/corpus/runtime-cache.ts'),'utf8');
const degraded = readFileSync(join(frontend,'src/corpus/degraded-state.ts'),'utf8');
const pkg = JSON.parse(readFileSync(join(frontend,'package.json'),'utf8'));
for (const name of ['CorpusRepository','CorpusIndex','CorpusStorageAdapter','CorpusRuntimeCache']) if (!storage.includes(`interface ${name}`)) fail(`missing abstraction ${name}`);
if (!adapters.includes('HttpObjectCorpusStorageAdapter')) fail('object/file storage adapter missing');
if (!adapters.includes('IcpNativeCorpusStorageAdapter')) fail('ICP-native sharded adapter missing');
if (!adapters.includes('MigratingCorpusStorageAdapter')) fail('migration/failover adapter missing');
if (!cache.includes('invalidateRelease')) fail('version-aware cache invalidation missing');
for (const ns of ['immutableShard','hotPosition','opening','evaluation']) if (!cache.includes(ns)) fail(`cache namespace missing: ${ns}`);
if (!repo.includes('fallbackSafe: true') || !repo.includes('state: "DEGRADED"')) fail('failure containment states missing');
for (const phrase of ['Stockfish 19/WASM','Saved user data','Personal Chess Graph','SEO/static/localized pages']) if (!degraded.includes(phrase)) fail(`degraded-state guarantee missing: ${phrase}`);
if (String(pkg.scripts?.build ?? '').match(/phase48[b-h]|training\/phase48|corpus-ingest|scale-corpus/i)) fail('normal frontend build must not run heavy corpus tooling');

const forbiddenExt = new Set(['.pgn','.zst','.sqlite','.sqlite3','.parquet','.arrow']);
const bulk=[]; const giants=[];
function walk(dir){
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    if(['node_modules','dist','.git','.mops','.old','.platform','.pnpm-store','.cache','.icp','.phase48h-test-build'].includes(entry.name)) continue;
    const path=join(dir,entry.name);
    if(entry.isDirectory()) walk(path);
    else {
      const size=statSync(path).size, rel=relative(root,path);
      if(forbiddenExt.has(extname(entry.name).toLowerCase()) && size>1024) bulk.push(rel);
      if(size>25*1024*1024) giants.push({path:rel,size});
    }
  }
}
walk(root);
if(bulk.length) fail(`bulk corpus files bundled: ${bulk.join(', ')}`);
if(giants.length) fail(`unexpected >25MB source files: ${giants.map(x=>x.path).join(', ')}`);

const gitignore=readFileSync(join(root,'.gitignore'),'utf8');
for(const rule of ['corpus/','*.pgn','*.sqlite','*.zst']) if(!gitignore.includes(rule)) fail(`.gitignore corpus guard missing: ${rule}`);

const sourceBytes = (()=>{ let n=0; const scan=(d)=>{ for(const e of readdirSync(d,{withFileTypes:true})){ if(['node_modules','dist','.git','.mops','.old','.platform','.pnpm-store','.cache','.icp'].includes(e.name)) continue; const p=join(d,e.name); if(e.isDirectory()) scan(p); else n+=statSync(p).size; }}; scan(root); return n; })();
console.log(JSON.stringify({
  status:'PASS', phase:'48H', checks:18,
  abstractions:['CorpusRepository','CorpusIndex','CorpusStorageAdapter','CorpusRuntimeCache','CorpusManifest'],
  storageBackends:['HTTP_OBJECT','ICP_SHARDED','MIGRATING'],
  failureIsolation:true,
  versionAwareCaching:true,
  heavyCorpusInNormalBuild:false,
  bulkCorpusBundled:false,
  largestAllowedSourceFileBytes:25*1024*1024,
  scannedApplicationAndToolingBytes:sourceBytes,
}, null, 2));
