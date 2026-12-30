#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const S=fileURLToPath(new URL('.',import.meta.url)); const F=join(S,'..'); const R=join(F,'..','..');
const reg=JSON.parse(readFileSync(join(F,'src','data','i18n','multilingual-registry.json'),'utf8'));
const localManifest=JSON.parse(readFileSync(join(F,'public','phase47-route-manifest.json'),'utf8'));
const policy=JSON.parse(readFileSync(join(F,'public','multilingual-url-policy.json'),'utf8'));
const site=JSON.parse(readFileSync(join(F,'src','config','site.json'),'utf8'));
const originArg=process.argv.find(x=>x.startsWith('--origin=')); const ORIGIN=(originArg?originArg.slice(9):site.productionOrigin).replace(/\/+$/,'');
const OUT_CSV=process.argv.find(x=>x.startsWith('--csv='))?.slice(6) || join(R,'CHESSANVIL-MULTILINGUAL-LIVE-URL-AUDIT.csv');
const OUT_JSON=process.argv.find(x=>x.startsWith('--json='))?.slice(7) || join(R,'MULTILINGUAL_LIVE_CRAWL.json');
const TIMEOUT=Number(process.env.CHESSANVIL_CRAWL_TIMEOUT_MS||8000);
const ua='Mozilla/5.0 (compatible; ChessMettleLiveCertification/1.0; +https://chessanvil.com/)';
const localeCfg=reg.locales;
const routeByUrl=new Map(localManifest.routes.map(r=>[`${ORIGIN}${r.path}`,r]));
const legacyPolicyByUrl=new Map(policy.legacy.map(r=>[r.url.replace(site.productionOrigin,ORIGIN),r]));
const invalidSamples=Object.entries(localeCfg).filter(([,c])=>c.enabled&&c.publicationState==='PUBLISHED').flatMap(([locale,c])=>[
  `${ORIGIN}/${c.urlPrefix}/__live-certification-invalid__`,
  `${ORIGIN}/${c.urlPrefix}/openings/__invalid__`,
]).concat(`${ORIGIN}/__live-certification-invalid__`);
const expected=[...new Set([...policy.legacy.map(x=>x.url.replace(site.productionOrigin,ORIGIN)),...localManifest.routes.map(x=>`${ORIGIN}${x.path}`),...invalidSamples])];

