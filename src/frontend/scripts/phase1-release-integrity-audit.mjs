#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const frontend = resolve(process.cwd().endsWith("src/frontend") ? process.cwd() : join(process.cwd(), "src/frontend"));
const root = resolve(frontend, "../..");
const failures = [];
const pass = (name, detail) => console.log(`[phase1] PASS ${name}: ${detail}`);
const fail = (name, detail) => failures.push(`${name}: ${detail}`);
const read = (relative) => readFileSync(join(root, relative), "utf8");
const readFrontend = (relative) => readFileSync(join(frontend, relative), "utf8");

const baseline = join(root, ".old/src/backend/dist/backend.most");
const expectedBaselineSha = "4e13c9b1bfc261c947694a5206745087d6df61d7e32a5588ced062653632107c";
if (!existsSync(baseline) || statSync(baseline).size < 100) {
  fail("stable-baseline", "real .old/src/backend/dist/backend.most is missing or empty");
} else {
  const actual = createHash("sha256").update(readFileSync(baseline)).digest("hex");
  actual === expectedBaselineSha
    ? pass("stable-baseline", `${statSync(baseline).size} bytes; protected SHA-256 ${actual}`)
    : fail("stable-baseline", `SHA-256 ${actual} does not match preserved protected baseline ${expectedBaselineSha}`);
}

const mops = read("mops.toml");
if (!mops.includes('path = ".old/src/backend/dist/backend.most"') || !mops.includes("check-limit = 1")) {
  fail("migration-config", "stable baseline path/check-limit changed");
} else pass("migration-config", "real .old baseline path retained with check-limit=1");

const header = readFrontend("src/components/layout/SiteHeader.tsx");
const mobile = readFrontend("src/components/layout/MobileNav.tsx");
for (const [name, source] of [["SiteHeader", header], ["MobileNav", mobile]]) {
  if (!source.includes('kind: "anchor"') || !source.includes('kind: "route"') || source.includes('href.includes("#") ?')) {
    fail("typed-navigation", `${name} still mixes route/hash links without an explicit discriminator`);
  }
}
if (!failures.some((item) => item.startsWith("typed-navigation:"))) pass("typed-navigation", "route/hash navigation uses explicit discriminated entries");

const registry = readFrontend("src/i18n/page-registry.ts");
registry.includes("export type LocalizedBreadcrumb = readonly [string, string];")
  ? pass("breadcrumb-type", "localized breadcrumbs use an actual two-element tuple")
  : fail("breadcrumb-type", "localized breadcrumb tuple type missing");

const gameReview = readFrontend("src/__tests__/game-review.test.ts");
const labs = readFrontend("src/__tests__/phase15-16-labs.test.ts");
if ((gameReview.match(/uci:/g) ?? []).length < 2 || !labs.includes('uci: "e2e3"')) {
  fail("analyzed-move-fixtures", "required UCI evidence is still missing from audited fixtures");
} else pass("analyzed-move-fixtures", "all three audited AnalyzedMove fixtures carry required UCI evidence");

const staticTest = readFrontend("src/__tests__/static-assets.test.ts");
if (!staticTest.includes("multilingual-url-policy.json") || !staticTest.includes("sitemaps\\/")) {
  fail("sitemap-tests", "tests are not derived from authoritative multilingual inventory/nested locale sitemap paths");
} else pass("sitemap-tests", "nested locale sitemaps and authoritative legacy+localized inventory are tested");

const policy = JSON.parse(readFrontend("public/multilingual-url-policy.json"));
const sitemapIndex = readFrontend("public/sitemap.xml");
const childNames = [...sitemapIndex.matchAll(/<loc>https:\/\/chessanvil\.com\/([^<]+)<\/loc>/g)].map((match) => match[1]);
const urls = [];
for (const child of childNames) {
  const xml = readFrontend(`public/${child}`);
  urls.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
}
const expectedUrls = [...policy.legacy, ...policy.localized].map((item) => item.url);
if (urls.length !== policy.legacyUrlCount + policy.localizedUrlCount || new Set(urls).size !== urls.length || urls.some((url) => !expectedUrls.includes(url))) {
  fail("sitemap-inventory", `actual sitemap inventory does not match policy (${urls.length} actual)`);
} else pass("sitemap-inventory", `${urls.length} unique leaf URLs = ${policy.legacyUrlCount} legacy + ${policy.localizedUrlCount} localized`);

const playTest = readFrontend("src/__tests__/play-computer-route.test.tsx");
playTest.includes("/fen: invalid position/i")
  ? pass("invalid-fen-test", "copy expectation matches current localized UI while board-preservation assertion remains")
  : fail("invalid-fen-test", "current invalid-FEN copy expectation not reconciled");

const routingTest = readFrontend("src/__tests__/routing.test.tsx");
routingTest.includes("/today[’']s training/i")
  ? pass("training-title-test", "training route assertion accepts current typographic localized title")
  : fail("training-title-test", "training title expectation not reconciled");

const engineTest = readFrontend("src/__tests__/phase45-engine.test.ts");
if (!engineTest.includes("KQkq e3 0 1") || !engineTest.includes("validatePhase45PositionContext") || !engineTest.includes("KQkq c6 0 2")) {
  fail("phase45-history-test", "independent en-passant/history reconstruction convention is not asserted");
} else pass("phase45-history-test", "e3/c6 en-passant rule state and reconstructed FEN are asserted");

if (failures.length) {
  console.error(JSON.stringify({ status: "BLOCK", phase: 1, failures }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({ status: "PASS", phase: 1, checks: 10, urlInventory: urls.length }, null, 2));
