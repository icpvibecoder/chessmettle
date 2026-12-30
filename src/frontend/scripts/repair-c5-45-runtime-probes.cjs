#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
let ts;try{ts=require('typescript')}catch{ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript')}
const frontend=path.resolve(__dirname,'..'),root=path.resolve(frontend,'../..'),cache=new Map();
function resolve(file,req){let c=req.startsWith('@/')?path.join(frontend,'src',req.slice(2)):path.resolve(path.dirname(file),req);if(path.extname(c)&&fs.existsSync(c))return c;for(const x of ['.ts','.tsx','.json','/index.ts','/index.tsx'])if(fs.existsSync(c+x))return c+x;return c}
function load(file){if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const out=ts.transpileModule(fs.readFileSync(file,'utf8').replace(/import\.meta\.env/g,'({})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;const req=q=>q.startsWith('@/')||q.startsWith('.')?load(resolve(file,q)):createRequire(file)(q);new Function('exports','require','module','__filename','__dirname',out)(m.exports,req,m,file,path.dirname(file));return m.exports}
const src=r=>load(path.join(frontend,'src',r));const results=[];let count=0;function ok(name,pass,detail=''){count++;results.push({name,pass:!!pass,detail});if(!pass)throw Error(`C5.4/5 probe failed: ${name}${detail?`: ${detail}`:''}`);console.log(`PASS ${name}`)}
(async()=>{
 const pgn=src('lib/chess/pgn.ts'), analysis=src('lib/chess/analysis.ts');
 const nested='[Result "*"]\n1. e4 (1. d4 d5 (1... Nf6) 2. c4) e5 2. Nf3 Nc6 *';
 const parsed=pgn.parsePgn(nested); ok('nested RAV preserves only the main line',JSON.stringify(parsed.moves)===JSON.stringify(['e4','e5','Nf3','Nc6']),JSON.stringify(parsed.moves));
 const escaped=pgn.parsePgn('[Event "Coach \\"A\\""]\n[Result "*"]\n1. e4 *'); ok('escaped PGN tag values decode',escaped.headers.Event==='Coach "A"',escaped.headers.Event);
 const nag=pgn.parsePgn('[Result \"*\"]\n1. e4$1 e5 *'); ok('attached NAG does not poison SAN',JSON.stringify(nag.moves)===JSON.stringify(['e4','e5']),JSON.stringify(nag.moves));
 let resultMismatch=false;try{pgn.parsePgn('[Result \"1-0\"]\n1. e4 0-1')}catch{resultMismatch=true}ok('tag and movetext result mismatch fails clearly',resultMismatch);
 let malformed=false;try{pgn.parsePgn('1. e4 (1. d4 (1...Nf6) e5 *')}catch{malformed=true}ok('unterminated RAV fails clearly',malformed);
 const replay=analysis.replayPgn(nested); ok('nested annotated PGN replays the legal main line',!replay.error&&replay.moves.length===4,replay.error||String(replay.moves.length));
 const sf=src('lib/chess/stockfish-adapter.ts'), levels=src('lib/chess/engine-levels.ts'), fen=src('lib/chess/fen.ts');
 const game=src('lib/chess/game-controller.ts'); let state=game.createInitialState(); for(const u of ['g1f3','g8f6','f3g1','f6g8'])state=game.applyGameMove(state,game.uciToMove(u));
 const cmd=sf.buildLegacyPositionCommand({fen:state.fen,level:levels.getEngineLevel('journeyman'),context:{fen:state.fen,origin:'startpos',movesUci:['g1f3','g8f6','f3g1','f6g8'],historyComplete:true}});
 ok('ordinary adapter reconstructs full startpos history',cmd.command==='position startpos moves g1f3 g8f6 f3g1 f6g8'&&cmd.historyComplete===true,cmd.command);
 const bare=sf.buildLegacyPositionCommand({fen:state.fen,level:levels.getEngineLevel('journeyman')}); ok('bare FEN remains history-incomplete',bare.command.startsWith('position fen ')&&!bare.historyComplete);
 const invalidContext=sf.buildLegacyPositionCommand({fen:state.fen,level:levels.getEngineLevel('journeyman'),context:{fen:state.fen,origin:'startpos',movesUci:['e2e4'],historyComplete:true}}); ok('mismatched supplied history fails closed to current FEN',invalidContext.command.startsWith('position fen ')&&!invalidContext.historyComplete);
 const fv=src('lib/chess/fen-validation.ts'); const impossible='4k3/8/8/8/8/8/PPPPPPPP/QQ2K3 w - - 0 1';
 ok('strict FEN can remain valid for composed analysis position',fv.validateStrictFen(impossible).valid===true);
 const reach=fv.assessStandardGameReachability(impossible); ok('promotion-budget impossibility is labelled non-real-game',reach.plausibleStandardGame===false&&reach.reasons.length>0,reach.reasons.join(' '));
 ok('standard start remains plausible real-game evidence',fv.assessStandardGameReachability(fen.START_FEN).plausibleStandardGame===true);
 const setup=`[SetUp "1"]\n[FEN "${impossible}"]\n[Result "*"]\n*`; const rr=analysis.replayPgn(setup); ok('composed setup is evidence-ineligible without blocking analysis parsing',rr.error===null&&rr.evidenceEligible===false,rr.reachabilityReasons.join(' '));
 const missingSetUp=analysis.replayPgn(`[FEN \"${fen.START_FEN}\"]\n[Result \"*\"]\n*`); ok('FEN without SetUp 1 is rejected',Boolean(missingSetUp.error)&&missingSetUp.evidenceEligible===false,missingSetUp.error||'');
 const missingFen=analysis.replayPgn('[SetUp \"1\"]\n[Result \"*\"]\n*'); ok('SetUp 1 without FEN is rejected',Boolean(missingFen.error)&&missingFen.evidenceEligible===false,missingFen.error||'');
 const registry=JSON.parse(fs.readFileSync(path.join(frontend,'src/data/i18n/multilingual-registry.json'),'utf8'));const locs=Object.entries(registry.locales).filter(([,c])=>c.enabled&&c.publicationState==='PUBLISHED'&&c.seoApproved&&c.chessAccuracyApproved).map(([l])=>l);const hubs=registry.pages.filter(p=>p.kind==='hub'&&p.state==='PUBLISHED');let unique=true;for(const l of locs){const seen=new Set();for(const h of hubs){const c=h.locales[l];const body=JSON.stringify([c.keyIdeas,c.importantPositions,c.commonMistakes,c.trainingExercises,c.chessAnvilInsights]);if(seen.has(body))unique=false;seen.add(body)}}ok('localized hub bodies are unique per topic in every published locale',unique);
 const report={schema:'chessmettle.c5-45.runtime-probes.v1',generatedAt:new Date().toISOString(),pass:true,passCount:count,total:count,results};fs.writeFileSync(path.join(root,'CHESSMETTLE_C5_4_5_RUNTIME_PROBES.json'),JSON.stringify(report,null,2)+'\n');console.log(`\nC5.4/C5.5 runtime probes: ${count}/${count} PASS`);
})().catch(e=>{console.error(e);process.exit(1)});