const csvEsc=(v)=>{const s=String(v??'');return /[",\n]/.test(s)?`"${s.replaceAll('"','""')}"`:s;};
const text=(html,tag)=>html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`,'i'))?.[1]?.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()??'';
const attr=(html,tag,attrName,selector='')=>{
  const re=new RegExp(`<${tag}\\b([^>]*)>`,'gi'); for(const m of html.matchAll(re)){const attrs=m[1]; if(selector && !new RegExp(selector,'i').test(attrs)) continue; const a=attrs.match(new RegExp(`${attrName}=["']([^"']*)["']`,'i')); if(a)return a[1];} return '';
};
function parse(html,url){
  const title=text(html,'title'); const h1=text(html,'h1');
  const description=attr(html,'meta','content',"name=['\"]description['\"]");
  const robots=attr(html,'meta','content',"name=['\"]robots['\"]");
  const canonical=attr(html,'link','href',"rel=['\"]canonical['\"]");
  const htmlTag=html.match(/<html\b([^>]*)>/i)?.[1]??'';
  const lang=htmlTag.match(/lang=["']([^"']+)/i)?.[1]??''; const dir=htmlTag.match(/dir=["']([^"']+)/i)?.[1]??'';
  const hreflangs=[...html.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']/gi)].map(m=>`${m[1]}=${m[2]}`);
  const jsonld=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
  const inLanguage=[...jsonld.join('\n').matchAll(/"inLanguage"\s*:\s*"([^"]+)"/g)].map(m=>m[1]);
  const body=text(html,'main'); const breadcrumbs=/aria-label=["']Breadcrumb/i.test(html);
  const internalLinks=[...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].map(m=>m[1]).filter(h=>h.startsWith('/')||h.startsWith(ORIGIN));
  return {title,description,canonical,hreflangs:hreflangs.join('|'),lang,dir,h1,bodyChars:body.length,breadcrumbs,jsonLdCount:jsonld.length,inLanguage:[...new Set(inLanguage)].join('|'),internalLinkCount:new Set(internalLinks).size,robots,_internalLinks:[...new Set(internalLinks)]};
}
async function fetchOne(url,userAgent=ua){
  try{
    const res=await fetch(url,{redirect:'manual',headers:{'user-agent':userAgent,'accept':'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(TIMEOUT)});
    const location=res.headers.get('location')||''; const ct=res.headers.get('content-type')||''; const html=ct.includes('text/html')?await res.text():'';
    return {url,status:res.status,redirect:location,error:'',...parse(html,url)};
  }catch(e){return {url,status:'',redirect:'',error:`${e?.name||'Error'}: ${e?.message||String(e)}`,title:'',description:'',canonical:'',hreflangs:'',lang:'',dir:'',h1:'',bodyChars:0,breadcrumbs:false,jsonLdCount:0,inLanguage:'',internalLinkCount:0,robots:'',_internalLinks:[]};}
}

// One connectivity probe prevents hundreds of identical DNS failures while still
// producing one audit row per expected live URL.
const probe=await fetchOne(`${ORIGIN}/`);
let rows=[]; let networkUnavailable=!probe.status && probe.error;
if(networkUnavailable){ rows=expected.map(url=>({url,status:'',redirect:'',error:`NETWORK_UNAVAILABLE: ${probe.error}`,title:'',description:'',canonical:'',hreflangs:'',lang:'',dir:'',h1:'',bodyChars:0,breadcrumbs:false,jsonLdCount:0,inLanguage:'',internalLinkCount:0,robots:'',_internalLinks:[]})); }
else{
  // Verify the deployed sitemap index and child sitemaps, then crawl the union.
  const liveIndex=await fetchOne(`${ORIGIN}/sitemap.xml`);
  let liveSitemapUrls=[];
  if(liveIndex.status===200){
    try{
      const indexRes=await fetch(`${ORIGIN}/sitemap.xml`,{headers:{'user-agent':ua},signal:AbortSignal.timeout(TIMEOUT)});
      const indexXml=await indexRes.text();
      const children=[...indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
      for(const child of children){
        try{const rr=await fetch(child,{headers:{'user-agent':ua},signal:AbortSignal.timeout(TIMEOUT)}); const xml=await rr.text(); liveSitemapUrls.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));}catch{}
      }
    }catch{}
  }
  for(const u of liveSitemapUrls) if(!expected.includes(u)) expected.push(u);
  const concurrency=8; let i=0; rows=new Array(expected.length);
  async function worker(){while(true){const n=i++; if(n>=expected.length)return; rows[n]=await fetchOne(expected[n]);}}
  await Promise.all(Array.from({length:concurrency},worker));
  // Representative crawler-UA checks are appended, not substituted for the complete crawl.
  const samples=localManifest.locales.slice(0,Math.min(localManifest.locales.length,6)).flatMap(l=>{
    const r=localManifest.routes.find(x=>x.locale===l.locale); return r?[`${ORIGIN}${r.path}`]:[];
  });
  for(const bot of ['Googlebot/2.1 (+http://www.google.com/bot.html)','bingbot/2.0 (+http://www.bing.com/bingbot.htm)','YandexBot/3.0']) for(const u of samples.slice(0,2)){const rr=await fetchOne(u,bot); rr.url=`${u} [UA:${bot.split('/')[0]}]`; rows.push(rr);}
}

const issues=[];
for(const row of rows){
  const raw=row.url.split(' [UA:')[0]; const expectedRoute=routeByUrl.get(raw);
  const invalid=raw.includes('__live-certification-invalid__');
  if(invalid){if(row.status!==404) issues.push(`invalid route not 404: ${raw} -> ${row.status||row.error}`); continue;}
  if(!row.status){issues.push(`network failure ${raw}`); continue;}
  const legacyPolicy=legacyPolicyByUrl.get(raw);
  if(legacyPolicy){
    if(legacyPolicy.classification==='KEEP' && row.status!==200) issues.push(`legacy KEEP not 200: ${raw} -> ${row.status}`);
    if(legacyPolicy.classification==='301_TO_LOCALIZED_EQUIVALENT' && row.status!==301) issues.push(`legacy 301 policy mismatch: ${raw} -> ${row.status}`);
    if(legacyPolicy.classification==='404' && row.status!==404) issues.push(`legacy 404 policy mismatch: ${raw} -> ${row.status}`);
    if(legacyPolicy.classification==='GONE' && row.status!==410) issues.push(`legacy GONE policy mismatch: ${raw} -> ${row.status}`);
  }
  if(expectedRoute){
    const c=localeCfg[expectedRoute.locale];
    if(row.status!==200) issues.push(`published localized URL not 200: ${raw} -> ${row.status}`);
    if(row.canonical!==raw) issues.push(`canonical mismatch ${raw}: ${row.canonical}`);
    if(row.lang!==c.bcp47) issues.push(`lang mismatch ${raw}: ${row.lang}`);
    if((row.dir||'ltr')!==c.dir) issues.push(`dir mismatch ${raw}: ${row.dir}`);
    if(!row.h1||row.bodyChars<250) issues.push(`thin/missing H1 body ${raw}`);
    if(!row.inLanguage.split('|').includes(c.bcp47)) issues.push(`JSON-LD inLanguage mismatch ${raw}`);
    if(/noindex/i.test(row.robots)) issues.push(`published URL noindex ${raw}`);
    const expectedHref=expectedRoute.hreflang.map(x=>`${x.hreflang}=${x.href}`).sort();
    const actualHref=row.hreflangs?row.hreflangs.split('|').sort():[];
    if(expectedHref.join('|')!==actualHref.join('|')) issues.push(`hreflang graph mismatch ${raw}`);
  }
}
const rowByUrl=new Map(rows.map(r=>[r.url.split(' [UA:')[0],r]));
const brokenLinks=[];
for(const row of rows){
  for(const href of row._internalLinks??[]){
    let target; try{target=href.startsWith('http')?href:new URL(href,ORIGIN).href;}catch{continue;}
    if(!target.startsWith(ORIGIN)) continue;
    const tr=rowByUrl.get(target.replace(/\/$/,'')||`${ORIGIN}/`) ?? rowByUrl.get(target);
    if(tr && tr.status && Number(tr.status)>=400) brokenLinks.push(`${row.url} -> ${target} (${tr.status})`);
  }
}
issues.push(...brokenLinks.map(x=>`broken internal link ${x}`));
const headers=['url','status','redirect','error','title','description','canonical','hreflangs','lang','dir','h1','bodyChars','breadcrumbs','jsonLdCount','inLanguage','internalLinkCount','robots'];
writeFileSync(OUT_CSV,[headers.join(','),...rows.map(r=>headers.map(h=>csvEsc(r[h])).join(','))].join('\n')+'\n');
const statusDistribution={}; for(const r of rows){const k=String(r.status||'NETWORK_ERROR'); statusDistribution[k]=(statusDistribution[k]||0)+1;}
const result={generatedAt:new Date().toISOString(),origin:ORIGIN,networkUnavailable:Boolean(networkUnavailable),expectedUrlCount:expected.length,rowCount:rows.length,statusDistribution,issueCount:issues.length,brokenLinkCount:brokenLinks.length,issues,probeError:probe.error||null};
writeFileSync(OUT_JSON,JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(networkUnavailable||issues.length) process.exit(2);
