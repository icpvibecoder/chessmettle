#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8");
const checks = [];
const add = (name, pass, detail = "") => checks.push({ name, pass: Boolean(pass), detail });

const board = read("src/components/chess/ChessBoard.tsx");
const training = read("src/pages/TrainingPage.tsx");
const analysis = read("src/pages/AnalysisPage.tsx");
const home = read("src/pages/HomePage.tsx");
const css = read("src/index.css");
const appShell = read("src/components/layout/AppShell.tsx");
const rail = read("src/components/layout/MobileRailAccessibility.tsx");
const taskBar = read("src/components/layout/MobileTaskBar.tsx");
const header = read("src/components/layout/SiteHeader.tsx");
const footer = read("src/components/layout/SiteFooter.tsx");
const mobileNav = read("src/components/layout/MobileNav.tsx");
const languageMenu = read("src/components/i18n/LanguageMenu.tsx");
const languageSwitcher = read("src/components/i18n/LanguageSwitcher.tsx");

const intelligencePage = read("src/pages/IntelligencePage.tsx");
const intelligenceDirectory = read("src/components/intelligence/IntelligenceDirectory.tsx");
const featureSearch = read("src/components/intelligence/FeatureSearchDialog.tsx");
const intelligenceCopy = read("src/i18n/intelligence-ui.ts");
const registry = JSON.parse(read("src/data/i18n/multilingual-registry.json"));
const runtime = JSON.parse(read("src/data/i18n/runtime-locales.json"));

add("board defines eight equal grid rows", board.includes("grid-cols-8 grid-rows-8"));
add("board buttons fill each grid cell", board.includes("flex h-full min-h-0 w-full min-w-0"));
add("starter/due task renders before daily status", training.indexOf('data-ocid="training.starter_drill.panel"') < training.indexOf('data-ocid="training.daily_plan"'));
add("daily status is a compact mobile rail", training.includes("training-status-rail"));
add("analysis optional recall uses mobile disclosure", analysis.includes('ocid="analysis.recall_disclosure"') && analysis.includes("mobileDefaultOpen={preRevealLocked}"));
add("analysis PGN input is compact on phones", analysis.includes("min-h-28 font-mono text-xs sm:min-h-72"));
add("home primary training action moved into page header", home.includes('entry: "home.header.training"') && home.indexOf('data-ocid="home.start_free_button"') < home.indexOf('id="product"'));
add("home has only one primary training CTA marker", (home.match(/data-ocid="home\.start_free_button"/g) ?? []).length === 1);
add("whole shell reserves mobile task-bar clearance", appShell.includes("mobile-task-clearance") && css.includes(".mobile-task-clearance"));
add("focus scrolling reserves fixed-bar space", css.includes("scroll-padding-bottom: calc(5.25rem + env(safe-area-inset-bottom))"));
add("footer attribution is persistently underlined", footer.includes('className="text-primary underline underline-offset-4"'));
add("rail accessibility helper is mounted globally", appShell.includes("<MobileRailAccessibility />"));
add("mobile rails become keyboard focusable", rail.includes("rail.tabIndex = 0"));
add("mobile rails have accessible region naming", rail.includes('setAttribute("aria-label", label)'));
add("mobile rail arrow-key scrolling implemented", rail.includes('event.key === "ArrowRight"') && rail.includes('event.key === "ArrowLeft"'));
add("mobile rail Home/End keyboard support implemented", rail.includes('event.key === "Home"') && rail.includes('event.key === "End"'));
add("mobile rails expose visible focus treatment", css.includes(".mobile-card-rail:focus-visible"));
add("localized home active state uses semantic route identity", taskBar.includes('runtimeSemanticId(pathname) === "site.home"') || taskBar.includes('semantic === "site.home"'));
add("localized product hub active states use semantic identity", taskBar.includes('semantic === "product.play"') && taskBar.includes('semantic === "hub.analysis"') && taskBar.includes('semantic === "hub.training"'));
add("quick task labels come from localized chrome copy", taskBar.includes("copy?.[copyKey] ?? fallback"));
add("language menu maps root home into localized semantic route", languageMenu.includes('location.pathname === "/" ? "site.home"'));
add("language switcher maps root home into localized semantic route", languageSwitcher.includes('location.pathname === "/" ? "site.home"'));
add("header keeps product locale outside prefixed routes", header.includes("localeFromPath(location.pathname) ?? productLocale"));
add("mobile nav keeps product locale outside prefixed routes", mobileNav.includes("localeFromPath(location.pathname) ?? productLocale"));
add("footer keeps product locale outside prefixed routes", footer.includes("localeFromPath(location.pathname) ?? productLocale"));
add("advanced Intelligence/Reference chrome is localized", header.includes("copy?.intelligence") && mobileNav.includes("copy?.referenceDescription"));
add("Intelligence page shell uses locale-aware copy", intelligencePage.includes("intelligenceUi(locale)") && intelligencePage.includes("ui.progressTitle"));
add("Intelligence directory controls use locale-aware copy", intelligenceDirectory.includes("ui.directoryTitle") && intelligenceDirectory.includes("ui.searchPlaceholder") && intelligenceDirectory.includes("ui.openSystem"));
add(
  "non-English directory prose avoids raw English evidence notes",
  /locale\s*===\s*"en"\s*\?\s*item\.summary\s*:\s*ui\.categoryDescriptions\[item\.category\]/s.test(
    intelligenceDirectory,
  ) &&
    /locale\s*===\s*"en"\s*\?\s*\(?\s*<p[\s\S]*?\{item\.evidenceNote\}[\s\S]*?<\/p>\s*\)?\s*:\s*null/s.test(
      intelligenceDirectory,
    ),
);
add("global feature search controls use locale-aware copy", featureSearch.includes("ui.featureSearchTrigger") && featureSearch.includes("ui.featureSearchTitle") && featureSearch.includes("ui.featureSearchPlaceholder"));
add("Intelligence locale file covers four published locales", ["en:", "fr:", "ru:", '"zh-hans":'].every((marker) => intelligenceCopy.includes(marker)));
add("localized Intelligence breadcrumb returns to locale home", intelligencePage.includes('runtimeLocalizedPath("site.home", locale)'));
add("desktop intelligence shortcut carries locale", appShell.includes('productHref("/intelligence", locale)'));
add("R1 behavioral suite retained", existsSync(join(root, "scripts/repair-r1-behavioral-smoke.cjs")));
add("R1 truth audit retained", existsSync(join(root, "scripts/repair-r1-chess-truth-audit.mjs")));
add("Phase 5 corpus audit retained", existsSync(join(root, "scripts/corpus-reference-phase5-audit.mjs")));

