#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { assertExternalOutput, csvRow, dnaFeatures, materialPattern, mapSkills, normalizeFen, openLines, pawnStructure, positionHash, sha256File, stableStringify, weaknessCategories, writeJsonlZst } from './lib.mjs';
const HERE=dirname(fileURLToPath(import.meta.url)); const ROOT=resolve(HERE,'..','..');
function arg(name, fallback=null){ const i=process.argv.indexOf(`--${name}`); return i>=0?process.argv[i+1]:fallback; }
const input=arg('input'); const output=resolve(arg('output','phase48e-puzzles')); const configPath=arg('config',join(HERE,'config.example.json'));
if(!input) throw new Error('--input required'); assertExternalOutput(ROOT,output); mkdirSync(output,{recursive:true});
const config=JSON.parse(readFileSync(configPath,'utf8')); const pc=config.puzzles; const max=Number(arg('max',pc.maxRecords));
const build=spawnSync(process.execPath,[join(ROOT,'training/phase48b/scripts/build-rules-runtime.mjs')],{cwd:ROOT,encoding:'utf8'}); if(build.status!==0) throw new Error(build.stderr||build.stdout);
// Imported FENs expose a latent null-square assumption in allLegalMoves. Patch only the generated offline runtime; never mutate Phase 45/frontend source.
const runtimeController=join(ROOT,'training/phase48b/.runtime/chess/game-controller.js');
let runtimeText=readFileSync(runtimeController,'utf8');
runtimeText=runtimeText.replace('if (board[from].color !== color)', 'if (!board[from] || board[from].color !== color)');
writeFileSync(runtimeController,runtimeText);
const rules=await import(pathToFileURL(join(ROOT,'training/phase48b/.runtime/chess/game-controller.js')).href+`?v=${Date.now()}`);
function legalForState(state){ const [, , castling, enPassant]=state.fen.split(/\s+/); return rules.allLegalMoves(state.board,state.turn,enPassant,castling); }
function validateSequence(rawFen,moves,themes){
  let state=rules.createInitialState(rawFen); for(const uci of moves){ const parsed=rules.uciToMove(uci); if(!parsed) return {ok:false,reason:'invalid_uci'}; const legal=legalForState(state); const found=legal.find(m=>rules.moveToUci(m)===uci); if(!found)return {ok:false,reason:'illegal_solution'}; state=rules.applyGameMove(state,found); }
  if(themes.some(t=>/^mate(In\d+)?$/.test(t))){ const side=state.turn; if(!rules.inCheck(state.board,side)||legalForState(state).length!==0)return {ok:false,reason:'mate_theme_not_mate'}; }
  return {ok:true,state};
}
const db=new DatabaseSync(join(output,'puzzles.sqlite')); db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS puzzles(hash TEXT NOT NULL, fen TEXT NOT NULL, id TEXT PRIMARY KEY, rating INTEGER, themes TEXT, openingTags TEXT, materialPattern TEXT, pawnStructure TEXT, dna TEXT, skills TEXT, weaknesses TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS puzzle_themes(id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,value));
CREATE TABLE IF NOT EXISTS puzzle_openings(id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,value));
CREATE TABLE IF NOT EXISTS puzzle_dna(id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,value));
CREATE TABLE IF NOT EXISTS puzzle_skills(id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,value));
CREATE TABLE IF NOT EXISTS puzzle_weaknesses(id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,value));
CREATE INDEX IF NOT EXISTS puzzles_hash ON puzzles(hash); CREATE INDEX IF NOT EXISTS puzzles_rating ON puzzles(rating); CREATE INDEX IF NOT EXISTS puzzles_material ON puzzles(materialPattern); CREATE INDEX IF NOT EXISTS puzzles_pawn ON puzzles(pawnStructure);
CREATE INDEX IF NOT EXISTS themes_value ON puzzle_themes(value,id); CREATE INDEX IF NOT EXISTS openings_value ON puzzle_openings(value,id); CREATE INDEX IF NOT EXISTS dna_value ON puzzle_dna(value,id); CREATE INDEX IF NOT EXISTS skills_value ON puzzle_skills(value,id); CREATE INDEX IF NOT EXISTS weaknesses_value ON puzzle_weaknesses(value,id);`);
const insert=db.prepare('INSERT OR IGNORE INTO puzzles VALUES(?,?,?,?,?,?,?,?,?,?,?,?)'); const tagInsert={themes:db.prepare('INSERT OR IGNORE INTO puzzle_themes VALUES(?,?)'),openings:db.prepare('INSERT OR IGNORE INTO puzzle_openings VALUES(?,?)'),dna:db.prepare('INSERT OR IGNORE INTO puzzle_dna VALUES(?,?)'),skills:db.prepare('INSERT OR IGNORE INTO puzzle_skills VALUES(?,?)'),weaknesses:db.prepare('INSERT OR IGNORE INTO puzzle_weaknesses VALUES(?,?)')}; db.exec('BEGIN');
let header=true, read=0, accepted=0, illegal=0, malformed=0; const shards=[]; let rows=[]; let shard=0;
async function flush(){ if(!rows.length)return; const name=`puzzles-${String(shard++).padStart(5,'0')}.jsonl.zst`; const meta=await writeJsonlZst(join(output,name),rows,config.zstdLevel); shards.push({kind:'puzzles',file:name,checksum:{algorithm:'SHA256',value:meta.sha256},recordCount:meta.records,source:pc.sourceId,version:config.corpusVersion,schemaVersion:1,createdAt:config.createdAt}); rows=[]; }
for await(const line of openLines(input)){
 if(!line.trim())continue; if(header && line.startsWith('PuzzleId,')){header=false;continue;} header=false; read++; const c=csvRow(line); if(c.length<10){malformed++;continue;}
 const [id,rawFen,rawMoves,rating,rd,popularity,plays,themesRaw,,openingRaw]=c; const sourceMoves=rawMoves.trim().split(/\s+/).filter(Boolean); if(sourceMoves.length<2){malformed++;continue;}
 let normalized; try{normalized=normalizeFen(rawFen);}catch{malformed++;continue;}
 const themes=themesRaw.trim().split(/\s+/).filter(Boolean); const replay=validateSequence(rawFen,sourceMoves,themes); if(!replay.ok){illegal++;continue;}
 // Lichess puzzle semantics: apply the first opponent move; player solution starts at move 2.
 let presented=rules.createInitialState(rawFen); const premove=legalForState(presented).find(m=>rules.moveToUci(m)===sourceMoves[0]); if(!premove){illegal++;continue;} presented=rules.applyGameMove(presented,premove);
 const fen=normalizeFen(presented.fen); const record={sourceId:pc.sourceId,sourcePuzzleId:id,positionHash:positionHash(fen),normalizedFEN:fen,solution:sourceMoves.slice(1),moves:sourceMoves.slice(1),rating:Number(rating)||undefined,ratingDeviation:Number(rd)||undefined,popularity:Number(popularity)||0,plays:Number(plays)||0,themes,openingTags:openingRaw.trim().split(/\s+/).filter(Boolean),materialPattern:materialPattern(fen),pawnStructure:pawnStructure(fen),positionDnaFeatures:dnaFeatures(fen),curriculumSkills:mapSkills(themes),weaknessCategories:weaknessCategories(themes),source:'https://database.lichess.org/#puzzles',license:pc.license,datasetVersion:pc.datasetVersion,corpusVersion:config.corpusVersion};
 if((record.popularity??0)<pc.minimumPopularity || (record.plays??0)<pc.minimumPlays)continue;
 insert.run(record.positionHash,record.normalizedFEN,record.sourcePuzzleId,record.rating??null,JSON.stringify(record.themes),JSON.stringify(record.openingTags),record.materialPattern,record.pawnStructure,JSON.stringify(record.positionDnaFeatures),JSON.stringify(record.curriculumSkills),JSON.stringify(record.weaknessCategories),JSON.stringify(record));
 for(const v of record.themes)tagInsert.themes.run(record.sourcePuzzleId,v); for(const v of record.openingTags)tagInsert.openings.run(record.sourcePuzzleId,v); for(const v of record.positionDnaFeatures)tagInsert.dna.run(record.sourcePuzzleId,v); for(const v of record.curriculumSkills)tagInsert.skills.run(record.sourcePuzzleId,v); for(const v of record.weaknessCategories)tagInsert.weaknesses.run(record.sourcePuzzleId,v); rows.push(record); accepted++;
 if(accepted%1000===0){db.exec('COMMIT; BEGIN');} if(rows.length>=pc.shardRecords)await flush(); if(accepted>=max)break;
}
db.exec('COMMIT'); db.close(); await flush();
const manifest={schemaVersion:1,phase:'48E',kind:'puzzles',corpusVersion:config.corpusVersion,source:{sourceId:pc.sourceId,sourceUrl:'https://database.lichess.org/#puzzles',license:pc.license,licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',datasetVersion:pc.datasetVersion,retrievedAt:pc.retrievedAt},transformVersion:config.transformVersion,counts:{read,accepted,rejectedIllegal:illegal,rejectedMalformed:malformed},shards,index:{file:'puzzles.sqlite',checksum:{algorithm:'SHA256',value:sha256File(join(output,'puzzles.sqlite'))}},configHash:sha256File(configPath)}; writeFileSync(join(output,'manifest.json'),JSON.stringify(manifest,null,2)); console.log(JSON.stringify(manifest.counts));
