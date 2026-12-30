#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const originArg = process.argv.find((x) => x.startsWith('--origin='));
const origin = (originArg ? originArg.slice(9) : process.env.CHESSANVIL_ORIGIN || 'https://chessanvil.com').replace(/\/+$/,'');
const outArg = process.argv.find((x) => x.startsWith('--json='));
const out = outArg ? resolve(outArg.slice(7)) : resolve(process.cwd().endsWith('src/frontend') ? '../..' : '.', 'CHESSANVIL_PHASE8_LIVE_PWA.json');
const timeout = Number(process.env.CHESSANVIL_CRAWL_TIMEOUT_MS || 10000);
const headers = { 'user-agent':'Mozilla/5.0 (compatible; ChessMettlePhase8Certification/1.0; +https://chessanvil.com/)' };
async function get(path) {
  try {
    const r = await fetch(`${origin}${path}`, { redirect:'manual', headers, signal:AbortSignal.timeout(timeout) });
    return { path, status:r.status, headers:Object.fromEntries(r.headers.entries()), text:await r.text() };
  } catch (e) {
    return { path, status:0, headers:{}, text:'', error:`${e?.name || 'Error'}: ${e?.message || String(e)}` };
  }
}
const [home, manifest, sw, offline, invalid, ads] = await Promise.all([
  get('/'), get('/site.webmanifest'), get('/sw.js'), get('/offline.html'), get('/__phase8-certification-404__'), get('/ads.txt')
]);
const allNetworkUnavailable=[home,manifest,sw,offline,invalid].every((r)=>r.status===0);
if(allNetworkUnavailable){
  const result={generatedAt:new Date().toISOString(),origin,status:'REVIEW',issues:[],review:['deployed origin is unreachable from this execution environment'],checks:{home:0,manifest:0,serviceWorker:0,offline:0,true404:0,adsTxt:ads.status||0}};
  writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  process.exit(2);
}
const issues=[];
if (home.status !== 200) issues.push(`home is ${home.status || home.error}`);
if (manifest.status !== 200) issues.push(`site.webmanifest is ${manifest.status || manifest.error}`);
if (sw.status !== 200) issues.push(`sw.js is ${sw.status || sw.error}`);
if (offline.status !== 200) issues.push(`offline.html is ${offline.status || offline.error}`);
if (invalid.status !== 404) issues.push(`unknown route must be true 404, got ${invalid.status || invalid.error}`);
if (invalid.text && /rel=["']canonical/i.test(invalid.text)) issues.push('404 body contains canonical');
if (invalid.text && /application\/ld\+json/i.test(invalid.text)) issues.push('404 body contains JSON-LD');
let manifestJson=null;
try { manifestJson=JSON.parse(manifest.text); } catch { if (manifest.status===200) issues.push('manifest is not valid JSON'); }
if (manifestJson && (manifestJson.scope !== '/' || !manifestJson.id)) issues.push('manifest missing stable id/scope');
for (const token of ['/account','/analysis','/training','/play','/mistakes']) if (!sw.text.includes(token)) issues.push(`service worker private-path exclusion missing ${token}`);
if (/pagead2\.googlesyndication\.com/.test(sw.text)) issues.push('service worker must not cache provider origin');
if (!/noindex\s*,?\s*nofollow/i.test(offline.text)) issues.push('offline page must be noindex,nofollow');
const result={generatedAt:new Date().toISOString(),origin,status:issues.length?'BLOCK':'PASS',issues,checks:{home:home.status,manifest:manifest.status,serviceWorker:sw.status,offline:offline.status,true404:invalid.status,adsTxt:ads.status}};
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
if(issues.length) process.exit(1);
