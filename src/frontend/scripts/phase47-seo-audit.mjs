#!/usr/bin/env node
/** Registry-driven multilingual SEO certification audit. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const PUBLIC = join(FRONTEND, "public");
const DIST = join(FRONTEND, "dist");
const SOURCE_ONLY = process.argv.includes("--source-only");
const read = (p) => readFileSync(p, "utf8");
const registry = JSON.parse(read(join(FRONTEND, "src", "data", "i18n", "multilingual-registry.json")));
const manifest = JSON.parse(read(join(PUBLIC, "phase47-route-manifest.json")));
const terms = JSON.parse(read(join(FRONTEND, "src", "data", "i18n", "multilingual-terms.json")));
const site = JSON.parse(read(join(FRONTEND, "src", "config", "site.json")));
const ORIGIN = site.productionOrigin.replace(/\/+$/, "");
const failures = [];
const passes = [];
const fail = (m) => failures.push(m);
const pass = (m) => passes.push(m);
const localeEntries = Object.entries(registry.locales).filter(([, c]) => c.enabled && c.publicationState === "PUBLISHED" && c.seoApproved && c.chessAccuracyApproved);
const locales = localeEntries.map(([l]) => l);
const cfg = Object.fromEntries(localeEntries);
const publishable = (c) => c && c.publicationState === "PUBLISHED" && c.seoApproved && c.chessAccuracyApproved && c.nativeLanguageApproved;
const expectedRoutes = registry.pages.flatMap((p) => p.state === "PUBLISHED" ? locales.flatMap((l) => publishable(p.locales?.[l]) ? [{page:p,locale:l,content:p.locales[l]}] : []) : []);
const routePathFor = (locale, content) => {
  const clean = String(content.route ?? "").replace(/^\/+|\/+$/g, "");
  const root = `/${cfg[locale].urlPrefix}`;
  return clean ? `${root}/${clean}` : root;
};
const expectedByPath = new Map(expectedRoutes.map((item) => [routePathFor(item.locale, item.content), item]));
const htmlEsc = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

if (!locales.length) fail("no published locale discovered");
if (manifest.localeCount !== locales.length) fail(`manifest locale count ${manifest.localeCount} != registry ${locales.length}`);
if (manifest.count !== expectedRoutes.length) fail(`localized route count ${manifest.count} != dynamic registry count ${expectedRoutes.length}`);
if (manifest.semanticPageCount !== new Set(expectedRoutes.map((x) => x.page.id)).size) fail("semantic cluster count mismatch");
pass(`${locales.length} published locales / ${manifest.count} localized URLs / ${manifest.semanticPageCount} semantic clusters dynamically discovered`);

const prefixes = new Set(); const hrefs = new Set(); const bcp = new Set();
for (const [locale, c] of localeEntries) {
  for (const field of ["bcp47","hreflang","urlPrefix","dir","htmlLang","ogLocale","label","nativeLabel"]) if (!c[field]) fail(`locale ${locale} missing ${field}`);
  try { new Intl.Locale(c.bcp47); } catch { fail(`invalid BCP-47 ${locale}:${c.bcp47}`); }
  if (!/^(ltr|rtl)$/.test(c.dir)) fail(`invalid direction ${locale}:${c.dir}`);
  if (prefixes.has(c.urlPrefix)) fail(`duplicate locale prefix ${c.urlPrefix}`); prefixes.add(c.urlPrefix);
  if (hrefs.has(c.hreflang)) fail(`duplicate hreflang ${c.hreflang}`); hrefs.add(c.hreflang);
  if (bcp.has(c.bcp47.toLowerCase())) fail(`duplicate BCP-47 ${c.bcp47}`); bcp.add(c.bcp47.toLowerCase());
}
pass("locale metadata, BCP-47, prefixes and directions valid");

const routePaths = new Set(); const titlesByLocale = new Map(); const descByLocale = new Map();
for (const page of registry.pages.filter((p) => p.state === "PUBLISHED")) {
  for (const locale of locales) {
    const c = page.locales?.[locale];
    if (!publishable(c)) continue;
    for (const field of ["seoTitle","metaDescription","h1","intro","definition","imageAlt"]) if (!String(c[field] ?? "").trim()) fail(`${page.id}:${locale} missing ${field}`);
    if (page.kind !== "home" && !String(c.localizedSlug ?? "").trim()) fail(`${page.id}:${locale} missing localizedSlug`);
    if (!c.faq?.length) fail(`${page.id}:${locale} missing localized FAQ`);
    if (!c.breadcrumbs?.length) fail(`${page.id}:${locale} missing breadcrumbs`);
    if (!c.cta?.label || !c.cta?.href) fail(`${page.id}:${locale} missing CTA`);
    if (!c.cta.href.startsWith(`/${cfg[locale].urlPrefix}`)) fail(`locale-link escape in CTA ${page.id}:${locale}:${c.cta.href}`);
    if (/[?#]|\.\.|\/\//.test(String(c.route ?? "")) || /\s/.test(String(c.route ?? ""))) fail(`malformed localized slug ${page.id}:${locale}:${c.route}`);
    const path = `/${cfg[locale].urlPrefix}${c.route ? `/${String(c.route).replace(/^\/+|\/+$/g,"")}` : ""}`;
    if (routePaths.has(path)) fail(`duplicate published route ${path}`); routePaths.add(path);
    const titleKey = c.seoTitle.trim().toLocaleLowerCase(); const descKey = c.metaDescription.trim().toLocaleLowerCase();
    if (!titlesByLocale.has(locale)) titlesByLocale.set(locale,new Set());
    if (!descByLocale.has(locale)) descByLocale.set(locale,new Set());
    if (titlesByLocale.get(locale).has(titleKey)) fail(`duplicate localized title ${locale}:${c.seoTitle}`); titlesByLocale.get(locale).add(titleKey);
    if (descByLocale.get(locale).has(descKey)) fail(`duplicate localized description ${locale}:${page.id}`); descByLocale.get(locale).add(descKey);
    const en = page.locales?.[registry.defaultLocale];
    if (locale !== registry.defaultLocale && en) {
      for (const field of ["metaDescription","intro","definition"]) if (c[field] === en[field]) fail(`untranslated English leakage ${page.id}:${locale}:${field}`);
      if (page.kind !== "feature") for (const field of ["seoTitle","h1"]) if (c[field] === en[field]) fail(`untranslated English leakage ${page.id}:${locale}:${field}`);
      if (JSON.stringify(c.faq) === JSON.stringify(en.faq)) fail(`untranslated FAQ ${page.id}:${locale}`);
    }
    for (const [,href] of c.breadcrumbs) {
      if (/^https?:\/\//.test(href)) continue;
      if (href !== "/" && !href.startsWith(`/${cfg[locale].urlPrefix}`)) fail(`locale-link escape in breadcrumb ${page.id}:${locale}:${href}`);
    }
  }
}
pass("published records complete, uniquely localized and approval-gated");

for (const term of terms.terms) {
  for (const locale of locales) {
    if (!term.labels?.[locale]) fail(`terminology label missing ${term.conceptId}:${locale}`);
    if (!Array.isArray(term.searchAliases?.[locale])) fail(`terminology search aliases missing ${term.conceptId}:${locale}`);
  }
}
pass("terminology registry covers every published locale");

const byCanonical = new Map(manifest.routes.map((r) => [r.canonical,r]));
for (const route of manifest.routes) {
  if (route.canonical !== `${ORIGIN}${route.path}`) fail(`non-self canonical ${route.path}`);
  if (!route.path.startsWith(`/${cfg[route.locale]?.urlPrefix ?? "__missing"}`)) fail(`prefix mismatch ${route.path}`);
  const self = route.hreflang.find((a) => a.hreflang === cfg[route.locale]?.hreflang);
  if (!self || self.href !== route.canonical) fail(`self hreflang missing ${route.path}`);
  const xd = route.hreflang.find((a) => a.hreflang === "x-default"); if (!xd) fail(`x-default missing ${route.path}`);
  for (const alt of route.hreflang.filter((a) => a.hreflang !== "x-default")) {
    const target = byCanonical.get(alt.href);
    if (!target) fail(`orphan hreflang ${route.path} -> ${alt.href}`);
    else if (!target.hreflang.some((x) => x.href === route.canonical && x.hreflang === cfg[route.locale].hreflang)) fail(`asymmetric hreflang ${route.path} -> ${target.path}`);
  }
}
pass("canonical + reciprocal hreflang graph consistent");

const sitemapIndex = read(join(PUBLIC,"sitemap.xml"));
const sitemapLocs = [...sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m)=>m[1]);
for (const locale of locales) {
  const expected = `${ORIGIN}/sitemaps/sitemap-${locale}.xml`;
  if (!sitemapLocs.includes(expected)) fail(`locale sitemap absent from index ${locale}`);
  const file = join(PUBLIC,"sitemaps",`sitemap-${locale}.xml`);
  if (!existsSync(file)) { fail(`locale sitemap file missing ${locale}`); continue; }
  const urls = [...read(file).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m)=>m[1]);
  const expectedUrls = manifest.routes.filter((r)=>r.locale===locale).map((r)=>r.canonical);
  if (urls.length !== expectedUrls.length || urls.some((u)=>!expectedUrls.includes(u))) fail(`sitemap registry mismatch ${locale}`);
  if (new Set(urls).size !== urls.length) fail(`duplicate URL in sitemap ${locale}`);
  if (urls.some((u)=>u.includes("?"))) fail(`parameter URL in sitemap ${locale}`);
}
if (!read(join(PUBLIC,"robots.txt")).includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) fail("robots sitemap declaration missing");
pass("dynamic locale sitemaps + robots consistent");

const routeTree = read(join(FRONTEND,"src","routes","route-tree.tsx"));
if (!routeTree.includes('path: "/$locale"') || !routeTree.includes('path: "/$locale/$"')) fail("generic registry-driven locale routes missing");
if (/enLocaleRootRoute|frLocaleRootRoute|ruLocaleRootRoute|zhHansLocaleRootRoute/.test(routeTree)) fail("hard-coded locale routes remain");
const localeSource = read(join(FRONTEND,"src","i18n","locales.ts"));
if (/SUPPORTED_LOCALES\s*=\s*\[[^\]]/.test(localeSource)) fail("hard-coded locale array remains");
const prerenderSource = read(join(FRONTEND,"scripts","phase47-prerender-locales.mjs"));
if (/const\s+LOCALES\s*=\s*\[[^\]]/.test(prerenderSource)) fail("prerender hard-codes locale list");
pass("routing/generation locale-count independent");

if (!SOURCE_ONLY) {
  const distManifestPath = join(DIST,"phase47-route-manifest.json");
  if (!existsSync(distManifestPath)) fail("built multilingual manifest missing");
  else {
    const dm = JSON.parse(read(distManifestPath)); if (dm.count !== manifest.count || dm.localeCount !== locales.length) fail("built multilingual manifest count mismatch");
  }
  const rootHome = registry.pages.find((page) => page.id === "site.home");
  const rootHomeFile = join(DIST, "index.html");
  if (!rootHome || !existsSync(rootHomeFile)) fail("x-default root alternate cluster unavailable");
  else {
    const rootHtml = read(rootHomeFile);
    const rootAlternates = new Map(
      [...rootHtml.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)/gi)]
        .map((match) => [match[1], match[2]]),
    );
    const expectedRootAlternates = new Map([["x-default", `${ORIGIN}/`]]);
    for (const locale of locales) {
      const content = rootHome.locales?.[locale];
      if (!publishable(content)) continue;
      expectedRootAlternates.set(cfg[locale].hreflang, `${ORIGIN}${routePathFor(locale, content)}`);
    }
    if (rootAlternates.size !== expectedRootAlternates.size) fail(`x-default root alternate cluster count mismatch ${rootAlternates.size} != ${expectedRootAlternates.size}`);
    for (const [lang, href] of expectedRootAlternates) {
      if (rootAlternates.get(lang) !== href) fail(`x-default root alternate mismatch ${lang}: ${rootAlternates.get(lang) ?? "missing"} != ${href}`);
    }
    for (const locale of locales) {
      const localizedHome = manifest.routes.find((route) => route.locale === locale && route.path === `/${cfg[locale].urlPrefix}`);
      if (!localizedHome?.hreflang.some((alt) => alt.hreflang === "x-default" && alt.href === `${ORIGIN}/`)) {
        fail(`localized home missing reciprocal x-default ${locale}`);
      }
    }
  }
  pass("x-default root alternate cluster is reciprocal with localized homes");
  for (const route of manifest.routes) {
    const f=join(DIST,route.path.slice(1),"index.html"); if (!existsSync(f)) { fail(`static localized artifact missing ${route.path}`); continue; }
    const html=read(f); const cfgv=cfg[route.locale]; const expected=expectedByPath.get(route.path);
    if (!expected) { fail(`built route has no registry source ${route.path}`); continue; }
    if (!new RegExp(`<html[^>]*lang=["']${cfgv.bcp47.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["'][^>]*dir=["']${cfgv.dir}["']`,`i`).test(html)) fail(`html lang/dir mismatch ${route.path}`);
    const canon=[...html.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/gi)].map((m)=>m[1]); if (canon.length!==1||canon[0]!==route.canonical) fail(`built canonical ${route.path}`);
    if (!/<meta\s+name=["']robots["'][^>]*content=["'][^"']*index[^"']*follow/i.test(html)) fail(`built index,follow missing ${route.path}`);
    const h1s=[...html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)].map((m)=>m[1].trim());
    if (h1s.length!==1 || h1s[0]!==htmlEsc(expected.content.h1)) fail(`built exact H1 mismatch ${route.path}: ${JSON.stringify(h1s)}`);
    if (!html.includes(`id="multilingual-static-content"`) || !html.includes(`data-semantic-page-id="${htmlEsc(expected.page.id)}"`) || !html.includes(`data-locale="${htmlEsc(route.locale)}"`)) fail(`localized page identity marker missing ${route.path}`);
    const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m)=>m[1]);
    if (jsonLd.length!==1) fail(`localized JSON-LD count mismatch ${route.path}: ${jsonLd.length}`);
    else {
      try {
        const data=JSON.parse(jsonLd[0]); const graph=Array.isArray(data?.["@graph"])?data["@graph"]:[];
        if (!graph.some((node)=>node?.["@id"]===`${route.canonical}#webpage` && node?.url===route.canonical && node?.inLanguage===cfgv.bcp47)) fail(`localized page schema identity mismatch ${route.path}`);
        if (route.path!==`/${cfgv.urlPrefix}` && graph.some((node)=>node?.["@id"]===`${ORIGIN}/#webpage`)) fail(`inherited homepage schema ${route.path}`);
      } catch (error) { fail(`invalid localized JSON-LD ${route.path}: ${error.message}`); }
    }
    const hrefAlts=[...html.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)/gi)];
    if (hrefAlts.length!==route.hreflang.length) fail(`built hreflang count mismatch ${route.path}`);
    const sameLocaleLinks=[...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map((m)=>m[1]).filter((href)=>href===`/${cfgv.urlPrefix}`||href.startsWith(`/${cfgv.urlPrefix}/`));
    if (!sameLocaleLinks.length) fail(`same-locale static links missing ${route.path}`);
    const body = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? ""; if (body.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim().length < 250) fail(`thin static HTML ${route.path}`);
  }
  for (const nf of [join(DIST,"404.html"),join(DIST,"404","index.html")]) {
    if (!existsSync(nf)) fail(`404 artifact missing ${nf}`); else {
      const html=read(nf);
      if (!/noindex\s*,?\s*nofollow/i.test(html)) fail(`404 lacks noindex ${nf}`);
      if (/rel=["']canonical["']/i.test(html)) fail(`404 has canonical ${nf}`);
      if (/rel=["']alternate["'][^>]*hreflang/i.test(html)) fail(`404 has hreflang ${nf}`);
      if (/application\/ld\+json/i.test(html)) fail(`404 has page schema ${nf}`);
      if (!html.includes('id="not-found-static-content"') || !/<h1>Page not found<\/h1>/i.test(html)) fail(`404 error body missing ${nf}`);
    }
  }
  pass("built static crawler HTML + 404 artifacts validated");
}

const report={phase:"MULTILINGUAL_LIVE_CERTIFICATION",mode:SOURCE_ONLY?"source-only":"built",generatedAt:new Date().toISOString(),localeCount:locales.length,semanticClusterCount:manifest.semanticPageCount,localizedUrlCount:manifest.count,passes,failures};
writeFileSync(join(ROOT,SOURCE_ONLY?"MULTILINGUAL_SOURCE_AUDIT.json":"MULTILINGUAL_BUILT_AUDIT.json"),JSON.stringify(report,null,2));
for (const x of passes) console.log(`[multilingual] PASS ${x}`);
if (failures.length) { console.error(`[multilingual] BLOCK ${failures.length} finding(s)`); for(const x of failures) console.error(`  - ${x}`); process.exit(1); }
console.log(`[multilingual] PASS — ${SOURCE_ONLY?"source":"built"} registry-driven SEO audit`);
