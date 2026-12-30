#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const FRONT = join(HERE, "..");
const ROOT = join(FRONT, "..", "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const has = (rel, token) => read(rel).includes(token);
const failures = [];
const passes = [];
const expect = (ok, name, detail = "") => (ok ? passes : failures).push({ name, detail });

const analysis = read("src/frontend/src/pages/AnalysisPage.tsx");
const training = read("src/frontend/src/pages/TrainingPage.tsx");
const play = read("src/frontend/src/pages/PlayComputerPage.tsx");
const languageMenu = read("src/frontend/src/components/i18n/LanguageMenu.tsx");
const languageSwitcher = read("src/frontend/src/components/i18n/LanguageSwitcher.tsx");
const header = read("src/frontend/src/components/layout/SiteHeader.tsx");
const mobile = read("src/frontend/src/components/layout/MobileNav.tsx");
const appShell = read("src/frontend/src/components/layout/AppShell.tsx");
const pwaBar = read("src/frontend/src/components/product/PwaStatusBar.tsx");
const swRegister = read("src/frontend/src/lib/pwa/register-service-worker.ts");
const sw = read("src/frontend/public/sw.js");
const manifest = JSON.parse(read("src/frontend/public/site.webmanifest"));
const entitlement = read("src/frontend/src/lib/monetization/entitlements.ts");
const account = read("src/frontend/src/pages/AccountPage.tsx");
const metrics = read("src/frontend/src/components/analytics/ProductMetricsAdminPanel.tsx");
const registry = JSON.parse(read("src/frontend/src/data/i18n/multilingual-registry.json"));

expect(analysis.includes('const [pgn, setPgn] = useState("")'), "analysis starts without pretending sample PGN is user data");
expect(analysis.includes("ChessMettle demo — punish a blunder") && analysis.includes("analysis.demo.panel"), "explicit demo analysis exists");
expect(analysis.includes('trackProductEvent("onboarding_start"') && analysis.includes('entry: "analysis.demo"'), "demo activation is instrumented");
expect(analysis.includes("analysis.engine_starting") && analysis.includes("analysis.error_state"), "analysis loading/error states are explicit");
expect(analysis.includes("emptyInput") && analysis.includes("emptyFen"), "analysis empty input states are explicit");
expect(training.includes('useLocalStorage<boolean>("chessanvil.activation.starter.v1"'), "starter completion persists locally");
expect(training.includes('source: "starter-drill"') && training.includes('"onboarding_start"'), "starter activation is instrumented");
expect(play.includes("play.engine_starting") && play.includes("play.engine_fallback"), "play engine startup/fallback states are explicit");

expect(languageMenu.includes("const currentLocale = pathLocale ?? productLocale"), "compact language menu is persistent on all routes");
expect(languageSwitcher.includes("const currentLocale = pathLocale ?? productLocale"), "full language switcher is persistent on all routes");
expect(header.includes("<LanguageMenu />") && !header.includes('{locale ? <div className="xl:hidden"><LanguageMenu /></div> : null}'), "header always exposes language access");
expect(mobile.includes('<div className="border-t-2 border-border px-4 py-3"><LanguageSwitcher /></div>'), "mobile drawer always exposes language access");

for (const locale of ["en", "fr", "ru", "zh-hans"]) {
  const product = registry.locales?.[locale]?.ui?.product;
  for (const key of ["demoEyebrow","demoTitle","demoBody","demoButton","engineStarting","analysisErrorTitle","retryDemo","clearInput","emptyInput","emptyFen","intelligence"]) {
    expect(Boolean(product?.analysis?.[key]), `localized analysis copy ${locale}:${key}`);
  }
  for (const key of ["engineStartingBody","engineFallbackBody","intelligence"]) expect(Boolean(product?.play?.[key]), `localized play copy ${locale}:${key}`);
  expect(Boolean(product?.training?.intelligence), `localized training intelligence copy ${locale}`);
}

expect(appShell.includes("<PwaStatusBar />"), "PWA/offline status is mounted globally");
expect(pwaBar.includes("beforeinstallprompt") && pwaBar.includes("pwa-update-ready") && pwaBar.includes("navigator.onLine"), "PWA component exposes install/update/offline states");
expect(swRegister.includes("registration.waiting") && swRegister.includes("pwa-activate-update"), "service-worker update handoff targets waiting worker");
expect(sw.includes('type === "SKIP_WAITING"') && (sw.includes("chessanvil-static-v8-activation-polish") || sw.includes("chessmettle-static-v1-r")), "service worker supports safe version activation");
expect(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length === 4, "PWA manifest provides four core task shortcuts");
expect(["/play/computer?source=pwa-shortcut","/analysis?source=pwa-shortcut","/training?source=pwa-shortcut","/intelligence?source=pwa-shortcut"].every((url) => manifest.shortcuts.some((item) => item.url === url)), "PWA shortcuts cover Play/Analyze/Train/Intelligence");
expect(has("src/frontend/public/offline.html", "noindex,nofollow"), "offline page stays non-indexable");
expect(["/account", "/analysis", "/training", "/intelligence", "/play"].every((token) => sw.includes(token)), "private/core workflows stay outside navigation cache");

expect(entitlement.includes("futurePremiumAccess: false") && !entitlement.includes("return tier === \"PREMIUM_COMING_SOON\""), "coming-soon entitlement does not unlock unshipped future features");
expect(entitlement.includes("PREMIUM_AVAILABILITY_NOTICE"), "premium availability has an explicit launch notice");
expect(account.includes("currentPolicy.label") && account.includes("PREMIUM_AVAILABILITY_NOTICE"), "account plan card explains current launch access");

expect(metrics.includes('countEntry("task_started", "analysis.")'), "aggregate funnel separates analysis starts");
expect(metrics.includes('countEntry("task_started", "training.")'), "aggregate funnel separates training starts");
expect(metrics.includes('countEntry("task_started", "play.")'), "aggregate funnel separates play starts");
expect(metrics.includes("reached a usable result") && metrics.includes("completed a drill"), "aggregate funnel reports completion ratios by task");

expect(existsSync(join(ROOT, ".old/src/backend/dist/backend.most")), "real .old backend baseline preserved");
expect(!existsSync(join(ROOT, "src/backend/migrations/20261004_105500.mo")), "superseded extra migration remains removed");
expect(existsSync(join(ROOT, "src/backend/migrations/20261004_125500.mo")), "folded migration remains present");
for (const rel of [
  "src/frontend/src/lib/phase45/phase45-engine.ts",
  "src/frontend/src/lib/phase45/maximum-review.ts",
  "src/frontend/src/corpus/repository.ts",
  "src/frontend/src/corpus/evidence.ts",
  "src/frontend/src/corpus/position-evidence.ts",
  "src/frontend/src/corpus/personal-intelligence.ts",
]) expect(existsSync(join(ROOT, rel)), `preserved ${rel.split('/').at(-1)}`);

for (const item of passes) console.log(`PASS  ${item.name}${item.detail ? ` — ${item.detail}` : ""}`);
for (const item of failures) console.error(`BLOCK ${item.name}${item.detail ? ` — ${item.detail}` : ""}`);
console.log(`\nPhase 3 activation/native polish audit: ${passes.length}/${passes.length + failures.length} PASS`);
if (failures.length) process.exit(1);
