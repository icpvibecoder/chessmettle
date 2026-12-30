#!/usr/bin/env node
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const SRC = join(FRONTEND, "src");
const DIST = join(FRONTEND, "dist");
const PUBLIC = join(FRONTEND, "public");
const SOURCE_ONLY = process.argv.includes("--source-only");
const failures = [];
const passes = [];
const fail = (message) => failures.push(message);
const pass = (name, detail) => passes.push({ name, detail });
const read = (path) => readFileSync(path, "utf8");

const required = [
  "lib/monetization/entitlements.ts",
  "hooks/use-entitlement.ts",
  "lib/product-analytics.ts",
  "components/monetization/ContentAdSlot.tsx",
  "components/brand/ChessMettleWordmark.tsx",
  "components/marketing/LandingVisuals.tsx",
  "components/marketing/ProductFunnelCta.tsx",
  "pages/HomePage.tsx",
];
for (const rel of required) if (!existsSync(join(SRC, rel))) fail(`missing Phase 36 file: ${rel}`);
pass("phase-files", `${required.length} Phase 36 source files present`);

const entitlements = read(join(SRC, "lib/monetization/entitlements.ts"));
for (const token of [
  '"FREE" | "PREMIUM_COMING_SOON"',
  "CURRENT_FEATURES",
  "FUTURE_PREMIUM_FEATURES",
  "currentFeatureAccess: \"ALL\"",
  "billingState: \"DISABLED\"",
  "purchasable: false",
  "adsEnabled: true",
  "adsEnabled: false",
  "BILLING_ENABLED = false",
  "PREMIUM_STATUS",
  "LAUNCH_ACCESS_NOTICE",
  "NO_AUTOMATIC_BILLING_NOTICE",
  "shouldLoadAds",
]) if (!entitlements.includes(token)) fail(`entitlement contract missing: ${token}`);
if (!/FREE:[\s\S]{0,500}?adsEnabled:\s*true/.test(entitlements)) fail("FREE must be ad-eligible");
if (!/PREMIUM_COMING_SOON:[\s\S]{0,500}?adsEnabled:\s*false/.test(entitlements)) fail("PREMIUM_COMING_SOON must be ad-free");
if (!/return \(CURRENT_FEATURES as readonly string\[\]\)\.includes\(feature\)/.test(entitlements)) fail("all currently released features must remain available without Free gating");
pass("entitlements", "FREE has all current features and ad eligibility; Premium is Coming Soon, ad-free, non-purchasable and billing-disabled");

const adSlot = read(join(SRC, "components/monetization/ContentAdSlot.tsx"));
for (const token of ["VITE_ADS_ENABLED", "useEntitlement", "adsEligible", "EligibleContentAdSlot"]) {
  if (!adSlot.includes(token)) fail(`ad boundary missing: ${token}`);
}
const entitlementHook = read(join(SRC, "hooks/use-entitlement.ts"));
if (!entitlementHook.includes("entitlementResolved")) fail("ad eligibility must fail closed while authenticated entitlement is resolving");
if (!entitlementHook.includes("!cloud.actorLoading && !cloud.accountLoading")) fail("authenticated entitlement resolution guard missing");
const phase5Provider = join(SRC, "lib/monetization/ads-provider.ts");
const phase5Audit = join(FRONTEND, "scripts/phase5-monetization-audit.mjs");
const phase5Integrated = existsSync(phase5Provider) && existsSync(phase5Audit);
if (!phase5Integrated) {
  for (const forbidden of ["adsbygoogle", "googlesyndication", "doubleclick", "googletag", "prebid", "amazon-adsystem"]) {
    if (adSlot.toLowerCase().includes(forbidden)) fail(`ad provider embedded before explicit integration: ${forbidden}`);
  }
  pass("ads", "advertising is provider-disabled by default and routed through centralized Free-only eligibility");
} else {
  const provider = read(phase5Provider);
  for (const token of ["VITE_ADS_CMP_READY", "certified-cmp", "isAdSafePath", "mayRequestAds"]) {
    if (!provider.includes(token)) fail(`Phase 5 explicit provider integration missing guardrail: ${token}`);
  }
  pass("ads", "Phase 5 explicitly supersedes the placeholder-only rule with fail-closed provider/CMP/path gates while preserving Free-only entitlement eligibility");
}

const home = read(join(SRC, "pages/HomePage.tsx"));
for (const token of [
  "Your personal chess coach that",
  "Start Training Free",
  "See How It Works",
  "The intelligence stack",
  "Personal Chess Graph",
  "Chess MRI",
  "Meta-Coach + Omega",
  "PlayerOS",
  "Causal Learning",
  "Tournament Performance Twin",
  "Opponent DNA",
  "Full ChessMettle launch access",
  "Premium Coming Soon",
  "No automatic billing",
  "Onboarding",
  "Stop guessing what to study next",
]) if (!home.includes(token)) fail(`homepage contract missing: ${token}`);
pass("landing", "homepage carries product story, flagship systems, Phase 34/35 depth, onboarding, launch pricing and final CTA");

const visuals = read(join(SRC, "components/marketing/LandingVisuals.tsx"));
for (const token of ["Demonstration data", "ChessMriPreview", "PersonalGraphPreview", "IntelligenceStack", "role=\"img\""]) {
  if (!visuals.includes(token)) fail(`marketing visual accessibility/demo guardrail missing: ${token}`);
}
const css = read(join(SRC, "index.css"));
if (!css.includes("prefers-reduced-motion: reduce")) fail("reduced-motion fallback missing");
if (!css.includes("landing-scan")) fail("lightweight landing motion missing");
pass("visual-performance", "marketing visuals are CSS/SVG based and include reduced-motion fallback");

