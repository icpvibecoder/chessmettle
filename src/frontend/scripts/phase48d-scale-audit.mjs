#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
const root=resolve(import.meta.dirname,'..','..','..');
const failures=[];
const required=[
  'training/phase48d/scale-corpus.mjs',
  'training/phase48d/query-production.mjs',
  'training/phase48d/upload-release.mjs',
  'training/phase48d/production-config.example.json',
  'training/phase48d/tests/run-scale-tests.mjs',
  'src/frontend/src/corpus/production-release.ts',
  'src/frontend/src/data/corpus/phase48d-release-manifest.example.json',
];
for(const rel of required)if(!existsSync(join(root,rel)))failures.push(`missing ${rel}`);
const cfg=JSON.parse(readFileSync(join(root,'training/phase48d/production-config.example.json'),'utf8'));
if(cfg.targetTotalGames<10000000)failures.push('production target must be >=10M');
if(cfg.minimumProductionGames<10000000)failures.push('minimum production gate must be >=10M');
const sum=Object.values(cfg.compositionTargets??{}).reduce((a,b)=>a+Number(b),0);
if(sum!==cfg.targetTotalGames)failures.push('composition target total mismatch');
if(cfg.gameShardSize<50000||cfg.gameShardSize>100000)failures.push('game shard target must be 50k–100k');
const scale=readFileSync(join(root,'training/phase48d/scale-corpus.mjs'),'utf8');
for(const token of ['parent_hashes','activeSegments','retiredSegments','immutable segment','deep-dedup','totalAccessibleGames','compositionTargets','cc0-1.0','PUBLISHED catalog'])if(!scale.includes(token))failures.push(`scale tool missing ${token}`);
const query=readFileSync(join(root,'training/phase48d/query-production.mjs'),'utf8');
for(const token of ['UNAVAILABLE','commonContinuations','ratingPopularity','timeControlPopularity','yearUsage','nextCursor','benchmark','segmentCoverage'])if(!query.includes(token))failures.push(`query tool missing ${token}`);
const upload=readFileSync(join(root,'training/phase48d/upload-release.mjs'),'utf8');
for(const token of ['phase48d-upload-state','checksum mismatch','skipped'])if(!upload.includes(token))failures.push(`upload tool missing ${token}`);
const p48a=JSON.parse(readFileSync(join(root,'src/frontend/src/data/corpus/phase48a-corpus-manifest.json'),'utf8'));
if((p48a.shards??[]).length!==0||(p48a.ingestionRuns??[]).length!==0)failures.push('Phase48A application manifest must still contain zero corpus shards/runs');
const p48c=readFileSync(join(root,'training/phase48c/build-pilot.mjs'),'utf8');
if(!p48c.includes('1050000'))failures.push('Phase48C 1.05M hard cap no longer visible');
const pkg=JSON.parse(readFileSync(join(root,'src/frontend/package.json'),'utf8'));
for(const [name,cmd] of Object.entries(pkg.scripts??{}))if(['dev','build'].includes(name)&&String(cmd).includes('phase48d'))failures.push(`normal frontend ${name} must not run Phase48D corpus tooling`);
function walk(p){for(const n of readdirSync(p,{withFileTypes:true})){const q=join(p,n.name);if(n.isDirectory()){if(['node_modules','.git','dist','.runtime','phase48d-validation-logs'].includes(n.name))continue;walk(q);}else{const s=statSync(q).size;if(/\.(pgn|zst|sqlite|db|parquet)$/i.test(n.name)&&!q.includes('/training/phase48b/fixtures/')&&s>1024*1024)failures.push(`bulk corpus-like file bundled in source: ${q}`);}}}
walk(root);
if(failures.length){console.error(JSON.stringify({status:'BLOCK',failures},null,2));process.exit(1);}
console.log(JSON.stringify({status:'PASS',phase:'48D',targetGames:cfg.targetTotalGames,minimumProductionGames:cfg.minimumProductionGames,gameShardSize:cfg.gameShardSize,bulkCorpusBundled:false,normalBuildRunsCorpus:false,incrementalImmutableReleases:true},null,2));
