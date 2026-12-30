#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path');
let ts;try{ts=require('typescript')}catch{ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript')}
const frontend=path.resolve(__dirname,'..'), root=path.resolve(frontend,'../..');
const results=[]; const check=(name,pass,detail='')=>{results.push({name,pass:!!pass,detail});console.log(`${pass?'PASS':'FAIL'} ${name}${detail?` — ${detail}`:''}`)};
const calc=fs.readFileSync(path.join(frontend,'src/components/training/CalculationTrainerV2.tsx'),'utf8');
check('R01 snapshot captures React state rather than self-reference',!calc.includes('const snapshot: CalculationResponseSnapshot = {\n      candidates: snapshot.candidates')&&calc.includes('.split(/[\\s,]+/)')&&calc.includes('snapshotRef.current = snapshot'));
check('R01 response locks at first capture',calc.includes('setResponseLocked(true)')&&calc.includes('disabled={responseLocked}'));
const semFile=path.join(frontend,'src/lib/chess/engine-semantics.ts');
const semSrc=fs.readFileSync(semFile,'utf8');
const out=ts.transpileModule(semSrc,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('exports','module',out)(mod.exports,mod);
const exactLite={score:{kind:'cp',cp:23,bound:'exact'},scoreCp:23,depth:14,provenance:{providerId:'stockfish-19-lite',engineName:'Stockfish 19 Lite',engineVersion:'19',net:null,source:'stockfish',historyComplete:true,fallback:true}};
const heuristic={score:{kind:'cp',cp:23,bound:'exact'},scoreCp:23,depth:14,provenance:{providerId:'heuristic',engineName:null,engineVersion:null,net:null,source:'fallback',historyComplete:false,fallback:true}};
const unavailable={score:{kind:'unavailable',reason:'probe'},scoreCp:0,depth:0,provenance:{providerId:'stockfish-19-lite',engineName:'Stockfish 19 Lite',engineVersion:'19',net:null,source:'stockfish',historyComplete:true,fallback:true}};
check('R02 exact Stockfish Lite tier fallback remains comparable',mod.exports.isComparableEngineEvaluation(exactLite)===true);
check('R02 heuristic fallback remains unqualified',mod.exports.isComparableEngineEvaluation(heuristic)===false);
check('R02 unavailable result remains unqualified',mod.exports.isComparableEngineEvaluation(unavailable)===false);
const baseline=path.join(root,'.old/src/backend/dist/backend.most');
check('R03 predecessor backend baseline restored',fs.existsSync(baseline)&&fs.statSync(baseline).size===4143,fs.existsSync(baseline)?`${fs.statSync(baseline).size} bytes`:'missing');
const end=fs.readFileSync(path.join(frontend,'src/pages/EndgameDetailPage.tsx'),'utf8'); const puzzles=fs.readFileSync(path.join(frontend,'src/pages/PuzzlesPage.tsx'),'utf8');
check('duplicate alternativeSolutions JSX removed',((end.match(/alternativeSolutions=/g)||[]).length===1)&&((puzzles.match(/alternativeSolutions=/g)||[]).length===1));
const report={schema:'chessmettle.c5.6a.regression-probes.v1',generatedAt:new Date().toISOString(),pass:results.every(x=>x.pass),passed:results.filter(x=>x.pass).length,total:results.length,results};
fs.writeFileSync(path.join(root,'CHESSMETTLE_C5_6A_REGRESSION_PROBES.json'),JSON.stringify(report,null,2)+'\n');
console.log(`C5.6A regression probes: ${report.passed}/${report.total} ${report.pass?'PASS':'FAIL'}`); if(!report.pass)process.exit(1);
