#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
const ROOT=resolve(process.cwd());
const PROJECT=resolve(ROOT,'../..');
const SRC=join(ROOT,'src');
const failures=[]; const passes=[];
function ok(name, cond, detail=''){ (cond?passes:failures).push(`${cond?'PASS':'BLOCK'} ${name}${detail?` — ${detail}`:''}`); }
function text(rel){ return readFileSync(join(ROOT,rel),'utf8'); }
function files(dir,out=[]){ for(const n of readdirSync(dir)){const p=join(dir,n); const st=statSync(p); if(st.isDirectory())files(p,out); else out.push(p);} return out; }

ok('Reference Explorer page exists', existsSync(join(SRC,'pages/ReferenceExplorerPage.tsx')));
ok('Reference position panel exists', existsSync(join(SRC,'components/corpus/ReferencePositionPanel.tsx')));
ok('Runtime corpus repository exists', existsSync(join(SRC,'corpus/runtime-repository.ts')));
ok('HTTP corpus query gateway exists', existsSync(join(SRC,'corpus/http-query-gateway.ts')));
const routes=text('src/routes/route-tree.tsx');
ok('Reference route registered', routes.includes('path: "/reference"') && routes.includes('ReferenceExplorerPage'));
const deep=text('src/components/analysis/DeepAnalysisPanel.tsx');
ok('Analysis exposes reference evidence', deep.includes('value="reference"') && deep.includes('<ReferencePositionPanel fen={fen} />'));
const registry=text('src/data/intelligence-directory.ts');
ok('Intelligence directory exposes Reference Explorer', registry.includes('id: "reference-explorer"') && registry.includes('href: "/reference"'));
const repo=text('src/corpus/runtime-repository.ts');
ok('Runtime requires storage and query endpoints', repo.includes('VITE_CORPUS_STORAGE_BASE_URL') && repo.includes('VITE_CORPUS_QUERY_BASE_URL'));
ok('Runtime hashes normalized FEN', repo.includes('crypto.subtle.digest("SHA-256"') && repo.includes('slice(0, 4)'));
for(const tier of ['10m','25m','50m','100m']) ok(`${tier} production config exists`, existsSync(join(PROJECT,'training/phase5-corpus',`${tier}-production-config.json`)));
const q=JSON.parse(text('src/data/corpus/phase6-production-qualification.json'));
ok('No fabricated production corpus claim', q.corpus?.productionComplete===false && q.claims?.mayClaim100MCorpus===false);
ok('Bulk corpus remains outside app package', text('src/data/corpus/phase48a-corpus-manifest.json').includes('"bulkDataBundledWithApplication": false'));
ok('.old stable backend baseline preserved', existsSync(join(PROJECT,'.old','src','backend','dist','backend.most')));

const tsx=files(SRC).filter(p=>p.endsWith('.tsx'));
let phaseUi=[]; let jargon=[];
for(const p of tsx){ const s=readFileSync(p,'utf8'); const rel=p.slice(ROOT.length+1); if(/>\s*Phase\s+\d|"Phase\s+\d/.test(s)) phaseUi.push(rel); if(/WASM|SharedArrayBuffer|existing implementation|full-asset manifest|worker initializes|UCI options/.test(s)) jargon.push(rel); }
ok('Phase labels removed from player UI', phaseUi.length===0, phaseUi.join(', '));
ok('Implementation jargon removed from normal player UI', jargon.length===0, jargon.join(', '));
const p4=text('src/components/analysis/EngineReadinessPanel.tsx');
ok('Engine status is player-facing', p4.includes('Analysis strength') && !p4.includes('logical cores') && !p4.includes('full-asset'));
const dir=text('src/components/intelligence/IntelligenceDirectory.tsx');
const intelligenceCopy=text('src/i18n/intelligence-ui.ts');
ok('Directory copy is player-facing', !dir.includes('existing implementation') && intelligenceCopy.includes('what you want to improve'));

console.log([...passes,...failures].join('\n'));
console.log(`\nPhase 5 corpus/reference audit: ${passes.length} PASS / ${failures.length} BLOCK`);
if(failures.length) process.exit(1);
