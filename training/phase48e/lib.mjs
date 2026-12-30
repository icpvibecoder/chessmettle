import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { once } from 'node:events';
import { dirname, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import readline from 'node:readline';

export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
export function sha256Text(text) { return createHash('sha256').update(text).digest('hex'); }
export function sha256File(path) { return createHash('sha256').update(readFileSync(path)).digest('hex'); }
export function normalizeFen(fen) {
  const fields = String(fen).trim().split(/\s+/);
  if (fields.length < 4) throw new Error(`invalid FEN: ${fen}`);
  return fields.slice(0, 4).join(' ');
}
export function positionHash(fen) { return sha256Text(normalizeFen(fen)); }
export function assertExternalOutput(root, output) {
  const rr = resolve(root); const oo = resolve(output);
  if (oo === rr || oo.startsWith(rr + sep)) throw new Error('Phase 48E bulk output must be outside the ChessAnvil source tree');
}
export async function* openLines(input) {
  let stream;
  if (input.endsWith('.zst')) {
    const child = spawn('zstd', ['-dc', input], { stdio: ['ignore', 'pipe', 'inherit'] });
    stream = child.stdout;
    child.on('error', e => stream.destroy(e));
  } else stream = createReadStream(input);
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of rl) yield line;
}
export function csvRow(line) {
  const out=[]; let cell=''; let quoted=false;
  for (let i=0;i<line.length;i++) {
    const ch=line[i];
    if (ch==='"') {
      if (quoted && line[i+1]==='"') { cell+='"'; i++; }
      else quoted=!quoted;
    } else if (ch===',' && !quoted) { out.push(cell); cell=''; }
    else cell+=ch;
  }
  out.push(cell); return out;
}
export function materialPattern(fen) {
  const board=normalizeFen(fen).split(' ')[0];
  const pieces='PNBRQpnbrq';
  const counts={}; for (const p of pieces) counts[p]=(board.match(new RegExp(p,'g'))||[]).length;
  return `W:P${counts.P}N${counts.N}B${counts.B}R${counts.R}Q${counts.Q}|B:P${counts.p}N${counts.n}B${counts.b}R${counts.r}Q${counts.q}`;
}
export function pawnStructure(fen) {
  const board=normalizeFen(fen).split(' ')[0];
  const rows=board.split('/');
  const filesW=Array(8).fill(0), filesB=Array(8).fill(0);
  for (const row of rows) { let f=0; for (const ch of row) { if (/\d/.test(ch)) f+=Number(ch); else { if(ch==='P') filesW[f]++; if(ch==='p') filesB[f]++; f++; } } }
  const label=(a)=>{ const doubled=a.filter(x=>x>1).length; const islands=a.reduce((n,x,i)=>n+(x>0&&(i===0||a[i-1]===0)?1:0),0); return `pawns${a.reduce((x,y)=>x+y,0)}-doubled${doubled}-islands${islands}`; };
  return `W:${label(filesW)}|B:${label(filesB)}`;
}
export function dnaFeatures(fen) {
  const [board, turn, castling]=normalizeFen(fen).split(' ');
  const queens=(board.match(/[Qq]/g)||[]).length;
  const rooks=(board.match(/[Rr]/g)||[]).length;
  return [`turn:${turn}`, `queens:${queens}`, `rooks:${rooks}`, `castling:${castling==='-'?'none':'available'}`];
}
export function mapSkills(themes) {
  const map={ fork:'tactical.fork', pin:'tactical.pin', skewer:'tactical.skewer', mate:'tactical.mating_net', mateIn1:'tactical.mate', mateIn2:'tactical.mate', endgame:'endgame.calculation', opening:'opening.tactics', defensiveMove:'defense.accuracy', quietMove:'calculation.quiet_move', sacrifice:'calculation.sacrifice' };
  return [...new Set(themes.map(t=>map[t]).filter(Boolean))];
}
export function weaknessCategories(themes) { return mapSkills(themes).map(x=>`weakness:${x}`); }
export function ensureDir(path) { mkdirSync(path,{recursive:true}); }
export async function writeJsonlZst(path, rows, level=10) {
  ensureDir(dirname(path));
  const child=spawn('zstd',[`-${level}`,'-q','-c'],{stdio:['pipe','pipe','inherit']});
  const out=createWriteStream(path); child.stdout.pipe(out);
  for (const row of rows) if (!child.stdin.write(JSON.stringify(row)+'\n')) await once(child.stdin,'drain');
  child.stdin.end(); await once(out,'finish');
  return { path, sha256: sha256File(path), records: rows.length };
}
export function loadFrequencyFile(path) {
  const m=new Map(); if(!path || !existsSync(path)) return m;
  for (const line of readFileSync(path,'utf8').split(/\r?\n/)) if(line.trim()){ const r=JSON.parse(line); m.set(r.positionHash??positionHash(r.normalizedFEN), Number(r.games??r.count??0)); }
  return m;
}
