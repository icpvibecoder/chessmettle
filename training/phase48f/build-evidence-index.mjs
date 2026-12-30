#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { addObservation, initEvidenceDb, moverRating, partitionFor, ratingBucket, readRelease, shaFile, shaText, stable, yearOf } from './lib.mjs';

function die(m){console.error(`[phase48f] BLOCK ${m}`);process.exit(1);}
function inside(child,parent){child=resolve(child);parent=resolve(parent);return child===parent||child.startsWith(`${parent}${sep}`);}
function parse(a){const o={};for(let i=0;i<a.length;i++){const t=a[i];if(!t.startsWith('--'))die(`unexpected ${t}`);const k=t.slice(2);if(k==='force')o.force=true;else o[k]=a[++i];}return o;}
const a=parse(process.argv.slice(2));if(!a['corpus-root']||!a.output||!a.config)die('--corpus-root --output --config required');
const corpusRoot=resolve(a['corpus-root']), output=resolve(a.output), config=JSON.parse(readFileSync(resolve(a.config),'utf8'));
if(inside(output,resolve(dirname(new URL(import.meta.url).pathname),'..','..')))die('evidence output must remain outside ChessAnvil source tree');
if(config.schemaVersion!==1)die('config schemaVersion must be 1');if(![16,32,64,256].includes(Number(config.positionPartitions)))die('positionPartitions must be 16/32/64/256');
const release=readRelease(corpusRoot,a.version??null);if(existsSync(output)&&a.force)rmSync(output,{recursive:true,force:true});mkdirSync(join(output,'segments'),{recursive:true});
const refs=[];let totalPositions=0,totalEdges=0,totalGames=0;
for(const ref of release.activeSegments){
  const sourceBase=join(corpusRoot,ref.relativePath), sourceManifestPath=join(sourceBase,'segment.json'), gamesPath=join(sourceBase,'indexes','games.sqlite');
  if(!existsSync(sourceManifestPath)||!existsSync(gamesPath))die(`missing source segment files ${ref.segmentId}`);
  const sourceManifestSha=shaFile(sourceManifestPath);const evidenceId=`${ref.segmentId}-${shaText(`${config.evidenceVersion}|${sourceManifestSha}`).slice(0,12)}`;const outBase=join(output,'segments',evidenceId);mkdirSync(join(outBase,'indexes'),{recursive:true});
  const n=Number(config.positionPartitions), dbs={};for(let i=0;i<n;i++){const part=i.toString(16).padStart(n===256?2:1,'0');dbs[part]=initEvidenceDb(join(outBase,'indexes',`positions-${part}.sqlite`));dbs[part].exec('BEGIN');}
  const gdb=new DatabaseSync(gamesPath,{readOnly:true});let count=0;
  for(const row of gdb.prepare('SELECT game_num,record_json FROM games ORDER BY game_num').iterate()){
    const g=JSON.parse(row.record_json);if(!Array.isArray(g.positionHashes)||!Array.isArray(g.moves))continue;const seen=new Set(),year=yearOf(g),tc=g.timeControlBucket??'other';
    for(let ply=0;ply<g.positionHashes.length;ply++){
      const hash=g.positionHashes[ply];if(!hash||seen.has(hash))continue;seen.add(hash);const move=g.moves[ply]??null,nextHash=move?g.positionHashes[ply+1]??null:null;const rb=ratingBucket(moverRating(g,ply));const db=dbs[partitionFor(hash,n)];
      addObservation(db,{hash,move,nextHash,gameNum:Number(row.game_num),ply,ratingBucket:rb,timeBucket:tc,year,result:g.result,ECO:ply<=Number(config.openingAssociationMaxPly??30)?g.ECO:undefined,opening:ply<=Number(config.openingAssociationMaxPly??30)?g.opening:undefined,variation:ply<=Number(config.openingAssociationMaxPly??30)?g.variation:undefined});
    }
    count++;
  }
  gdb.close();for(const db of Object.values(dbs)){db.exec('COMMIT');totalPositions+=Number(db.prepare('SELECT COUNT(*) n FROM nodes').get().n);totalEdges+=Number(db.prepare('SELECT COUNT(*) n FROM edges').get().n);db.exec('PRAGMA optimize');db.close();}
  const files=[];for(let i=0;i<n;i++){const part=i.toString(16).padStart(n===256?2:1,'0'),p=join(outBase,'indexes',`positions-${part}.sqlite`);files.push({path:`indexes/positions-${part}.sqlite`,checksum:{algorithm:'SHA256',value:shaFile(p)}});}
  const manifest={schemaVersion:1,phase:'48F',kind:'POSITION_EVIDENCE_SEGMENT',evidenceVersion:config.evidenceVersion,sourceReleaseVersion:release.releaseVersion,sourceSegmentId:ref.segmentId,sourceSegmentManifestSha256:sourceManifestSha,positionPartitions:n,gameCount:count,createdAt:config.createdAt,files};writeFileSync(join(outBase,'segment.json'),JSON.stringify(manifest,null,2)+'\n');refs.push({evidenceSegmentId:evidenceId,sourceSegmentId:ref.segmentId,relativePath:relative(output,outBase),manifestSha256:shaFile(join(outBase,'segment.json')),gameCount:count});totalGames+=count;
}
const manifest={schemaVersion:1,phase:'48F',status:'COMPLETE',evidenceVersion:config.evidenceVersion,createdAt:config.createdAt,sourceCorpusRoot:corpusRoot,sourceReleaseVersion:release.releaseVersion,totalAccessibleGames:release.totalAccessibleGames??totalGames,activeEvidenceSegments:refs,positionPartitions:Number(config.positionPartitions),openingAssociationMaxPly:Number(config.openingAssociationMaxPly??30),recentTrendYears:Number(config.recentTrendYears??5),queryModel:'shared-position-graph-aggregate-cube-v1',humanEvidenceSeparateFromEngine:true,rawPgnScanAtQueryTime:false,totalSegmentPositionNodes:totalPositions,totalSegmentEdges:totalEdges};writeFileSync(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({status:'COMPLETE',segments:refs.length,totalAccessibleGames:manifest.totalAccessibleGames,positionNodes:totalPositions,edges:totalEdges},null,2));