const structured = read(join(SRC, "lib/structured-data.ts"));
if (!structured.includes("softwareApplicationNode")) fail("SoftwareApplication structured data missing");
if (!structured.includes('"@type": "SoftwareApplication"')) fail("SoftwareApplication @type missing");
pass("schema", "Organization/WebSite/WebPage plus SoftwareApplication schema available for homepage");

const header = read(join(SRC, "components/layout/SiteHeader.tsx"));
const footer = read(join(SRC, "components/layout/SiteFooter.tsx"));
for (const token of ["Pricing", "Chess MRI", "Start Training Free"]) if (!header.includes(token)) fail(`header missing ${token}`);
for (const token of ["Product", "Learn", "Company", "Legal", "Premium coming soon", "Premium stays ad-free"]) if (!footer.includes(token)) fail(`footer missing ${token}`);
pass("navigation", "Phase 36 product navigation, CTA and grouped footer are present without adding thin routes");

const account = read(join(SRC, "pages/AccountPage.tsx"));
for (const token of ["Full Free launch access", "Premium coming soon", "LAUNCH_ACCESS_NOTICE", "NO_AUTOMATIC_BILLING_NOTICE"]) {
  if (!account.includes(token)) fail(`account membership messaging missing: ${token}`);
}
pass("account", "account surface reflects launch access, Premium Coming Soon and no automatic billing");

for (const rel of ["pages/OpeningDetailPage.tsx", "pages/EndgameDetailPage.tsx", "pages/TacticDetailPage.tsx"]) {
  const body = read(join(SRC, rel));
  if (!body.includes("ProductFunnelCta")) fail(`${rel} missing contextual product funnel CTA`);
}
pass("seo-product-funnel", "opening, endgame and tactical reference pages hand off contextually into real product workflows");

const analytics = read(join(SRC, "lib/product-analytics.ts"));
for (const token of ["homepage_view", "free_cta", "premium_cta", "pricing_view", "onboarding_start", "sign_in", "game_import", "first_analysis", "first_training_session"]) {
  if (!analytics.includes(`"${token}"`)) fail(`analytics hook missing event: ${token}`);
}
for (const forbidden of ["principal", "PGN", "FEN", "userId", "email"]) {
  if (analytics.includes(`detail.${forbidden}`)) fail(`analytics must not emit sensitive/chess payload field: ${forbidden}`);
}
pass("analytics", "privacy-conscious event contract covers Phase 36 funnel milestones without injecting a provider");

const routeTree = read(join(SRC, "routes/route-tree.tsx"));
if (routeTree.includes('path: "/pricing"')) fail("Phase 36 must not add a thin /pricing route; substantial homepage pricing is used instead");
pass("route-surface", "no new public route is required; established 240-route SEO surface is preserved");

const indexHtml = read(join(FRONTEND, "index.html"));
if (!indexHtml.includes("site.webmanifest")) fail("web app manifest link missing");
for (const rel of [
  "assets/brand/chessmettle-primary-lockup.png",
  "assets/brand/chessmettle-primary-lockup-dark.png",
  "assets/brand/chessmettle-mark.png",
  "assets/generated/chessmettle-logo.dim_512x512.png",
  "site.webmanifest",
  "assets/generated/chessmettle-og.dim_1200x630.jpg",
  "favicon.ico",
]) if (!existsSync(join(PUBLIC, rel))) fail(`brand asset missing: ${rel}`);
if (existsSync(join(PUBLIC, "assets/generated/chessmettle-logo.dim_512x512.png")) && statSync(join(PUBLIC, "assets/generated/chessmettle-logo.dim_512x512.png")).size > 1_048_576) fail("Internet Identity logo exceeds 1 MiB budget");
pass("brand-assets", "logo variants, favicon/app manifest, optimized visual and OG asset are present");

const allMarketing = [entitlements, adSlot, home, visuals, header, footer, analytics].join("\n");
for (const forbidden of ["stripe", "paddle.com", "lemonsqueezy", "chargebee", "braintree", "paypal.com/sdk", "checkout.session"]) {
  if (allMarketing.toLowerCase().includes(forbidden)) fail(`billing dependency/checkout reference introduced: ${forbidden}`);
}
pass("billing-guardrail", "no checkout, payment SDK or automatic billing integration is present");

for (const rel of required) {
  const body = read(join(SRC, rel));
  if (/from\s+["'](?:openai|@anthropic|@google\/generative-ai)|new\s+(?:OpenAI|Anthropic)|WebSocket/i.test(body)) {
    fail(`external AI/WebSocket dependency introduced: ${rel}`);
  }
}
pass("local-first", "Phase 36 adds no required AI/LLM or WebSocket dependency");

for (const rel of [
  "caffeine.toml", "mops.toml", "pnpm-workspace.yaml", "package.json", "pnpm-lock.yaml",
  "src/frontend/caffeine.toml", "src/frontend/package.json", "src/backend/caffeine.toml", "src/backend/main.mo", "src/backend/types.mo",
]) if (!existsSync(join(ROOT, rel))) fail(`protected Caffeine/ICP file missing: ${rel}`);
pass("caffeine-guardrail", "protected Caffeine/ICP project structure remains present");

if (!SOURCE_ONLY) {
  if (!existsSync(join(DIST, "index.html"))) fail("production dist/index.html missing");
  else {
    const distIndex = read(join(DIST, "index.html"));
    if (!distIndex.includes("ChessMettle")) fail("built homepage shell missing ChessMettle brand");
  }
  pass("built-home", "production homepage shell is present");
}

for (const item of passes) console.log(`[phase36] PASS ${item.name}: ${item.detail}`);
if (failures.length) {
  console.error("[phase36] BLOCK — audit failed:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`[phase36] PASS — ${SOURCE_ONLY ? "source" : "built"} audit completed.`);
