#!/usr/bin/env node
import { readFileSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const DIR=fileURLToPath(new URL(".",import.meta.url));
const F=join(DIR,"..");
const read=(p)=>readFileSync(join(F,p),"utf8");
const json=(p)=>JSON.parse(read(p));
const checks=[]; const fail=[];
function ok(name,condition,detail=""){checks.push({name,pass:Boolean(condition),detail}); if(!condition) fail.push(name);}
const registry=json("src/data/i18n/multilingual-registry.json");
const runtime=json("src/data/i18n/runtime-locales.json");
const publishedLocales=Object.entries(registry.locales).filter(([,c])=>c.enabled&&c.publicationState==="PUBLISHED"&&c.seoApproved&&c.chessAccuracyApproved).map(([id])=>id);
ok("runtime locale inventory matches authoritative registry",JSON.stringify(Object.keys(runtime.locales).sort())===JSON.stringify([...publishedLocales].sort()));
for(const locale of publishedLocales) ok(`native editorial review copy:${locale}`,Boolean(registry.locales[locale]?.ui?.editorial?.title&&registry.locales[locale]?.ui?.editorial?.correction));
for(const page of registry.pages.filter((p)=>p.state==="PUBLISHED")) for(const locale of publishedLocales){ const c=page.locales?.[locale]; if(c?.publicationState==="PUBLISHED"&&c.seoApproved&&c.chessAccuracyApproved&&c.nativeLanguageApproved) ok(`runtime equivalent:${page.id}:${locale}`,Boolean(runtime.paths?.[locale]?.[page.id])); }
ok("compact runtime manifest materially smaller",statSync(join(F,"src/data/i18n/runtime-locales.json")).size < statSync(join(F,"src/data/i18n/multilingual-registry.json")).size*0.4);
for(const p of ["src/components/layout/SiteHeader.tsx","src/components/layout/SiteFooter.tsx","src/components/layout/MobileNav.tsx","src/components/i18n/LanguageSwitcher.tsx","src/components/i18n/LanguageSuggestionBanner.tsx","src/i18n/locales.ts","src/i18n/product-handoff.ts"]){ const s=read(p); ok(`shared chrome avoids full page registry:${p}`,!s.includes("multilingual-registry.json")&&!s.includes('i18n/page-registry')); }
const learn=read("src/data/phase7-worked-lessons.ts");
for(const slug of ["how-castling-works","what-is-en-passant","what-is-stalemate","check-vs-checkmate","candidate-moves","threefold-repetition"]) ok(`worked lesson:${slug}`,learn.includes(`slug:"${slug}"`)||learn.includes(`slug: "${slug}"`));
const openings=read("src/data/phase7-opening-lessons.ts");
for(const slug of ["sicilian-defense","london-system","caro-kann"]) ok(`opening checkpoint:${slug}`,openings.includes(`slug:"${slug}"`)||openings.includes(`slug: "${slug}"`));
const prerender=read("scripts/prerender-public-routes.mjs");
ok("worked lessons included in static prerender",prerender.includes("workedLessons")&&prerender.includes("openingLessons"));
const contact=read("src/components/editorial/ContactIssueForm.tsx");
ok("contact form exists",contact.includes("VITE_SUPPORT_EMAIL")&&contact.includes("VITE_SUPPORT_URL")&&(contact.includes("Save report")||contact.includes("Copy report"))&&contact.includes("mailto:"));
ok("no invented support email",!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(contact.replace(/\^\[\^\\s@\][^\n]+/g,"")));
const sw=read("public/sw.js");
ok("service worker private route denylist",["/account","/analysis","/training","/play","/openings/repertoire"].every((x)=>sw.includes(`\"${x}\"`)));
ok("service worker does not cache ads.txt",sw.includes('"/ads.txt"'));
ok("navigation is network-first with offline fallback",sw.includes('request.mode === "navigate"')&&sw.includes("fetch(request).catch")&&sw.includes("OFFLINE_URL"));
ok("offline page noindex",/noindex,nofollow/.test(read("public/offline.html")));
const manifest=json("public/site.webmanifest");
ok("PWA manifest has stable id/scope",manifest.id==="/"&&manifest.scope==="/"&&String(manifest.start_url).startsWith("/"));
const main=read("src/main.tsx"); ok("service worker registered",main.includes("registerChessMettleServiceWorker"));
const resume=read("src/components/layout/ReturnTaskLink.tsx"); ok("return cue is local-only and strips queries",resume.includes("localStorage")&&resume.includes("location.pathname")&&!resume.includes("location.search"));
const sitemapFiles=readdirSync(join(F,"public")).filter((n)=>n.startsWith("sitemap")&&n.endsWith(".xml"));
const sitemapText=sitemapFiles.map((n)=>read(`public/${n}`)).join("\n") + read("public/sitemap.xml");
ok("PWA technical files are not indexed",!sitemapText.includes("offline.html")&&!sitemapText.includes("sw.js"));
const visitorFiles=["src/pages/HomePage.tsx","src/pages/AccountPage.tsx","src/pages/DataSourcesPage.tsx","src/components/analysis/RecallBeforeRevealPanel.tsx","src/components/preparation/TournamentPrepPanel.tsx","src/components/training/MetaCoachOmegaPanel.tsx","src/components/training/IndependentBenchmarkPanel.tsx","src/components/training/PlayerLearningLabPanel.tsx","src/components/training/OtbCompanionPanel.tsx","src/components/training/CompetitiveIntelligencePanel.tsx","src/components/training/MetaCoachPanel.tsx","src/components/intelligence/IntelligenceCenterPanel.tsx"];
for(const p of visitorFiles){ const s=read(p); ok(`no visitor phase labels:${p}`,!/(["'>][^"'<>{}\n]*\bPhase\s+(?:3\d|4\d)\b)/.test(s)); }
const pkg=json("package.json"); ok("build regenerates compact runtime i18n",pkg.scripts.build.includes("phase7-generate-runtime-i18n.mjs")); ok("build runs phase7 audit",pkg.scripts.build.includes("phase7-search-mobile-audit.mjs"));
const report={phase:7,checks:checks.length,passed:checks.filter((c)=>c.pass).length,failed:fail.length,failures:fail};
console.log(JSON.stringify(report,null,2));
if(fail.length) process.exit(1);
