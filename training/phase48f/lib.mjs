import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const RATING_BUCKETS = ['<1200','1200-1599','1600-1899','1900-2199','2200-2399','2400+'];
export const TIME_BUCKETS = ['classical','rapid','blitz','bullet','other'];
export const RESULTS = ['1-0','0-1','1/2-1/2'];

export function stable(value){
  if(Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if(value && typeof value==='object') return `{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
export function shaText(text){return createHash('sha256').update(text).digest('hex');}
export function shaFile(path){return createHash('sha256').update(readFileSync(path)).digest('hex');}
export function normalizeFen(fen){return String(fen??'').trim().split(/\s+/).slice(0,4).join(' ');}
export function positionHash(fen){return shaText(normalizeFen(fen));}
export function averageRating(g){const x=[g.whiteRating,g.blackRating].filter(Number.isFinite);return x.length?Math.round(x.reduce((a,b)=>a+b,0)/x.length):null;}
export function moverRating(g,ply){if(Number.isFinite(g.whiteRating)&&Number.isFinite(g.blackRating)) return ply%2===0?g.whiteRating:g.blackRating;return averageRating(g);}
export function ratingBucket(r){if(!Number.isFinite(r))return 'unknown';if(r<1200)return '<1200';if(r<1600)return '1200-1599';if(r<1900)return '1600-1899';if(r<2200)return '1900-2199';if(r<2400)return '2200-2399';return '2400+';}
export function yearOf(g){const m=String(g.date??'').match(/^(\d{4})/);return m?Number(m[1]):null;}
export function resultCounts(result){return result==='1-0'?[1,0,0]:result==='0-1'?[0,0,1]:result==='1/2-1/2'?[0,1,0]:[0,0,0];}
export function partitionFor(hash,n){const width=n===256?2:1;return (parseInt(hash.slice(0,width),16)%n).toString(16).padStart(width,'0');}
export function readRelease(root,version=null){
  let v=version;
  if(!v){const cp=join(root,'catalog.json');if(existsSync(cp))v=JSON.parse(readFileSync(cp,'utf8')).activeRelease;}
  if(!v)throw new Error('no release version provided and no active release catalog found');
  const rp=join(root,'releases',v,'release.json');if(!existsSync(rp))throw new Error(`release manifest missing: ${rp}`);
  return JSON.parse(readFileSync(rp,'utf8'));
}
export function initEvidenceDb(path){
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;PRAGMA temp_store=MEMORY;
  CREATE TABLE IF NOT EXISTS nodes(hash TEXT PRIMARY KEY,games INTEGER,white_wins INTEGER,draws INTEGER,black_wins INTEGER);
  CREATE TABLE IF NOT EXISTS node_cube(hash TEXT,rating_bucket TEXT,time_bucket TEXT,year INTEGER,result TEXT,games INTEGER,white_wins INTEGER,draws INTEGER,black_wins INTEGER,PRIMARY KEY(hash,rating_bucket,time_bucket,year,result));
  CREATE INDEX IF NOT EXISTS nc_hash_dims ON node_cube(hash,rating_bucket,time_bucket,year,result);
  CREATE TABLE IF NOT EXISTS edges(hash TEXT,move TEXT,next_hash TEXT,games INTEGER,white_wins INTEGER,draws INTEGER,black_wins INTEGER,PRIMARY KEY(hash,move,next_hash));
  CREATE TABLE IF NOT EXISTS edge_cube(hash TEXT,move TEXT,next_hash TEXT,rating_bucket TEXT,time_bucket TEXT,year INTEGER,result TEXT,games INTEGER,white_wins INTEGER,draws INTEGER,black_wins INTEGER,PRIMARY KEY(hash,move,next_hash,rating_bucket,time_bucket,year,result));
  CREATE INDEX IF NOT EXISTS ec_hash_dims ON edge_cube(hash,rating_bucket,time_bucket,year,result,move,next_hash);
  CREATE TABLE IF NOT EXISTS position_games(hash TEXT,game_num INTEGER,ply INTEGER,rating_bucket TEXT,time_bucket TEXT,year INTEGER,result TEXT,PRIMARY KEY(hash,game_num));
  CREATE INDEX IF NOT EXISTS pg_hash_dims ON position_games(hash,rating_bucket,time_bucket,year,result,game_num);
  CREATE TABLE IF NOT EXISTS position_openings(hash TEXT,eco TEXT,opening TEXT,variation TEXT,games INTEGER,white_wins INTEGER,draws INTEGER,black_wins INTEGER,min_ply INTEGER,max_ply INTEGER,PRIMARY KEY(hash,eco,opening,variation));
  CREATE INDEX IF NOT EXISTS po_eco_hash ON position_openings(eco,hash);
  `);
  return db;
}
export function addObservation(db,{hash,move,nextHash,gameNum,ply,ratingBucket:rb,timeBucket,year,result,ECO,opening,variation}){
  const [w,d,b]=resultCounts(result); const y=Number.isFinite(year)?year:-1;
  db.prepare(`INSERT INTO nodes VALUES(?,1,?,?,?) ON CONFLICT(hash) DO UPDATE SET games=games+1,white_wins=white_wins+excluded.white_wins,draws=draws+excluded.draws,black_wins=black_wins+excluded.black_wins`).run(hash,w,d,b);
  db.prepare(`INSERT INTO node_cube VALUES(?,?,?,?,?,1,?,?,?) ON CONFLICT(hash,rating_bucket,time_bucket,year,result) DO UPDATE SET games=games+1,white_wins=white_wins+excluded.white_wins,draws=draws+excluded.draws,black_wins=black_wins+excluded.black_wins`).run(hash,rb,timeBucket??'other',y,result,w,d,b);
  db.prepare('INSERT OR IGNORE INTO position_games VALUES(?,?,?,?,?,?,?)').run(hash,gameNum,ply,rb,timeBucket??'other',y,result);
  if(move&&nextHash){
    db.prepare(`INSERT INTO edges VALUES(?,?,?,1,?,?,?) ON CONFLICT(hash,move,next_hash) DO UPDATE SET games=games+1,white_wins=white_wins+excluded.white_wins,draws=draws+excluded.draws,black_wins=black_wins+excluded.black_wins`).run(hash,move,nextHash,w,d,b);
    db.prepare(`INSERT INTO edge_cube VALUES(?,?,?,?,?,?,?,1,?,?,?) ON CONFLICT(hash,move,next_hash,rating_bucket,time_bucket,year,result) DO UPDATE SET games=games+1,white_wins=white_wins+excluded.white_wins,draws=draws+excluded.draws,black_wins=black_wins+excluded.black_wins`).run(hash,move,nextHash,rb,timeBucket??'other',y,result,w,d,b);
  }
  if(ECO||opening){const eco=ECO??'---',op=opening??'Unknown',v=variation??'';db.prepare(`INSERT INTO position_openings VALUES(?,?,?,?,1,?,?,?,?,?) ON CONFLICT(hash,eco,opening,variation) DO UPDATE SET games=games+1,white_wins=white_wins+excluded.white_wins,draws=draws+excluded.draws,black_wins=black_wins+excluded.black_wins,min_ply=MIN(min_ply,excluded.min_ply),max_ply=MAX(max_ply,excluded.max_ply)`).run(hash,eco,op,v,w,d,b,ply,ply);}
}
export function whereFor(filters={},alias=''){
  const p=alias?`${alias}.`:''; const parts=[],args=[];
  const arr=(v)=>Array.isArray(v)?v.filter(Boolean):v?[v]:[];
  const rb=arr(filters.ratingBuckets);if(rb.length){parts.push(`${p}rating_bucket IN (${rb.map(()=>'?').join(',')})`);args.push(...rb);}
  const tc=arr(filters.timeControls);if(tc.length){parts.push(`${p}time_bucket IN (${tc.map(()=>'?').join(',')})`);args.push(...tc);}
  const rs=arr(filters.results);if(rs.length){parts.push(`${p}result IN (${rs.map(()=>'?').join(',')})`);args.push(...rs);}
  if(filters.yearMin!=null){parts.push(`${p}year>=?`);args.push(Number(filters.yearMin));}
  if(filters.yearMax!=null){parts.push(`${p}year<=?`);args.push(Number(filters.yearMax));}
  return {sql:parts.length?` AND ${parts.join(' AND ')}`:'',args};
}
export function validateFilters(filters={}){
  for(const b of filters.ratingBuckets??[])if(!RATING_BUCKETS.includes(b))throw new Error(`unsupported rating bucket ${b}`);
  for(const b of filters.timeControls??[])if(!TIME_BUCKETS.includes(b))throw new Error(`unsupported time control ${b}`);
  for(const r of filters.results??[])if(!RESULTS.includes(r))throw new Error(`unsupported result ${r}`);
}
export function mergeStats(rows){return rows.reduce((a,r)=>({games:a.games+Number(r.games??0),whiteWins:a.whiteWins+Number(r.whiteWins??r.white_wins??0),draws:a.draws+Number(r.draws??0),blackWins:a.blackWins+Number(r.blackWins??r.black_wins??0)}),{games:0,whiteWins:0,draws:0,blackWins:0});}
