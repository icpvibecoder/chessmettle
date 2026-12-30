#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const HERE=dirname(fileURLToPath(import.meta.url));const PHASE=resolve(HERE,'..');const ROOT=resolve(PHASE,'..','..');
const BUILD=join(PHASE,'build-evidence-index.mjs'), QUERY=join(PHASE,'query-evidence.mjs');
function run(cmd,args,cwd=ROOT){const r=spawnSync(cmd,args,{cwd,encoding:'utf8'});if(r.stderr)process.stderr.write(r.stderr);if(r.status!==0)throw new Error(`${cmd} ${args.join(' ')} failed: ${r.stderr}`);return r.stdout;}
function sha(s){return createHash('sha256').update(s).digest('hex');}
function makeCorpus(root){
 const seg=join(root,'segments','seg-a');mkdirSync(join(seg,'indexes'),{recursive:true});const db=new DatabaseSync(join(seg,'indexes','games.sqlite'));db.exec(`CREATE TABLE games(game_num INTEGER PRIMARY KEY,game_hash TEXT UNIQUE,source_id TEXT,source_game_id TEXT,date TEXT,year INTEGER,white_rating INTEGER,black_rating INTEGER,result TEXT,time_bucket TEXT,eco TEXT,opening TEXT,variation TEXT,primary_lane TEXT,record_json TEXT NOT NULL);`);
 const startFen='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',h0=sha(startFen),h1=sha('e4'),h2=sha('d4'),h3=sha('transposed'),h4=sha('other');
 const games=[
  {id:1,wr:2500,br:2450,result:'1-0',tc:'classical',year:2025,eco:'B20',opening:'Sicilian Defense',moves:['e2e4','g8f6'],hashes:[h0,h1,h3]},
  {id:2,wr:2480,br:2420,result:'1/2-1/2',tc:'rapid',year:2024,eco:'A40',opening:'Queen Pawn Game',moves:['d2d4','g8f6'],hashes:[h0,h2,h3]},
  {id:3,wr:2300,br:2250,result:'0-1',tc:'blitz',year:2023,eco:'B20',opening:'Sicilian Defense',moves:['e2e4','c7c5'],hashes:[h0,h1,h4]},
  {id:4,wr:2100,br:2050,result:'1-0',tc:'classical',year:2022,eco:'C20',opening:'King Pawn Game',moves:['e2e4','e7e5'],hashes:[h0,h1,h4]},
  {id:5,wr:1800,br:1750,result:'1/2-1/2',tc:'rapid',year:2021,eco:'D00',opening:'Queen Pawn Game',moves:['d2d4','d7d5'],hashes:[h0,h2,h4]},
  {id:6,wr:1550,br:1500,result:'0-1',tc:'blitz',year:2020,eco:'A40',opening:'Queen Pawn Game',moves:['d2d4','g8f6'],hashes:[h0,h2,h3]},
  {id:7,wr:1180,br:1150,result:'1-0',tc:'classical',year:2018,eco:'B20',opening:'Sicilian Defense',moves:['e2e4','c7c5'],hashes:[h0,h1,h4]},
  {id:8,wr:2450,br:2400,result:'1-0',tc:'rapid',year:2026,eco:'B20',opening:'Sicilian Defense',moves:['e2e4','g8f6'],hashes:[h0,h1,h3]}
 ];
 const ins=db.prepare('INSERT INTO games VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');for(const g of games){const rec={sourceId:'lichess-standard-games',sourceGameId:`fixture-${g.id}`,license:'cc0-1.0',whiteRating:g.wr,blackRating:g.br,result:g.result,date:`${g.year}.01.01`,timeControl:'600+0',timeControlBucket:g.tc,ECO:g.eco,opening:g.opening,moves:g.moves,positionHashes:g.hashes,corpusVersion:'v1',gameHash:sha(`g-${g.id}`)};ins.run(g.id,rec.gameHash,rec.sourceId,rec.sourceGameId,rec.date,g.year,g.wr,g.br,g.result,g.tc,g.eco,g.opening,null,'fixture',JSON.stringify(rec));}db.close();
 const sm={schemaVersion:1,segmentId:'seg-a',queryArchitecture:{positionPartitions:16},gameCount:games.length};writeFileSync(join(seg,'segment.json'),JSON.stringify(sm,null,2));mkdirSync(join(root,'releases','v1'),{recursive:true});writeFileSync(join(root,'releases','v1','release.json'),JSON.stringify({releaseVersion:'v1',totalAccessibleGames:games.length,activeSegments:[{segmentId:'seg-a',relativePath:'segments/seg-a'}]},null,2));writeFileSync(join(root,'catalog.json'),JSON.stringify({activeRelease:'v1'},null,2));return {startFen,h0,h3,games};
}
function makeEval(root,fen,hash){mkdirSync(root,{recursive:true});const db=new DatabaseSync(join(root,'evaluations.sqlite'));db.exec('CREATE TABLE evaluations(hash TEXT NOT NULL,fen TEXT NOT NULL,engine TEXT,engineVersion TEXT,depth INTEGER,nodes INTEGER,data TEXT NOT NULL,PRIMARY KEY(hash,fen,engine,engineVersion,depth,nodes));');const rec={positionHash:hash,normalizedFEN:fen,centipawnScore:34,depth:24,nodes:150000,principalVariations:[{centipawnScore:34,moves:['e2e4','c7c5']}],engine:'Stockfish',engineVersion:'19-fixture',sourceId:'lichess-evaluations',corpusVersion:'eval-v1'};db.prepare('INSERT INTO evaluations VALUES(?,?,?,?,?,?,?)').run(hash,fen,'Stockfish','19-fixture',24,150000,JSON.stringify(rec));db.close();}
const base=mkdtempSync(join(tmpdir(),'chessanvil-48f-'));
try{
 const corpus=join(base,'corpus'),evidence=join(base,'evidence'),evalRoot=join(base,'evals');const fx=makeCorpus(corpus);makeEval(evalRoot,fx.startFen,fx.h0);const cfg=join(base,'config.json');writeFileSync(cfg,JSON.stringify({schemaVersion:1,evidenceVersion:'fixture-v1',createdAt:'2026-10-03T00:00:00Z',positionPartitions:16,openingAssociationMaxPly:30,recentTrendYears:3,representativeGamesPerPage:3,cacheEntries:64},null,2));
 run(process.execPath,[BUILD,'--corpus-root',corpus,'--output',evidence,'--config',cfg]);const m=JSON.parse(readFileSync(join(evidence,'manifest.json'),'utf8'));if(m.totalAccessibleGames!==8||m.activeEvidenceSegments.length!==1)throw new Error('evidence build totals wrong');
 const p=JSON.parse(run(process.execPath,[QUERY,'position','--root',evidence,'--corpus-root',corpus,'--fen',fx.startFen,'--evaluation-root',evalRoot,'--limit','3']));if(p.status!=='OK'||p.humanEvidence.summary.games!==8||p.humanEvidence.candidateMoves[0].move!=='e2e4'||p.engineEvidence.state!=='AVAILABLE'||p.engineEvidence.comparison.humanMostPlayedMove!=='e2e4')throw new Error('position/evaluation evidence failed');if(p.humanEvidence.representativeGames.results.length!==3||!p.humanEvidence.representativeGames.nextCursor)throw new Error('pagination failed');
 const strong=JSON.parse(run(process.execPath,[QUERY,'position','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--rating-bucket','2400+']));if(strong.humanEvidence.summary.games!==3)throw new Error(`rating filter wrong ${strong.humanEvidence.summary.games}`);
 const rapid=JSON.parse(run(process.execPath,[QUERY,'position','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--time-control','rapid']));if(rapid.humanEvidence.summary.games!==3)throw new Error('time-control filter wrong');
 const recent=JSON.parse(run(process.execPath,[QUERY,'position','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--year-min','2024']));if(recent.humanEvidence.summary.games!==3)throw new Error('year filter wrong');
 const whiteWins=JSON.parse(run(process.execPath,[QUERY,'position','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--result','1-0']));if(whiteWins.humanEvidence.summary.games!==4||whiteWins.humanEvidence.summary.whiteWins!==4)throw new Error('result filter wrong');
 const opening=JSON.parse(run(process.execPath,[QUERY,'opening','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--depth','2']));const branches=opening.explorer.variationTree.moves;const trans=branches.flatMap(x=>x.child?.moves??[]).some(x=>x.nextPositionHash===fx.h3&&x.transposition);if(!trans)throw new Error('transposition marking failed');
 const search=JSON.parse(run(process.execPath,[QUERY,'opening-search','--root',evidence,'--corpus-root',corpus,'--eco','B20']));if(!search.results.length)throw new Error('ECO search failed');
 const cmp=JSON.parse(run(process.execPath,[QUERY,'compare','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0,'--user-moves','{"d2d4":7,"e2e4":3}']));if(cmp.status!=='OK'||cmp.userSampleGames!==10||cmp.moves[0].move!=='d2d4')throw new Error('user-vs-corpus failed');
 const bench=JSON.parse(run(process.execPath,[QUERY,'benchmark','--root',evidence,'--corpus-root',corpus,'--hash',fx.h0]));if(bench.status!=='OK'||bench.queries!==100||bench.p95Ms==null)throw new Error('benchmark failed');
 const missing=JSON.parse(run(process.execPath,[QUERY,'position','--root',join(base,'missing'),'--corpus-root',corpus,'--hash',fx.h0]));if(missing.status!=='UNAVAILABLE')throw new Error('fallback state failed');
 run('tsc',['-p',join(PHASE,'tsconfig.core.json'),'--pretty','false']);
 console.log(JSON.stringify({PASS:true,games:p.humanEvidence.summary.games,topMove:p.humanEvidence.candidateMoves[0],strongGames:strong.humanEvidence.summary.games,rapidGames:rapid.humanEvidence.summary.games,recentGames:recent.humanEvidence.summary.games,transpositionAware:true,engineSeparated:p.engineEvidence.evidenceType,benchmarkP95Ms:bench.p95Ms},null,2));
}finally{rmSync(base,{recursive:true,force:true});}
