#!/usr/bin/env node
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { normalizeFen, positionHash, sha256File } from '../lib.mjs';
const HERE=dirname(fileURLToPath(import.meta.url)); const PHASE=resolve(HERE,'..'); const ROOT=resolve(PHASE,'..','..');
function run(cmd,args,cwd=ROOT){const r=spawnSync(cmd,args,{cwd,encoding:'utf8'});if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);if(r.status!==0)throw new Error(`${cmd} failed`);return r;}
const base=mkdtempSync(join(tmpdir(),'chessanvil-48e-'));
try{
 const pOut=join(base,'puzzles'); const eOut=join(base,'evals');
 run(process.execPath,[join(PHASE,'build-puzzles.mjs'),'--input',join(PHASE,'fixtures/puzzles.csv'),'--output',pOut,'--config',join(PHASE,'fixtures/config.json')]);
 run(process.execPath,[join(PHASE,'build-evaluations.mjs'),'--input',join(PHASE,'fixtures/evaluations.jsonl'),'--output',eOut,'--config',join(PHASE,'fixtures/config.json')]);
 const pm=JSON.parse(readFileSync(join(pOut,'manifest.json'),'utf8')); const em=JSON.parse(readFileSync(join(eOut,'manifest.json'),'utf8'));
 if(pm.counts.accepted!==1||pm.counts.rejectedIllegal<1)throw new Error('puzzle legality/solution fixture failed');
 if(em.counts.accepted!==2||em.counts.rejectedLowDepth!==1)throw new Error('evaluation filtering fixture failed');
 for(const m of [pm,em]) for(const s of m.shards) if(sha256File(join(m.kind==='puzzles'?pOut:eOut,s.file))!==s.checksum.value)throw new Error('shard checksum mismatch');
 const pdb=new DatabaseSync(join(pOut,'puzzles.sqlite'),{readOnly:true}); const puzzle=JSON.parse(pdb.prepare('select data from puzzles').get().data); pdb.close();
 if(!puzzle.ratingDeviation||!puzzle.solution.length||!puzzle.materialPattern||!puzzle.positionDnaFeatures.length||!puzzle.curriculumSkills.length)throw new Error('puzzle enrichment missing');
 const edb=new DatabaseSync(join(eOut,'evaluations.sqlite'),{readOnly:true}); const row=JSON.parse(edb.prepare('select data from evaluations order by depth desc limit 1').get().data); edb.close();
 if(row.engine!=='Stockfish'||row.engineVersion!=='sf-fixture-19'||row.depth!==22||!row.principalVariations?.length)throw new Error('evaluation provenance missing');
 run('tsc',['-p',join(PHASE,'tsconfig.core.json'),'--pretty','false']);
 const mod=await import(pathToFileURL(join(PHASE,'.runtime/corpus/evidence.js')).href+`?v=${Date.now()}`);
 const fen=row.normalizedFEN, hash=row.positionHash;
 const collision=mod.exactEvaluationMatches(hash,fen,[{...row,normalizedFEN:'8/8/8/8/8/8/8/8 w - -'}]); if(collision.state!=='HASH_COLLISION')throw new Error('collision guard failed');
 const cacheMap=new Map(); const cache={async get(){return cacheMap.get('x')??null},async set(v){cacheMap.set('x',v)},async invalidateForEngineVersion(){cacheMap.clear();return 1}};
 const corpus={async lookup(){return {state:'AVAILABLE',evaluations:[row]}}}; let liveCalls=0; const live={async evaluate(f,{deeper}){liveCalls++;return {...row,engineVersion:'sf-live-19',depth:deeper?35:28,sourceRecordId:'live'}}};
 let resolved=await mod.resolveEvaluationEvidence({positionHash:hash,normalizedFEN:fen,runtimeCache:cache,corpus,live}); if(resolved.state!=='CORPUS'||liveCalls!==0)throw new Error('corpus fallback precedence failed');
 resolved=await mod.resolveEvaluationEvidence({positionHash:hash,normalizedFEN:fen,runtimeCache:cache,corpus,live,requestDeeperLiveSearch:true}); if(resolved.state!=='LIVE'||resolved.selected.engineVersion!=='sf-live-19')throw new Error('fresh live authority failed');
 const versionDiff=mod.evaluationsDifferByEngineVersion(row,{...row,engineVersion:'sf-other'}); if(!versionDiff)throw new Error('engine version comparison failed');
 const versioned=new mod.VersionedMemoryEvaluationCache(); await versioned.set({...row,engineVersion:'sf-old'}); const removed=await versioned.invalidateForEngineVersion('Stockfish','sf-live-19'); if(removed!==1||await versioned.get(hash,fen)!==null)throw new Error('cache invalidation failed');
 const ranked=mod.rankPersonalizedPuzzles([puzzle,{...puzzle,sourcePuzzleId:'other',weaknessCategories:[],curriculumSkills:[],themes:[],rating:2500}],{targetRating:1750,weaknessCategories:puzzle.weaknessCategories,curriculumSkills:puzzle.curriculumSkills,preferredThemes:['mateIn2'],seed:'fixture'});if(ranked[0].sourcePuzzleId!==puzzle.sourcePuzzleId)throw new Error('personalized puzzle ranking failed');
 console.log(JSON.stringify({PASS:true,puzzles:pm.counts,evaluations:em.counts,collision:collision.state,liveAuthority:resolved.state,engineVersionDifference:versionDiff,cacheInvalidation:true},null,2));
}finally{rmSync(base,{recursive:true,force:true});}
