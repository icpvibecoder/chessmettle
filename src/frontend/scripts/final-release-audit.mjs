#!/usr/bin/env node
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND_DIR, "..", "..");
const PUBLIC_DIR = join(FRONTEND_DIR, "public");
const DIST_DIR = join(FRONTEND_DIR, "dist");
const STOCKFISH_DIR = join(PUBLIC_DIR, "assets", "stockfish");
const SOURCE_ONLY = process.argv.includes("--source-only") || process.env.CHESSANVIL_RELEASE_SOURCE_ONLY === "1";
const EXPECTED_ORIGIN = "https://chessanvil.com";
const EXPECTED_LEGACY_ROUTES = 240;
const MULTILINGUAL_PUBLIC_MANIFEST = JSON.parse(readFileSync(join(PUBLIC_DIR, "phase47-route-manifest.json"), "utf8"));
const EXPECTED_PHASE47_ROUTES = MULTILINGUAL_PUBLIC_MANIFEST.count;
const EXPECTED_ROUTES = EXPECTED_LEGACY_ROUTES + EXPECTED_PHASE47_ROUTES;
const EXPECTED_LEGACY_CHILD_SITEMAPS = 10;
const EXPECTED_CHILD_SITEMAPS = EXPECTED_LEGACY_CHILD_SITEMAPS + MULTILINGUAL_PUBLIC_MANIFEST.localeCount;
const MULTILINGUAL_SITEMAP_NAMES = new Set((MULTILINGUAL_PUBLIC_MANIFEST.locales ?? []).map((item) => `sitemaps/sitemap-${item.locale}.xml`));
const EXPECTED_PROJECT_ID = "01a0eede-0034-73f9-b74b-97f65dbe4fde";
const PRIVATE_APP_PATHS = ["/account", "/training", "/training/mistakes", "/openings/repertoire"];

const failures = [];
const checks = [];
const fail = (message) => failures.push(message);
const pass = (name, detail) => checks.push({ name, status: "PASS", detail });