const locales = Object.keys(registry.locales).filter((locale) => registry.locales[locale].enabled && registry.locales[locale].publicationState === "PUBLISHED");
const requiredChrome = ["quickNav","quickHome","quickPlay","quickAnalyze","quickTrain","quickIntelligence","intelligence","intelligenceCenter","referenceGames","openMenu","scrollableCards","language","changeLanguage"];
for (const locale of locales) {
  const sourceChrome = registry.locales[locale]?.ui?.chrome ?? {};
  const runtimeChrome = runtime.locales[locale]?.ui?.chrome ?? {};
  add(`${locale}: R2 chrome copy complete`, requiredChrome.every((key) => typeof sourceChrome[key] === "string" && sourceChrome[key].trim().length > 0));
  add(`${locale}: generated runtime carries R2 chrome copy`, requiredChrome.every((key) => runtimeChrome[key] === sourceChrome[key]));
  const analysisCopy = registry.locales[locale]?.ui?.product?.analysis ?? {};
  add(`${locale}: compact recall copy localized`, Boolean(analysisCopy.recallTitle && analysisCopy.recallHint));
}

const failed = checks.filter((item) => !item.pass);
for (const check of checks) console.log(`${check.pass ? "PASS" : "BLOCK"}  ${check.name}${check.detail ? ` — ${check.detail}` : ""}`);
console.log(`\nRepair R2 access/UX audit: ${checks.length - failed.length}/${checks.length} PASS`);
if (failed.length) process.exit(1);
