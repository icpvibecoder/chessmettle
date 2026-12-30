#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const frontend=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=path.resolve(frontend,'../..');
const arg=process.argv.find(x=>x.startsWith('--file='));
const required=process.argv.includes('--required');
const file=path.resolve(arg?arg.slice(7):(process.env.CHESSMETTLE_C5_OPERATOR_EVIDENCE||path.join(root,'CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE.json')));
const out=path.join(root,'CHESSMETTLE_REPAIR_C5_OPERATOR_EVIDENCE_AUDIT.json');
if(!fs.existsSync(file)){const r={schema:'chessmettle.repair-c5-operator-audit.v1',generatedAt:new Date().toISOString(),status:required?'BLOCK':'REVIEW',issues:required?[`operator evidence missing: ${file}`]:[],review:required?[]:[`operator evidence missing: ${file}`]};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));process.exit(required?1:2)}
const e=JSON.parse(fs.readFileSync(file,'utf8'));const issues=[];const need=(ok,msg)=>{if(!ok)issues.push(msg)};
let originOk=false;try{const u=new URL(e.deployedOrigin);originOk=u.protocol==='https:'&&!/(?:^|\.)(?:preview|staging|temp)(?:-|\.|$)|caffeine\.xyz$/i.test(u.hostname)&&u.hostname!=='localhost'&&!u.hostname.startsWith('127.')}catch{}
need(originOk,'deployedOrigin must be a final HTTPS non-temporary origin');
const matrix=Array.isArray(e.browserMatrix)?e.browserMatrix:[];
need(matrix.some(x=>x.platform==='android'&&x.pass===true),'Android browser qualification missing');
need(matrix.some(x=>x.platform==='desktop'&&x.engine==='chromium'&&x.pass===true),'desktop Chromium qualification missing');
need(matrix.some(x=>x.platform==='desktop'&&x.engine==='non-chromium'&&x.pass===true),'non-Chromium desktop qualification missing');
for(const [key,label] of [['internetIdentitySignInPass','Internet Identity sign-in'],['anonymousProtectedCallRejected','anonymous backend rejection'],['snapshotRoundTripPass','cloud snapshot round-trip'],['deleteRoundTripPass','account data deletion round-trip'],['crossPrincipalIsolationPass','cross-principal isolation']]) need(e.account?.[key]===true,`${label} not demonstrated`);
for(const [key,label] of [['keyboardNavigationPass','keyboard navigation'],['focusVisiblePass','visible focus'],['reducedMotionPass','reduced-motion behavior'],['screenReaderSmokePass','screen-reader smoke']]) need(e.accessibility?.[key]===true,`${label} not demonstrated`);
for(const [key,label] of [['installPass','PWA install'],['offlineResumePass','offline resume'],['updateRecoveryPass','service-worker update recovery']]) need(e.pwa?.[key]===true,`${label} not demonstrated`);
for(const [key,label] of [['quickWorkerLivePass','live Quick worker'],['cancelRecoveryPass','engine cancellation recovery'],['terminalOutcomePass','terminal position handling']]) need(e.engine?.[key]===true,`${label} not demonstrated`);
need(e.support?.deliveryPass===true,'support delivery path not demonstrated');
need(e.persistence?.localRoundTripPass===true,'local persistence round-trip not demonstrated');
need(e.persistence?.exportImportRoundTripPass===true,'portable export/import round-trip not demonstrated');
const result={schema:'chessmettle.repair-c5-operator-audit.v1',generatedAt:new Date().toISOString(),status:issues.length?'BLOCK':'PASS',issues,evidenceFile:file};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(issues.length)process.exit(1);