function read(path) {
  return readFileSync(path, "utf8");
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function parseLocs(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

function checkProjectIdentity() {
  const caffeine = read(join(ROOT, "caffeine.toml"));
  if (!caffeine.includes(`id = "${EXPECTED_PROJECT_ID}"`)) fail("caffeine.toml does not contain the deployed ChessMettle project id");
  if (!caffeine.includes('name = "ChessMettle"')) fail("caffeine.toml does not identify the project as ChessMettle");
  pass("project-identity", EXPECTED_PROJECT_ID);
}

function checkStableBaseline() {
  const mops = read(join(ROOT, "mops.toml"));
  const stable = join(ROOT, ".old", "src", "backend", "dist", "backend.most");
  const migrations = join(ROOT, "src", "backend", "migrations");
  if (!mops.includes('path = ".old/src/backend/dist/backend.most"')) fail("mops.toml stable baseline path changed");
  if (!mops.includes("check-limit = 1")) fail("mops.toml check-limit is no longer 1");
  if (!existsSync(stable) || statSync(stable).size < 100) fail("real deployed .old backend.most baseline is missing or too small");
  const migrationFiles = existsSync(migrations) ? readdirSync(migrations).filter((name) => name.endsWith(".mo")).sort() : [];
  const historicalMigrations = ["00000000_000000.mo", "20260930_071500.mo"];
  if (migrationFiles.length < historicalMigrations.length || historicalMigrations.some((name, index) => migrationFiles[index] !== name)) {
    fail(`historical migration prefix changed: ${migrationFiles.join(", ")}`);
  }
  for (const name of migrationFiles.slice(historicalMigrations.length)) {
    if (!/^\d{8}_\d{6}\.mo$/.test(name) || name <= historicalMigrations[historicalMigrations.length - 1]) {
      fail(`invalid appended migration: ${name}`);
    }
  }
  pass("stable-baseline", existsSync(stable) ? `${statSync(stable).size} bytes; ${migrationFiles.length} migrations` : "missing");
}

function checkStockfish() {
  const manifestPath = join(STOCKFISH_DIR, "VENDOR_MANIFEST.json");
  if (!existsSync(manifestPath)) {
    fail("Stockfish vendor manifest is missing");
    return;
  }
  const manifest = JSON.parse(read(manifestPath));
  if (manifest.version !== "19.0.0" || manifest.variant !== "lite-single") fail("unexpected Stockfish version/variant");
  const jsFiles = readdirSync(STOCKFISH_DIR).filter((name) => name.endsWith(".js"));
  const wasmFiles = readdirSync(STOCKFISH_DIR).filter((name) => name.endsWith(".wasm"));
  if (jsFiles.length !== 1 || jsFiles[0] !== "stockfish-19-lite-single.js") fail(`unexpected Stockfish JS loaders: ${jsFiles.join(", ")}`);
  if (wasmFiles.length !== 1 || wasmFiles[0] !== "stockfish-19-lite-single.wasm") fail(`unexpected Stockfish WASM assets: ${wasmFiles.join(", ")}`);
  if (existsSync(join(STOCKFISH_DIR, "stockfish.js"))) fail("legacy stockfish.js loader reappeared");
  for (const [name, expected] of Object.entries(manifest.files ?? {})) {
    const path = join(STOCKFISH_DIR, name);
    if (!existsSync(path)) {
      fail(`Stockfish manifest asset missing: ${name}`);
      continue;
    }
    const bytes = statSync(path).size;
    const digest = sha256(path);
    if (bytes !== expected.bytes || digest !== expected.sha256) fail(`Stockfish integrity mismatch: ${name}`);
  }
  pass("stockfish", `${manifest.version} ${manifest.variant}; one JS loader + one WASM`);
}

function checkPublicSitemaps() {
  const indexPath = join(PUBLIC_DIR, "sitemap.xml");
  if (!existsSync(indexPath)) {
    fail("public sitemap.xml is missing");
    return;
  }
  const childUrls = parseLocs(read(indexPath));
  if (childUrls.length !== EXPECTED_CHILD_SITEMAPS) fail(`public sitemap index contains ${childUrls.length} child sitemaps, expected ${EXPECTED_CHILD_SITEMAPS}`);
  const childNames = childUrls.map((url) => url.slice(`${EXPECTED_ORIGIN}/`.length));
  const locs = [];
  for (const name of childNames) {
    if (!/^sitemap-[a-z0-9-]+\.xml$/.test(name) && !MULTILINGUAL_SITEMAP_NAMES.has(name)) fail(`unexpected child sitemap URL: ${name}`);
    const path = join(PUBLIC_DIR, name);
    if (!existsSync(path)) {
      fail(`public child sitemap missing: ${name}`);
      continue;
    }
    locs.push(...parseLocs(read(path)));
  }
  if (locs.length !== EXPECTED_ROUTES) fail(`public sitemap URLs ${locs.length}, expected ${EXPECTED_ROUTES}`);
  if (new Set(locs).size !== locs.length) fail("public sitemap contains duplicate URLs");
  for (const url of locs) {
    if (!url.startsWith(`${EXPECTED_ORIGIN}/`)) fail(`non-production sitemap URL: ${url}`);
    if (/caffeine\.xyz|localhost|127\.0\.0\.1|preview\.|staging/i.test(url)) fail(`forbidden sitemap host: ${url}`);
    if (PRIVATE_APP_PATHS.some((path) => url === `${EXPECTED_ORIGIN}${path}`) || /\?/.test(url)) fail(`private/transient sitemap URL: ${url}`);
  }
  pass("public-sitemaps", `${childUrls.length} child sitemaps; ${locs.length} unique URLs`);
}

function checkRobots() {
  const robots = read(join(PUBLIC_DIR, "robots.txt"));
  if (!robots.includes(`Sitemap: ${EXPECTED_ORIGIN}/sitemap.xml`)) fail("robots.txt does not declare the canonical sitemap");
  if (!/Disallow:\s*\/404/.test(robots)) fail("robots.txt no longer excludes the dedicated 404 path");
  pass("robots", "canonical sitemap declared; /404 excluded");
}

function checkDist() {
  if (!existsSync(DIST_DIR)) {
    fail("dist/ is missing for final release audit");
    return;
  }
  const manifestPath = join(DIST_DIR, "seo-route-manifest.json");
  if (!existsSync(manifestPath)) {
    fail("dist/seo-route-manifest.json is missing");
    return;
  }
  const manifest = JSON.parse(read(manifestPath));
  if (manifest.count !== EXPECTED_LEGACY_ROUTES || manifest.routes?.length !== EXPECTED_LEGACY_ROUTES) fail(`legacy dist route manifest count drifted from ${EXPECTED_LEGACY_ROUTES}`);
  const paths = manifest.routes.map((route) => route.path);
  if (new Set(paths).size !== paths.length) fail("dist route manifest contains duplicate paths");

  for (const route of manifest.routes) {
    const path = route.path === "/" ? join(DIST_DIR, "index.html") : join(DIST_DIR, route.path.slice(1), "index.html");
    if (!existsSync(path)) {
      fail(`missing prerendered page: ${route.path}`);
      continue;
    }
    const html = read(path);
    const canonical = route.path === "/" ? `${EXPECTED_ORIGIN}/` : `${EXPECTED_ORIGIN}${route.path}`;
    const canonicals = [...html.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]);
    if (canonicals.length !== 1 || canonicals[0] !== canonical) fail(`canonical mismatch for ${route.path}: ${canonicals.join(", ")}`);
    if ((html.match(/<h1(?:\s|>)/gi) ?? []).length !== 1) fail(`H1 count is not one for ${route.path}`);
    if (!/meta\s+name=["']robots["']\s+content=["'][^"']*index/i.test(html)) fail(`indexable robots meta missing for ${route.path}`);
    if (/caffeine\.xyz|localhost|127\.0\.0\.1|preview\.|staging/i.test(html)) fail(`forbidden host leaked into ${route.path}`);
    if (/<script\b[^>]*src=["']https?:\/\//i.test(html)) fail(`external executable script leaked into ${route.path}`);
  }

  const notFoundPaths = [join(DIST_DIR, "404.html"), join(DIST_DIR, "404", "index.html")];
  for (const path of notFoundPaths) {
    if (!existsSync(path)) {
      fail(`dedicated 404 artifact missing: ${relative(DIST_DIR, path)}`);
      continue;
    }
    const html = read(path);
    if (!/noindex\s*,?\s*nofollow/i.test(html)) fail(`${relative(DIST_DIR, path)} lacks noindex,nofollow`);
    if (/rel=["']canonical["']/i.test(html)) fail(`${relative(DIST_DIR, path)} unexpectedly has canonical`);
  }

  for (const privatePath of PRIVATE_APP_PATHS) {
    const path = join(DIST_DIR, privatePath.slice(1), "index.html");
    if (!existsSync(path)) {
      fail(`private app noindex shell missing: ${privatePath}`);
      continue;
    }
    const html = read(path);
    if (!/noindex\s*,?\s*nofollow/i.test(html)) fail(`private app route lacks noindex,nofollow: ${privatePath}`);
    if (/rel=["']canonical["']/i.test(html)) fail(`private app route unexpectedly has canonical: ${privatePath}`);
  }

  const distFiles = walk(DIST_DIR);
  const maps = distFiles.filter((path) => path.endsWith(".map"));
  if (maps.length) fail(`${maps.length} source map(s) present in dist`);
  const stockfishExec = distFiles.filter((path) => /assets\/stockfish\/.*\.(?:js|wasm)$/i.test(relative(DIST_DIR, path).replaceAll("\\", "/")));
  const stockfishJs = stockfishExec.filter((path) => path.endsWith(".js"));
  if (stockfishJs.length !== 1) fail(`dist contains ${stockfishJs.length} Stockfish JS loaders`);
  if (stockfishExec.length !== 2) fail(`dist contains ${stockfishExec.length} Stockfish executable assets, expected 2`);

  const perfPath = join(DIST_DIR, "phase6d-performance-report.json");
  if (!existsSync(perfPath)) fail("Phase 6D performance report is missing from dist");
  else {
    const perf = JSON.parse(read(perfPath));
    if (perf.sourceMapCount !== 0) fail("performance report indicates emitted source maps");
    if (perf.appJavaScriptBytes > perf.thresholds.appJavaScriptBytes) fail("application JavaScript exceeds Phase 6D threshold");
    if (perf.largestJavaScript?.bytes > perf.thresholds.largestJavaScriptBytes) fail("largest JavaScript asset exceeds Phase 6D threshold");
    if (perf.cssBytes > perf.thresholds.cssBytes) fail("CSS exceeds Phase 6D threshold");
  }

  const buildReportPath = join(DIST_DIR, "phase5-build-report.json");
  if (!existsSync(buildReportPath)) fail("build report is missing from dist");
  else {
    const build = JSON.parse(read(buildReportPath));
    if (build.indexableRoutes !== EXPECTED_LEGACY_ROUTES || build.prerenderedRoutes !== EXPECTED_LEGACY_ROUTES) fail("legacy build report route count drifted");
    if (build.childSitemaps !== EXPECTED_LEGACY_CHILD_SITEMAPS) fail("legacy build report child sitemap count drifted");
  }

  for (const name of ["chessanvil-opening-reference-v1.csv", "chessanvil-opening-reference-v1.json"]) {
    if (!existsSync(join(DIST_DIR, "data", name))) fail(`dataset artifact missing from dist: ${name}`);
  }

  const phase47ManifestPath = join(DIST_DIR, "phase47-route-manifest.json");
  if (!existsSync(phase47ManifestPath)) fail("Phase47 dist route manifest is missing");
  else {
    const phase47 = JSON.parse(read(phase47ManifestPath));
    if (phase47.count !== EXPECTED_PHASE47_ROUTES || phase47.routes?.length !== EXPECTED_PHASE47_ROUTES) fail(`Phase47 route manifest count drifted from ${EXPECTED_PHASE47_ROUTES}`);
    for (const route of phase47.routes ?? []) {
      const localized = join(DIST_DIR, route.path.slice(1), "index.html");
      if (!existsSync(localized)) fail(`Phase47 static localized page missing: ${route.path}`);
    }
  }

  pass("dist-release", `${manifest.routes.length} legacy + ${EXPECTED_PHASE47_ROUTES} localized prerendered routes across ${MULTILINGUAL_PUBLIC_MANIFEST.localeCount} locales; no maps; Stockfish executable count ${stockfishExec.length}`);
}

checkProjectIdentity();
checkStableBaseline();
checkStockfish();
checkPublicSitemaps();
checkRobots();
if (!SOURCE_ONLY) checkDist();
else pass("dist-release", "deferred until production build");

const report = {
  phase: "6E",
  generatedAt: new Date().toISOString(),
  mode: SOURCE_ONLY ? "source-only" : "built-release",
  expected: {
    projectId: EXPECTED_PROJECT_ID,
    origin: EXPECTED_ORIGIN,
    indexableRoutes: EXPECTED_ROUTES,
    legacyIndexableRoutes: EXPECTED_LEGACY_ROUTES,
    multilingualLocalizedRoutes: EXPECTED_PHASE47_ROUTES,
    multilingualLocaleCount: MULTILINGUAL_PUBLIC_MANIFEST.localeCount,
    childSitemaps: EXPECTED_CHILD_SITEMAPS,
  },
  checks,
  failures,
};

const reportDir = SOURCE_ONLY ? ROOT : DIST_DIR;
mkdirSync(reportDir, { recursive: true });
writeFileSync(join(reportDir, SOURCE_ONLY ? "PHASE6E_SOURCE_AUDIT.json" : "phase6e-release-audit.json"), JSON.stringify(report, null, 2));

for (const check of checks) console.log(`[phase6e] PASS ${check.name}: ${check.detail}`);
if (failures.length) {
  console.error("[phase6e] BLOCK — final release audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase6e] PASS — final ${SOURCE_ONLY ? "source" : "release"} audit completed with ${checks.length} gate groups.`);
