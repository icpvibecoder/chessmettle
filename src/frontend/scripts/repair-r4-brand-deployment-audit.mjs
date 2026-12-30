import fs from "node:fs";
import path from "node:path";

const frontend = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const root = path.resolve(frontend, "../..");
const read = (rel) => fs.readFileSync(path.resolve(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.resolve(root, rel));
const stat = (rel) => fs.statSync(path.resolve(root, rel));
const checks = [];
const check = (name, condition) => checks.push({ name, pass: Boolean(condition) });

const site = JSON.parse(read("src/frontend/src/config/site.json"));
const manifest = JSON.parse(read("src/frontend/public/site.webmanifest"));
const iiMetadata = JSON.parse(read("src/frontend/public/.well-known/ii-app-metadata"));
const rootManifest = read("caffeine.toml");
const frontendManifest = read("src/frontend/caffeine.toml");
const indexHtml = read("src/frontend/index.html");
const logo = read("src/frontend/src/components/brand/ChessMettleLogo.tsx");
const wordmark = read("src/frontend/src/components/brand/ChessMettleWordmark.tsx");
const structured = read("src/frontend/src/lib/structured-data.ts");
const sw = read("src/frontend/public/sw.js");
const prerender = read("src/frontend/scripts/prerender-public-routes.mjs");
const portable = read("src/frontend/src/lib/account/portable-coaching-data.ts");
const assetRules = read("src/frontend/public/.ic-assets.json5");
const env = JSON.parse(read("src/frontend/env.json"));
const frontendPackage = JSON.parse(read("src/frontend/package.json"));
const copyDeployment = read("src/frontend/scripts/repair-r4-copy-deployment-assets.mjs");
const agents = read("AGENTS.md");
const design = read("DESIGN.md");
const securityChecklist = read("SECURITY_DEPLOYMENT_CHECKLIST.md");

check("Root Caffeine project display name is ChessMettle", /name\s*=\s*"ChessMettle"/.test(rootManifest));
check("Caffeine workspace structure remains intact", rootManifest.includes("[workspace]") && rootManifest.includes('include = [ "src/**" ]') && rootManifest.includes('depends_on = [ "backend" ]'));
check("Frontend remains a Caffeine assets canister", frontendManifest.includes('type = "assets"') && frontendManifest.includes('commands = ["pnpm build"]'));
check("Site identity names ChessMettle", site.name === "ChessMettle");
check("Site tagline matches the approved identity", site.tagline === "Strategic. Resilient. Precise.");
check("Social image uses ChessMettle branding", site.socialImagePath === "/assets/generated/chessmettle-og.dim_1200x630.jpg");
check("Existing production origin is preserved instead of inventing a new domain", site.productionOrigin === "https://chessmettle.com");

for (const rel of [
  "src/frontend/public/assets/brand/chessmettle-primary-lockup.png",
  "src/frontend/public/assets/brand/chessmettle-primary-lockup-dark.png",
  "src/frontend/public/assets/brand/chessmettle-mark.png",
  "src/frontend/public/assets/brand/chessmettle-brand-identity-board.jpg",
  "src/frontend/public/assets/generated/chessmettle-logo.dim_192x192.png",
  "src/frontend/public/assets/generated/chessmettle-logo.dim_512x512.png",
  "src/frontend/public/assets/generated/chessmettle-og.dim_1200x630.jpg",
  "src/frontend/public/favicon.ico",
]) check(`Brand asset exists: ${rel.split("/").at(-1)}`, exists(rel));
check("Internet Identity logo is below the 1 MiB limit", stat("src/frontend/public/assets/generated/chessmettle-logo.dim_512x512.png").size < 1024 * 1024);
check("Primary logo component renders the approved mark asset", logo.includes('/assets/brand/chessmettle-mark.png'));
check("Wordmark uses the approved primary lockups", wordmark.includes("chessmettle-primary-lockup.png") && wordmark.includes("chessmettle-primary-lockup-dark.png"));
check("Compact wordmark names ChessMettle", wordmark.includes("Chess") && wordmark.includes("Mettle"));

check("Base document uses ChessMettle title", indexHtml.includes("ChessMettle — Strategic. Resilient. Precise."));
check("Base document uses ChessMettle social card", indexHtml.includes("chessmettle-og.dim_1200x630.jpg"));
check("Base document uses ChessMettle touch icon", indexHtml.includes("chessmettle-logo.dim_512x512.png"));
check("Structured data logo is ChessMettle", structured.includes("chessmettle-logo.dim_512x512.png"));
check("Structured data social fallback is ChessMettle", structured.includes("chessmettle-og.dim_1200x630.jpg"));

check("PWA manifest is rebranded", manifest.name === "ChessMettle" && manifest.short_name === "ChessMettle");
check("PWA manifest uses ChessMettle icons", manifest.icons.every((item) => item.src.includes("chessmettle-logo")));
check("PWA shortcuts use ChessMettle icons", manifest.shortcuts.every((shortcut) => shortcut.icons.every((item) => item.src.includes("chessmettle-logo"))));
check("Service worker caches the new brand icons", sw.includes("chessmettle-logo.dim_192x192.png") && sw.includes("chessmettle-logo.dim_512x512.png"));
check("Service worker migrates old cache namespaces", sw.includes('key.startsWith("chessanvil-static-")') && sw.includes('key.startsWith("chessmettle-static-")'));

check("Internet Identity metadata is rebranded", iiMetadata.name === "ChessMettle" && iiMetadata.description === "Strategic. Resilient. Precise.");
check("Internet Identity metadata uses a relative same-origin raster logo", iiMetadata.logo === "/assets/generated/chessmettle-logo.dim_512x512.png");
check("II metadata stays within name/description limits", [...iiMetadata.name].length <= 40 && [...iiMetadata.description].length <= 120);
check("Asset rules preserve .well-known uploads", assetRules.includes('"match": ".well-known"') && assetRules.includes('"ignore": false'));
check("II metadata has JSON/CORS headers", assetRules.includes('"Content-Type": "application/json"') && assetRules.includes('"Access-Control-Allow-Origin": "*"'));
check("II logo has CORS header rule", assetRules.includes('"match": "assets/generated/chessmettle-logo.dim_512x512.png"'));
check("Rebrand does not change II derivation origin", env.ii_derivation_origin === "undefined");

check("Intelligence receives a private noindex direct-load shell", prerender.includes('{ path: "/intelligence", title: "ChessMettle Intelligence Center"'));
check("Reference Explorer receives a private noindex direct-load shell", prerender.includes('{ path: "/reference", title: "ChessMettle reference explorer"'));
check("Private route shells are kept out of sitemaps", prerender.includes("PRIVATE_APP_PATHS") && prerender.includes("private app route leaked into sitemap URLs"));

check("Portable export uses the ChessMettle schema", /PORTABLE_COACHING_SCHEMA\s*=\s*"chessmettle\.coaching-export\.v2"/s.test(portable));
check("Legacy ChessAnvil coaching exports remain import-compatible", /LEGACY_PORTABLE_COACHING_SCHEMA\s*=\s*"chessanvil\.coaching-export\.v1"/s.test(portable));
check("Legacy browser storage namespace is intentionally retained", portable.includes('"chessanvil.history.v1"') && portable.includes('"chessanvil.review-ledger.v2"'));

check("R4 audit is part of the frontend build gate", frontendPackage.scripts.build.includes("repair-r4-brand-deployment-audit.mjs"));
check("R4 audit has a direct package script", frontendPackage.scripts["repair-r4:audit"] === "node scripts/repair-r4-brand-deployment-audit.mjs");
check("R4 deployment asset copier is retained after Vite build", frontendPackage.scripts.build.includes("repair-r4-copy-deployment-assets.mjs") && copyDeployment.includes("ii-app-metadata") && copyDeployment.includes(".ic-assets.json5"));
check("Connected UserLAnd validator ships with the candidate", exists("CHESSMETTLE_REPAIR_R4_VALIDATE_USERLAND.sh"));
check("Live-origin deployment audit ships with the candidate", exists("CHESSMETTLE_REPAIR_R4_LIVE_AUDIT.sh"));
check("Current project guidance names ChessMettle", agents.includes("Brand: ChessMettle") && agents.includes("Strategic. Resilient. Precise."));
check("Current design brief uses the ChessMettle corporate palette", design.includes("#0078FF") && design.includes("chessmettle-primary-lockup.png") && !design.includes("Hot-iron orange"));
check("Security checklist targets Repair R4", securityChecklist.startsWith("# ChessMettle Repair R4"));
check("R3 source gate is still retained", frontendPackage.scripts.build.includes("repair-r3-release-integrity-audit.mjs"));
check("R2 and R1 source gates are still retained", frontendPackage.scripts.build.includes("repair-r2-access-ux-audit.mjs") && frontendPackage.scripts.build.includes("repair-r1-chess-truth-audit.mjs"));
check("Real prior stable backend baseline remains present", exists(".old/src/backend/dist/backend.most"));

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
const visibleRoots = [path.resolve(root, "src/frontend/src"), path.resolve(root, "src/frontend/public")];
const textExt = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".html", ".xml", ".css", ".txt", ".md", ".webmanifest"]);
const oldBrandHits = [];
for (const dir of visibleRoots) {
  for (const file of walk(dir)) {
    if (!textExt.has(path.extname(file)) && path.basename(file) !== "ii-app-metadata") continue;
    let text;
    try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
    if (text.includes("ChessAnvil")) oldBrandHits.push(path.relative(root, file));
  }
}
check("No player-facing ChessAnvil brand strings remain in runtime/public text", oldBrandHits.length === 0);

const failed = checks.filter((item) => !item.pass);
for (const item of checks) console.log(`${item.pass ? "PASS" : "BLOCK"} ${item.name}`);
console.log(`\nRepair R4 brand/deployment source audit: ${checks.length - failed.length}/${checks.length} PASS`);
if (oldBrandHits.length) console.log(`Old-brand hits: ${oldBrandHits.join(", ")}`);
if (failed.length) process.exit(1);
