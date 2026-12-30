#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { resolve, join } from 'node:path';
import { positionHash, normalizeFen } from './lib.mjs';
function arg(name,fallback=null){const i=process.argv.indexOf(`--${name}`);return i>=0?process.argv[i+1]:fallback;}
const root=resolve(arg('root','.')); const kind=arg('kind'); const limit=Math.max(1,Math.min(100,Number(arg('limit','20'))));
if(kind==='puzzles'){
 const db=new DatabaseSync(join(root,'puzzles.sqlite'),{readOnly:true}); const ratingMin=Number(arg('rating-min','0'));const ratingMax=Number(arg('rating-max','9999'));const theme=arg('theme','');
 const rows=db.prepare('SELECT data FROM puzzles WHERE rating BETWEEN ? AND ? ORDER BY rating,id LIMIT ?').all(ratingMin,ratingMax,limit).map(r=>JSON.parse(r.data)).filter(r=>!theme||r.themes.includes(theme)); console.log(JSON.stringify({state:'AVAILABLE',rows},null,2));db.close();
}else if(kind==='evaluations'){
 const fen=normalizeFen(arg('fen'));const hash=arg('hash',positionHash(fen));const db=new DatabaseSync(join(root,'evaluations.sqlite'),{readOnly:true});const all=db.prepare('SELECT data FROM evaluations WHERE hash=? ORDER BY depth DESC,nodes DESC LIMIT ?').all(hash,limit).map(r=>JSON.parse(r.data)); const exact=all.filter(r=>r.normalizedFEN===fen); console.log(JSON.stringify(exact.length?{state:'AVAILABLE',rows:exact}:all.length?{state:'HASH_COLLISION',rows:[]}:{state:'UNAVAILABLE',rows:[]},null,2));db.close();
}else throw new Error('--kind puzzles|evaluations required');
