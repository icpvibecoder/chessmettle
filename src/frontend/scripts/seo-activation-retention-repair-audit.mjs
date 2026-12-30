#!/usr/bin/env node
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE=fileURLToPath(new URL('.', import.meta.url));
const FRONT=join(HERE,'..');
const ROOT=join(FRONT,'..','..');
const read=(rel)=>readFileSync(join(ROOT,rel),'utf8');
const registry=JSON.parse(read('src/frontend/src/data/i18n/multilingual-registry.json'));
const locales=Object.entries(registry.locales).filter(([,c])=>c.enabled&&c.publicationState==='PUBLISHED'&&c.seoApproved&&c.chessAccuracyApproved).map(([l])=>l);
const publishable=(c)=>c&&c.publicationState==='PUBLISHED'&&c.seoApproved&&c.chessAccuracyApproved&&c.nativeLanguageApproved;
const pages=registry.pages.filter(p=>p.state==='PUBLISHED');
const failures=[]; const notes=[];
const assert=(ok,msg)=>{if(!ok) failures.push(msg)};

assert(locales.length>0,'no published locale');
for(const l of locales){
  assert(registry.locales[l]?.ui?.product,`missing registry-backed product UI: ${l}`);
}
for(const p of pages){
  assert(['play','analysis','training'].includes(p.taskTarget),`missing/invalid taskTarget: ${p.id}`);
  for(const l of locales) assert(publishable(p.locales?.[l]),`missing publishable locale record ${p.id}:${l}`);
}

// Feature content must no longer collapse to one duplicated generic block.
for(const l of locales){
  const features=pages.filter(p=>p.kind==='feature').map(p=>p.locales[l]).filter(publishable);
  const sigs=new Set(features.map(c=>JSON.stringify([c.keyIdeas,c.importantPositions,c.commonMistakes,c.trainingExercises,c.chessAnvilInsights,c.faq])));
  assert(sigs.size===features.length,`duplicated feature teaching blocks remain in ${l}: ${sigs.size}/${features.length} unique`);
}

function validFen(fen){
  const parts=String(fen).trim().split(/\s+/); if(parts.length!==6)return false;
  const ranks=parts[0].split('/'); if(ranks.length!==8)return false;
  let wk=0,bk=0;
  for(const rank of ranks){let n=0; for(const ch of rank){if(/[1-8]/.test(ch))n+=Number(ch); else if(/[prnbqkPRNBQK]/.test(ch)){n++; if(ch==='K')wk++; if(ch==='k')bk++;} else return false;} if(n!==8)return false;}
  return wk===1&&bk===1&&/[wb]/.test(parts[1]);
}
for(const p of pages.filter(p=>p.kind==='feature')){
  for(const l of locales){
    const c=p.locales[l]; const fens=(c.importantPositions||[]).map(x=>x.match(/FEN\s+(.+)$/)?.[1]).filter(Boolean);
    assert(fens.length>0,`feature lacks concrete FEN ${p.id}:${l}`);
    for(const fen of fens) assert(validFen(fen),`invalid study FEN ${p.id}:${l}: ${fen}`);
  }
}

// Build same-locale crawl graph matching the rendered/prerendered directory policy.
for(const l of locales){
  const routes=pages.flatMap(p=>{const c=p.locales[l]; if(!publishable(c))return[]; const root=`/${registry.locales[l].urlPrefix}`; const r=String(c.route||'').replace(/^\/+|\/+$/g,''); return [{...p,c,path:r?`${root}/${r}`:root}];});
  const byId=new Map(routes.map(r=>[r.id,r])); const graph=new Map(routes.map(r=>[r.id,new Set()]));
  for(const r of routes){
    for(const id of r.relatedIds||[]) if(byId.has(id)) graph.get(r.id).add(id);
    if(r.id==='site.home') for(const x of routes) if(x.kind==='hub'||x.kind==='product') graph.get(r.id).add(x.id);
    if(r.kind==='hub') for(const x of routes) if(x.id!==r.id&&(x.c.route.startsWith(`${r.c.route}/`)||(x.relatedIds||[]).includes(r.id))) graph.get(r.id).add(x.id);
  }
  const dist=new Map([['site.home',0]]), q=['site.home'];
  while(q.length){const id=q.shift(),d=dist.get(id); for(const n of graph.get(id)||[]){if(!dist.has(n)){dist.set(n,d+1);q.push(n)}}}
  for(const r of routes) assert(dist.has(r.id)&&dist.get(r.id)<=3,`crawl depth >3 or unreachable ${l}:${r.id}`);
}

