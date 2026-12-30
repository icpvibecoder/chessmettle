#!/usr/bin/env node
const fs=require('node:fs');
const path=require('node:path');
let ts;try{ts=require('typescript')}catch{ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript')}
const frontend=path.resolve(__dirname,'..');
const srcRoot=path.join(frontend,'src');
const cache=new Map();
function resolveLocal(spec,from){
  let base;
  if(spec.startsWith('@/')) base=path.join(srcRoot,spec.slice(2));
  else if(spec.startsWith('.')) base=path.resolve(path.dirname(from),spec);
  else return null;
  for(const candidate of [base,`${base}.ts`,`${base}.tsx`,path.join(base,'index.ts'),path.join(base,'index.tsx')]) if(fs.existsSync(candidate)) return candidate;
  throw new Error(`Cannot resolve ${spec} from ${from}`);
}
function loadTs(file){
  file=path.resolve(file); if(cache.has(file)) return cache.get(file).exports;
  const mod={exports:{}};cache.set(file,mod);
  const source=fs.readFileSync(file,'utf8');
  const out=ts.transpileModule(source,{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const localRequire=(spec)=>{const local=resolveLocal(spec,file);return local?loadTs(local):require(spec)};
  new Function('require','module','exports','__filename','__dirname',out)(localRequire,mod,mod.exports,file,path.dirname(file));
  return mod.exports;
}
const results=[];const check=(name,pass,detail='')=>{results.push({name,pass:!!pass,detail});console.log(`${pass?'PASS':'FAIL'} ${name}${detail?` — ${detail}`:''}`)};
class MemoryStorage{
  constructor(){this.map=new Map()}
  getItem(k){return this.map.has(k)?this.map.get(k):null}
  setItem(k,v){this.map.set(k,String(v))}
  removeItem(k){this.map.delete(k)}
}
const storage=new MemoryStorage();global.window={localStorage:storage};
const ledger=loadTs(path.join(srcRoot,'lib/training/attempt-ledger.ts'));
const fen='8/8/4k3/8/8/4K3/4P3/8 w - - 0 1';
const identity={taskId:'opposition',taskVersion:1,fen,solutionIdentity:'e3e4'};
ledger.appendTrainingEvidence({id:'reveal-1',kind:'reveal',taskId:'opposition',taskVersion:1,fen,occurredAt:'2026-10-06T10:00:00.000Z',startedAt:null,assisted:true,firstAttempt:false,retryCount:0,actualMoves:[],positionKey:ledger.normalizedTrainingPosition(fen),solutionIdentity:'e3e4'});
for(let i=0;i<520;i++){
  const rank=2+(i%5), file='abcdefgh'[i%8];
  const other=`8/8/4k3/8/8/4K3/4P3/8 w - - ${i%50} 1`;
  ledger.appendTrainingEvidence({id:`noise-${i}`,kind:'attempt',taskId:`noise-${i}`,taskVersion:1,fen:other,occurredAt:new Date(Date.parse('2026-10-06T10:01:00.000Z')+i*1000).toISOString(),startedAt:null,assisted:false,firstAttempt:true,retryCount:0,actualMoves:['a2a3'],outcome:'success',positionKey:`noise-${file}${rank}-${i}`,solutionIdentity:'noise',blindEligible:true,attemptOrdinal:1});
}
let h=ledger.readTrainingTaskHistory(identity);
check('R05 reveal survives bounded detail-log truncation',h.revealed&&h.assisted,JSON.stringify(h));
const changed=ledger.readTrainingTaskHistory({taskId:'opposition-v2',taskVersion:9,fen,solutionIdentity:'e3d4 || e3e4 || e3f4'});
check('R05 version/solution identity change cannot restore novelty',changed.revealed&&changed.assisted,JSON.stringify(changed));
const portable=loadTs(path.join(srcRoot,'lib/account/portable-coaching-data.ts'));
const incomingEvents=[];for(let i=0;i<500;i++)incomingEvents.push({id:`import-${i}`,kind:'attempt',taskId:`import-${i}`,taskVersion:1,fen:'4k3/8/8/8/8/8/8/4K3 w - - 0 1',occurredAt:new Date(Date.parse('2026-10-07T00:00:00Z')+i*1000).toISOString(),startedAt:null,assisted:false,firstAttempt:true,retryCount:0,actualMoves:[],outcome:'failure',positionKey:`import-${i}`,solutionIdentity:'x'});
portable.restorePortableCoachingData({schema:portable.PORTABLE_COACHING_SCHEMA,exportedAt:'2026-10-07T12:00:00.000Z',values:{[ledger.TRAINING_EVIDENCE_KEY]:JSON.stringify(incomingEvents)}},storage);
h=ledger.readTrainingTaskHistory(identity);
check('R05 import of 500 events cannot hide existing reveal',h.revealed&&h.assisted,JSON.stringify(h));

const trainer=loadTs(path.join(srcRoot,'lib/training/trainer-integrity.ts'));
const controller=loadTs(path.join(srcRoot,'lib/chess/game-controller.ts'));
const mateFen='7k/8/6K1/8/8/8/8/6R1 w - - 0 1';
for(const uci of ['g1c1','g1d1','g1e1']){
 const state=controller.createInitialState(mateFen);const move=controller.uciToMove(uci);const proof=move?trainer.provesForcedMateAfterMove(state,move,'white',2):{proven:false,nodes:0};
 check(`R06 ${uci} accepted by objective force-mate predicate`,proof.proven,`nodes=${proof.nodes}`);
}
const fenValidation=loadTs(path.join(srcRoot,'lib/chess/fen-validation.ts'));
const impossibleBishops='4k3/8/8/8/8/4B3/PPPPPPPP/2B1K3 w - - 0 1';
const reach=fenValidation.assessStandardGameReachability(impossibleBishops);
check('R07 same-color bishop promotion budget is rejected',reach.plausibleStandardGame===false,reach.reasons.join(' '));
const analysis=loadTs(path.join(srcRoot,'lib/chess/analysis.ts'));
const composedPgn=`[SetUp "1"]\n[FEN "${impossibleBishops}"]\n[Result "*"]\n\n*`;
let evidenceRejected=false;try{analysis.requireReplayEvidenceEligible(composedPgn)}catch{evidenceRejected=true}
check('R07 shared real-game evidence gate rejects composed PGN',evidenceRejected);
const pgn=loadTs(path.join(srcRoot,'lib/chess/pgn.ts'));
for(const [name,text] of [
 ['moves after termination','[Result "*"]\n\n1. e4 e5 * 2. Nf3 Nc6 *'],
 ['multiple/conflicting results','[Result "0-1"]\n\n1. e4 e5 1-0 2. Nf3 Nc6 0-1'],
 ['invalid Result tag','[Result "banana"]\n\n1. e4 e5 *'],
]){let rejected=false;try{pgn.parsePgn(text)}catch{rejected=true}check(`R08 rejects ${name}`,rejected)}
const review=loadTs(path.join(srcRoot,'lib/chess/game-review.ts'));
const before='8/8/8/8/5q2/6k1/8/7K w - - 0 1';const st=controller.createInitialState(before);const mv=controller.uciToMove('h1g1');const after=mv?controller.applyGameMove(st,mv):st;
const item={ply:1,san:'Kg1',uci:'h1g1',move:mv,beforeFen:before,afterFen:after.fen,mover:'white',beforeEvaluation:{score:{kind:'mate',mateIn:-2,bound:'exact'},scoreCp:-10000,mateIn:-2,depth:18,bestMove:'h1g1',pv:['Kg1'],provenance:{providerId:'stockfish-19-lite',engineName:'Stockfish 19 Lite',engineVersion:'19',net:null,source:'stockfish',historyComplete:false,fallback:false}},afterEvaluation:{score:{kind:'mate',mateIn:1,bound:'exact'},scoreCp:10000,mateIn:1,depth:18,bestMove:'f4h2',pv:['Qh2#'],provenance:{providerId:'stockfish-19-lite',engineName:'Stockfish 19 Lite',engineVersion:'19',net:null,source:'stockfish',historyComplete:false,fallback:false}},lossCp:0,quality:'best'};
const insight=review.insightForMove(item);
check('R09 already-forced mate is not attributed to the only/best move',insight.pattern!=='mate-threat'&&insight.explanation.includes('did not create the forced mate'),insight.explanation);

const report={schema:'chessmettle.c5.6b.evidence-assessment-probes.v1',generatedAt:new Date().toISOString(),pass:results.every(x=>x.pass),passed:results.filter(x=>x.pass).length,total:results.length,results};
fs.writeFileSync(path.resolve(frontend,'../..','CHESSMETTLE_C5_6B_RUNTIME_PROBES.json'),JSON.stringify(report,null,2)+'\n');
console.log(`C5.6B runtime probes: ${report.passed}/${report.total} ${report.pass?'PASS':'FAIL'}`);if(!report.pass)process.exit(1);
