#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND, "..", "..");
const failures = [];
const checks = [];
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const expect = (ok, label) => {
  checks.push({ label, ok: Boolean(ok) });
  if (!ok) failures.push(label);
};

const slot = read("src/frontend/src/components/monetization/ContentAdSlot.tsx");
const provider = read("src/frontend/src/lib/monetization/ads-provider.ts");
const entitlement = read("src/frontend/src/hooks/use-entitlement.ts");
const privacy = read("src/frontend/src/pages/PrivacyPage.tsx");
const analytics = read("src/frontend/src/lib/product-analytics.ts");
const backend = read("src/backend/main.mo");
const types = read("src/backend/types.mo");
const migration = read("src/backend/migrations/20261004_125500.mo");
const pkg = JSON.parse(read("src/frontend/package.json"));
const publicAds = read("src/frontend/public/ads.txt");

expect(slot.includes("useEntitlement") && slot.includes("adsEligible"), "Free/Premium entitlement gate remains authoritative");
expect(slot.includes("mayRequestAds") && slot.includes("isAdSafePath"), "provider request is consent/config/path gated");
expect(slot.includes("data-ad-client") && slot.includes("data-ad-slot") && slot.includes("adsbygoogle"), "real AdSense request surface exists");
expect(provider.includes("pagead2.googlesyndication.com") && provider.includes("VITE_ADS_CMP_READY"), "approved provider origin and explicit CMP gate are present");
expect(!/ca-pub-\d{10,20}/.test(provider) && !/pub-\d{10,20}/.test(publicAds), "source does not fabricate or commit a publisher id");
expect(provider.includes("/account") && provider.includes("/analysis") && provider.includes("/training") && provider.includes("/play"), "private/core product path denylist is present");
expect(privacy.includes("Advertising and consent") && privacy.includes("Premium remains ad-free"), "privacy disclosure explains advertising boundary");
expect(read("src/frontend/src/pages/LearnArticlePage.tsx").includes("ContentAdSlot"), "learn articles have an editorial placement");
expect(read("src/frontend/src/pages/ResearchDetailPage.tsx").includes("ContentAdSlot"), "research notes have an editorial placement");
expect(read("src/frontend/src/pages/LocalizedSeoPage.tsx").includes('includes(page.kind)') && read("src/frontend/src/pages/LocalizedSeoPage.tsx").includes("ContentAdSlot"), "localized editorial pages have selective placements");
expect(read("src/frontend/src/components/analytics/ProductMetricsAdminPanel.tsx").includes("Ad-eligible slots") && read("src/frontend/src/components/analytics/ProductMetricsAdminPanel.tsx").includes("Ad requests"), "admin funnel exposes aggregate ad eligibility/request counters");
expect(read("src/frontend/scripts/phase36-audit.mjs").includes("phase5Integrated"), "historical Phase 36 placeholder-only guardrail is narrowly superseded by explicit Phase 5 integration");
expect(!read("src/frontend/src/pages/AnalysisPage.tsx").includes("ContentAdSlot") && !read("src/frontend/src/pages/TrainingPage.tsx").includes("ContentAdSlot") && !read("src/frontend/src/pages/PlayComputerPage.tsx").includes("ContentAdSlot"), "play/analyze/train remain ad-slot free");
for (const event of ["ad_slot_eligible", "ad_request_started", "ad_request_failed"]) {
  expect(analytics.includes(`\"${event}\"`), `frontend analytics includes ${event}`);
  expect(types.includes(`#${event}`) && backend.includes(`#${event}`), `backend aggregate metric includes ${event}`);
}
expect(migration.includes("#ad_slot_eligible") && migration.includes("productMetricCounts = Map.empty()") && migration.includes("productMetricState = { var accepted = 0; var lastPrunedDay = 0 }"), "folded metrics migration initializes the current aggregate schema within Caffeine check-limit=1");
expect(pkg.scripts["phase5:audit"]?.includes("phase5-monetization-audit"), "package exposes Phase 5 source audit");
expect(pkg.scripts.build?.includes("phase5-ads-config-audit") && pkg.scripts.build?.includes("phase5-ads-output") && pkg.scripts.build?.includes("phase5-monetization-audit"), "production build contains config, seller-record and Phase 5 gates");
expect(existsSync(join(FRONTEND, ".env.ads.example")), "ad configuration example exists");
const adsOutput = read("src/frontend/scripts/phase5-ads-output.mjs");
expect(adsOutput.includes("google.com, ${seller}, DIRECT, f08c47fec0942fa0"), "ads.txt generator emits the Google seller-record shape from the configured publisher id");

for (const check of checks) console.log(`[phase5-audit] ${check.ok ? "PASS" : "BLOCK"}: ${check.label}`);
if (failures.length) {
  console.error(`[phase5-audit] BLOCK — ${failures.length}/${checks.length} checks failed.`);
  process.exit(1);
}
console.log(`[phase5-audit] PASS — ${checks.length}/${checks.length} monetization checks passed.`);