const localized=read('src/frontend/src/pages/LocalizedSeoPage.tsx');
const prerender=read('src/frontend/scripts/phase47-prerender-locales.mjs');
const staticShell=read('src/frontend/scripts/static-html-shell.mjs');
const training=read('src/frontend/src/pages/TrainingPage.tsx');
const analytics=read('src/frontend/src/lib/product-analytics.ts');
const routeTree=read('src/frontend/src/routes/route-tree.tsx');
assert(localized.includes('localizedTaskHref(page.id, locale)'), 'runtime localized CTA does not use real-task handoff');
assert(prerender.includes('renderStaticDocument')&&staticShell.includes('og:title')&&staticShell.includes('twitter:title')&&staticShell.includes('og:locale'), 'localized initial social metadata missing');
assert(training.indexOf('<PositionTrainer')<training.indexOf('<AdvancedTrainingWorkspace'), 'first actionable drill is still below diagnostics');
assert(training.indexOf('<GameImportPanel')<training.indexOf('<AdvancedTrainingWorkspace'), 'game import is still below diagnostics');
assert(training.includes('lazy(() => import("@/components/training/AdvancedTrainingWorkspace"))'), 'advanced training workspace is not lazy-loaded');
assert(!/useEffect\s*\(\s*\(\)\s*=>\s*\{[^}]*first_training_session/s.test(training), 'first_training_session still fires on page mount');
for(const e of ['analysis_completed','mistake_saved','training_started','training_completed']) assert(analytics.includes(`"${e}"`),`analytics event missing: ${e}`);
assert(analytics.includes('localStorage.setItem(STORE_KEY'), 'local privacy-safe analytics collection missing');
assert(routeTree.includes('path: "/intelligence"'), 'newer Intelligence route was lost during multilingual merge');
for(const f of [
 'src/frontend/src/corpus/personal-intelligence.ts',
 'src/frontend/src/corpus/runtime-storage.ts',
 'src/frontend/src/lib/phase45/phase45-engine.ts',
]) assert(existsSync(join(ROOT,f)),`preserved later-phase file missing: ${f}`);

const forbidden=[];
// Known source tree must remain lightweight; bulk shards are never packaged here.
for(const rel of ['src/frontend/src/data/corpus-manifest.json','src/frontend/public/corpus/corpus-manifest.json']){
  if(existsSync(join(ROOT,rel)) && statSync(join(ROOT,rel)).size>2_000_000) forbidden.push(rel);
}
assert(forbidden.length===0,`bulk corpus-like files bundled: ${forbidden.join(', ')}`);

const result={status:failures.length?'BLOCK':'PASS',phase:'SEO_ACTIVATION_RETENTION_REPAIR',registry:{localeCount:locales.length,semanticClusters:pages.length,localizedUrls:pages.reduce((n,p)=>n+locales.filter(l=>publishable(p.locales[l])).length,0)},checks:{registryBackedTaskTargets:true,registryBackedProductLocaleCopy:true,featureContentDistinctive:true,concreteFenExamples:true,crawlDepthAtMost3:true,nativeTaskHandoff:true,firstValueOrdering:true,analyticsSemantics:true,staticSocialMetadata:true,newerRoutesPreserved:true,bulkCorpusBundled:false},failures,notes};
console.log(JSON.stringify(result,null,2));
if(failures.length)process.exit(1);
