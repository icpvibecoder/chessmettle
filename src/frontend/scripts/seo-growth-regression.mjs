#!/usr/bin/env node
/** Conservative SEO regression gate for the six November 2026 priority lessons. */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(frontend, 'dist');
const baselinePath = path.join(frontend, 'seo-growth-baseline.json');
const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
const siteBaseline = JSON.parse(readFileSync(path.join(frontend, 'seo-preservation-baseline.json'), 'utf8'));
const errors = [];
const decode = (s = '') => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const capture = (html, regex) => { const match = html.match(regex); return match ? decode(match[1]) : null; };

for (const [route, expected] of Object.entries(baseline.pages)) {
  const file = path.join(dist, expected.file);
  if (!existsSync(file)) { errors.push(`${route}: prerendered HTML missing`); continue; }
  const html = readFileSync(file, 'utf8');
  const canonical = capture(html, /<link\s+rel="canonical"\s+href="([^"]+)"/i);
  const robots = capture(html, /<meta\s+name="robots"\s+content="([^"]+)"/i);
  const title = capture(html, /<title>(.*?)<\/title>/is);
  const h1 = capture(html, /<h1[^>]*>(.*?)<\/h1>/is);
  const description = capture(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  if (canonical !== expected.canonical) errors.push(`${route}: canonical changed (${canonical})`);
  if (robots !== expected.robots) errors.push(`${route}: robots directive changed (${robots})`);
  if (title !== expected.title) errors.push(`${route}: title changed (${title})`);
  if (h1 !== expected.h1) errors.push(`${route}: H1 changed (${h1})`);
  if (description !== expected.expectedDescription) errors.push(`${route}: description differs from approved value`);
  if (/https:\/\/chessmettle\.comundefined/.test(html)) errors.push(`${route}: malformed social image URL remains`);
  const image = capture(html, /<meta\s+property="og:image"\s+content="([^"]+)"/i);
  const twitterImage = capture(html, /<meta\s+name="twitter:image"\s+content="([^"]+)"/i);
  const wantedImage = 'https://chessmettle.com/assets/generated/chessmettle-og.dim_1200x630.jpg';
  if (image !== wantedImage || twitterImage !== wantedImage) errors.push(`${route}: social image metadata invalid`);
  const jsonLdText = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  if (!jsonLdText) errors.push(`${route}: JSON-LD missing`);
  else {
    try {
      const data = JSON.parse(jsonLdText);
      const graph = data['@graph'] ?? [];
      for (const type of ['WebPage', 'Article', 'BreadcrumbList']) {
        if (!graph.some((node) => node['@type'] === type)) errors.push(`${route}: ${type} structured data missing`);
      }
      if (route === '/learn/threefold-repetition' && !graph.some((node) => node['@type'] === 'FAQPage')) errors.push(`${route}: FAQPage schema missing`);
    } catch { errors.push(`${route}: JSON-LD is invalid JSON`); }
  }
}

// Whole-site regression: every prerendered HTML page must retain its canonical,
// robots directive, title and H1. Only the three approved descriptions may differ.
const currentHtmlFiles = walk(dist).map((file) => path.relative(dist, file).split(path.sep).join('/')).sort();
const baselineHtmlFiles = Object.keys(siteBaseline.pages).sort();
if (JSON.stringify(currentHtmlFiles) !== JSON.stringify(baselineHtmlFiles)) {
  errors.push(`Prerendered page set changed (baseline ${baselineHtmlFiles.length}, current ${currentHtmlFiles.length})`);
}
for (const [relative, expected] of Object.entries(siteBaseline.pages)) {
  const file = path.join(dist, relative);
  if (!existsSync(file)) { errors.push(`${relative}: baseline page missing`); continue; }
  const html = readFileSync(file, 'utf8');
  const fields = {
    canonical: capture(html, /<link\s+rel="canonical"\s+href="([^"]+)"/i),
    robots: capture(html, /<meta\s+name="robots"\s+content="([^"]+)"/i),
    title: capture(html, /<title>(.*?)<\/title>/is),
    h1: capture(html, /<h1[^>]*>(.*?)<\/h1>/is),
    description: capture(html, /<meta\s+name="description"\s+content="([^"]*)"/i),
  };
  for (const field of ['canonical', 'robots', 'title', 'h1', 'description']) {
    if ((fields[field] ?? null) !== (expected[field] ?? null)) errors.push(`${relative}: ${field} differs from approved site baseline`);
  }
}

const imagePath = path.join(frontend, 'public/assets/generated/chessmettle-og.dim_1200x630.jpg');
if (!existsSync(imagePath)) errors.push('Public social image asset missing');
const sitemap = readFileSync(path.join(frontend, 'public/sitemap-learn.xml'), 'utf8');
for (const pathName of ['/learn/king-safety', '/learn/open-file', '/learn/fifty-move-rule']) {
  if (!sitemap.includes(`https://chessmettle.com${pathName}`)) errors.push(`Expected related-link target absent from learn sitemap: ${pathName}`);
}

// The repair also covers every existing prerendered page, not only the six priority pages.
function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) files.push(...walk(full));
    else if (name.endsWith('.html')) files.push(full);
  }
  return files;
}
let malformedCount = 0;
for (const file of walk(dist)) {
  const text = readFileSync(file, 'utf8');
  malformedCount += (text.match(/https:\/\/chessmettle\.comundefined/g) ?? []).length;
}
if (malformedCount) errors.push(`Malformed social image references remain in dist: ${malformedCount}`);

if (errors.length) {
  console.error('[seo-growth-regression] FAIL');
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log(`[seo-growth-regression] PASS — ${Object.keys(siteBaseline.pages).length} prerendered pages preserve canonical, robots, title, H1 and approved descriptions; ${Object.keys(baseline.pages).length} priority pages also pass JSON-LD and social metadata checks.`);
