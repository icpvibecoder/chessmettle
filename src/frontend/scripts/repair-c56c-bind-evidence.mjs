#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root=path.resolve(process.cwd().endsWith('src/frontend')?path.resolve(process.cwd(),'../..'):process.cwd());
const arg=(name)=>process.argv.find(x=>x.startsWith(`--${name}=`))?.slice(name.length+3);
const sourceIdentity=arg('source-identity')||process.env.CHESSMETTLE_SOURCE_IDENTITY||'';
const archiveSha256=arg('archive-sha256')||process.env.CHESSMETTLE_RELEASE_ARCHIVE_SHA256||'';
const deployedOrigin=(arg('origin')||process.env.CHESSMETTLE_RELEASE_ORIGIN||'').replace(/\/+$/,'');
const out=path.resolve(arg('json')||path.join(root,'CHESSMETTLE_C5_6C_RELEASE_EVIDENCE.json'));
const files={
 official:'CHESSMETTLE_REPAIR_C5_OFFICIAL_GATES.json',
 built:'CHESSMETTLE_REPAIR_C5_BUILT_AUDIT.json',
 device:'CHESSMETTLE_REPAIR_R5_DEVICE_CERTIFICATION.json',
 r5Operator:'CHESSANVIL_PHASE8_OPERATOR_EVIDENCE_AUDIT.json',
 c5Operator:'CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE_AUDIT.json',
 live:'CHESSMETTLE_C5_6C_LIVE_ORIGIN.json',
 c5Source:'CHESSMETTLE_REPAIR_C5_SOURCE_AUDIT.json',
 c5Adversarial:'CHESSMETTLE_REPAIR_C5_ADVERSARIAL_PROBES.json',
 c56b:'CHESSMETTLE_C5_6B_SOURCE_AUDIT.json',
 c56c:'CHESSMETTLE_C5_6C_SOURCE_AUDIT.json',
};
const hex64=/^[a-f0-9]{64}$/i;if(!hex64.test(sourceIdentity))throw new Error('source identity must be a SHA-256 hex digest');if(!hex64.test(archiveSha256))throw new Error('release archive SHA-256 must be provided');
let u;try{u=new URL(deployedOrigin)}catch{throw new Error('deployed origin is invalid')};if(u.protocol!=='https:'||/caffeine\.xyz$|localhost$|^127\./i.test(u.hostname))throw new Error('deployed origin must be final HTTPS origin');
const evidenceFiles={};for(const [name,rel] of Object.entries(files)){const file=path.join(root,rel);if(!fs.existsSync(file))throw new Error(`missing evidence file: ${rel}`);const bytes=fs.readFileSync(file);evidenceFiles[name]={path:rel,sha256:createHash("sha256").update(bytes).digest('hex'),bytes:bytes.length};}
const baseline=path.join(root,'.old/src/backend/dist/backend.most');if(!fs.existsSync(baseline))throw new Error('predecessor backend baseline missing');
const result={schema:'chessmettle.c5.6c.release-evidence.v1',boundAt:new Date().toISOString(),sourceIdentity,archiveSha256:archiveSha256.toLowerCase(),deployedOrigin,baseline:{path:'.old/src/backend/dist/backend.most',sha256:createHash('sha256').update(fs.readFileSync(baseline)).digest('hex'),bytes:fs.statSync(baseline).size},evidenceFiles};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
