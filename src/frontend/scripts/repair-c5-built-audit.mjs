#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanContentForForbiddenHosts } from './check-forbidden-hosts.mjs';
const frontend=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const root=path.resolve(frontend,'../..');const dist=path.join(frontend,'dist');
const checks=[];const check=(name,pass,detail)=>{checks.push({name,pass:Boolean(pass),...(detail?{detail}:{})});console.log(`${pass?'PASS':'FAIL'} ${name}`)};
const exists=p=>fs.existsSync(path.join(dist,p));
check('dist exists',fs.existsSync(dist));
if(!fs.existsSync(dist)){process.exit(1)}
const walk=d=>fs.readdirSync(d).flatMap(n=>{const f=path.join(d,n);return fs.statSync(f).isDirectory()?walk(f):[f]});const files=walk(dist);
check('index emitted',exists('index.html'));
check('web manifest emitted',exists('site.webmanifest'));
check('service worker emitted',exists('sw.js'));
check('offline shell emitted',exists('offline.html'));
check('env contract emitted',exists('env.json'));
check('no production source maps',!files.some(f=>f.endsWith('.map')));
let forbidden=[];for(const f of files.filter(f=>/\.(?:js|mjs|cjs|html|css|json|xml|txt)$/.test(f))){for(const v of scanContentForForbiddenHosts(fs.readFileSync(f,'utf8')))forbidden.push({file:path.relative(dist,f),...v})}
check('no temporary/development endpoints in output',forbidden.length===0,forbidden.length?forbidden:undefined);
let manifest=null;try{manifest=JSON.parse(fs.readFileSync(path.join(dist,'site.webmanifest'),'utf8'))}catch{}
check('manifest is valid JSON',Boolean(manifest));if(manifest){check('manifest scope is root',manifest.scope==='/');check('manifest has stable id',typeof manifest.id==='string'&&manifest.id.length>0)}
const sw=exists('sw.js')?fs.readFileSync(path.join(dist,'sw.js'),'utf8'):'';for(const token of ['/account','/analysis','/training','/play','/mistakes'])check(`service worker excludes ${token}`,sw.includes(token));
const offline=exists('offline.html')?fs.readFileSync(path.join(dist,'offline.html'),'utf8'):'';check('offline shell is noindex',/noindex\s*,?\s*nofollow/i.test(offline));
const perfPath=path.join(dist,'chessmettle-performance-report.json');let perf=null;try{perf=JSON.parse(fs.readFileSync(perfPath,'utf8'))}catch{}
check('performance report emitted',Boolean(perf));if(perf){check('performance report has current schema',perf.schema==='chessmettle.bundle-performance.v2');check('performance report has no source maps',perf.sourceMapCount===0);check('app JS within budget',perf.appJavaScriptBytes<=perf.thresholds.appJavaScriptBytes);check('largest JS within raw budget',perf.largestJavaScript?.bytes<=perf.thresholds.largestJavaScriptBytes);check('largest JS within gzip budget',(perf.largestJavaScript?.gzipBytes??Infinity)<=perf.thresholds.largestJavaScriptGzipBytes);check('CSS within budget',perf.cssBytes<=perf.thresholds.cssBytes)}
const pass=checks.filter(x=>x.pass).length;const report={schema:'chessmettle.repair-c5-built-audit.v1',generatedAt:new Date().toISOString(),pass:pass===checks.length,passCount:pass,total:checks.length,checks};fs.writeFileSync(path.join(root,'CHESSMETTLE_REPAIR_C5_BUILT_AUDIT.json'),JSON.stringify(report,null,2)+'\n');console.log(`\nRepair C5 built audit: ${pass}/${checks.length} PASS`);if(!report.pass)process.exit(1);
