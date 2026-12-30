#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const S=fileURLToPath(new URL('.',import.meta.url)); const F=join(S,'..'); const P=join(F,'public');
const reg=JSON.parse(readFileSync(join(F,'src','data','i18n','multilingual-registry.json'),'utf8'));
const site=JSON.parse(readFileSync(join(F,'src','config','site.json'),'utf8')); const origin=site.productionOrigin.replace(/\/+$/,'');
const locales=Object.entries(reg.locales).filter(([,c])=>c.enabled&&c.publicationState==='PUBLISHED'&&c.seoApproved&&c.chessAccuracyApproved).map(([l])=>l);
const def=reg.locales[reg.defaultLocale];
const semanticEnglish=new Map();
for(const page of reg.pages){const c=page.locales?.[reg.defaultLocale]; if(page.state==='PUBLISHED'&&c?.publicationState==='PUBLISHED'&&c.seoApproved&&c.chessAccuracyApproved&&c.nativeLanguageApproved){const rel=String(c.route||'').replace(/^\/+|\/+$/g,''); const old=rel?`/${rel}`:'/'; const localized=rel?`/${def.urlPrefix}/${rel}`:`/${def.urlPrefix}`; semanticEnglish.set(old,{semanticPageId:page.id,localizedEquivalent:localized});}}
const legacyFiles=readdirSync(P).filter(n=>/^sitemap-[a-z0-9-]+\.xml$/.test(n)).sort();
const urls=[]; for(const name of legacyFiles){for(const m of readFileSync(join(P,name),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(m[1]);}
const unique=[...new Set(urls)].sort();
const records=unique.map(url=>{const path=url.startsWith(origin)?url.slice(origin.length)||'/':url; const mapped=semanticEnglish.get(path); return {url,path,classification:'KEEP',reason:mapped?'Legacy English URL remains established until a live one-hop migration is explicitly certified; an equivalent prefixed semantic page exists.':'Established legacy SEO URL retained; no verified localized replacement migration is being forced.',semanticPageId:mapped?.semanticPageId??null,localizedEquivalent:mapped?`${origin}${mapped.localizedEquivalent}`:null};});
const localized=reg.pages.flatMap(p=>locales.flatMap(locale=>{const c=p.locales?.[locale]; if(!c||c.publicationState!=='PUBLISHED'||!c.seoApproved||!c.chessAccuracyApproved||!c.nativeLanguageApproved)return[];const rel=String(c.route||'').replace(/^\/+|\/+$/g,'');const path=rel?`/${reg.locales[locale].urlPrefix}/${rel}`:`/${reg.locales[locale].urlPrefix}`;return[{url:`${origin}${path}`,path,classification:'KEEP',reason:'Published canonical localized URL',semanticPageId:p.id,locale}];}));
const out={schema:1,generatedAt:new Date().toISOString(),legacyUrlCount:records.length,localizedUrlCount:localized.length,policy:'Preserve legacy URLs until live replacement/redirect correctness is proven. Never mass-redirect unmatched URLs.',legacy:records,localized};
writeFileSync(join(P,'multilingual-url-policy.json'),JSON.stringify(out,null,2));
console.log(`[multilingual] legacy policy: ${records.length} legacy KEEP, ${localized.length} localized KEEP`);
