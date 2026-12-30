#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const DIR=fileURLToPath(new URL(".",import.meta.url));
const F=join(DIR,".."); const D=join(F,"dist");
const failures=[]; const pass=[]; const ok=(n,c)=>c?pass.push(n):failures.push(n);
const read=(p)=>readFileSync(p,"utf8");
ok("PWA worker emitted",existsSync(join(D,"sw.js")));
ok("offline fallback emitted",existsSync(join(D,"offline.html"))&&/noindex,nofollow/.test(read(join(D,"offline.html"))));
const mf=join(D,"phase47-route-manifest.json"); ok("localized route manifest emitted",existsSync(mf));
if(existsSync(mf)){
 const m=JSON.parse(read(mf));
 ok("all localized routes emitted",m.routes.every((r)=>existsSync(join(D,r.path.slice(1),"index.html"))));
 const fr=m.routes.find((r)=>r.locale==="fr"&&r.kind==="feature"); if(fr){const h=read(join(D,fr.path.slice(1),"index.html"));ok("native French editorial review emitted",h.includes("Révision éditoriale")&&h.includes("Rédigé et relu"));}
}
for(const [path,token] of [["learn/what-is-en-passant/index.html","Worked move sequence"],["openings/london-system/index.html","Move-by-move checkpoint"],["openings/caro-kann/index.html","Move-by-move checkpoint"],["openings/sicilian-defense/index.html","Move-by-move checkpoint"]]) ok(`static depth:${path}`,existsSync(join(D,path))&&read(join(D,path)).includes(token));
let phaseHits=0; const walk=(dir)=>{for(const n of readdirSync(dir,{withFileTypes:true})){const p=join(dir,n.name);if(n.isDirectory())walk(p);else if(n.name.endsWith(".html")&&/\bPhase\s+(?:3\d|4\d)\b/.test(read(p)))phaseHits++;}}; walk(D); ok("no visitor-facing phase labels in emitted HTML",phaseHits===0);
const report={phase:7,mode:"built",passed:pass.length,failed:failures.length,passes:pass,failures}; console.log(JSON.stringify(report,null,2)); if(failures.length)process.exit(1);
