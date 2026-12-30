#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(frontend, "../..");
const read = (rel) => fs.readFileSync(path.resolve(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.resolve(root, rel));
const checks = [];
const check = (name, condition, detail = undefined) => checks.push({ name, pass: Boolean(condition), ...(detail === undefined ? {} : { detail }) });

const pkg = JSON.parse(read("src/frontend/package.json"));
const registry = JSON.parse(read("src/frontend/src/data/i18n/multilingual-registry.json"));
const directPrerender = read("src/frontend/scripts/prerender-public-routes.mjs");
const contact = read("src/frontend/src/components/editorial/ContactIssueForm.tsx");
const performance = read("src/frontend/src/lib/observability/field-performance.ts");
const performanceBudget = read("src/frontend/scripts/performance-budget.mjs");
const editorial = read("src/frontend/src/data/editorial-pages.ts");
const lessons = read("src/frontend/src/data/phase7-worked-lessons.ts");
const r4 = read("src/frontend/scripts/repair-r4-brand-deployment-audit.mjs");

const play = registry.pages.find((page) => page.id === "product.play");
const enPlayTitle = play?.locales?.en?.seoTitle ?? "";
check("priority Learn examples carry validation metadata", lessons.includes("WorkedLessonValidation") && lessons.includes("validation:"));
check("priority Learn set contains at least 20 worked lessons", (lessons.match(/slug:\s*"/g) ?? []).length >= 20);
check("R5 content trust audit exists", exists("src/frontend/scripts/repair-r5-content-trust-audit.cjs"));
check("support accepts a configured mailbox", contact.includes("VITE_SUPPORT_EMAIL") && contact.includes("mailto:"));
check("support accepts a configured HTTPS channel", contact.includes("VITE_SUPPORT_URL") && contact.includes('protocol === "https:"'));
check("unconfigured support preserves a local report", contact.includes("downloadReport") && contact.includes("Save report"));
check("production support state is described honestly", contact.includes("Production launch certification requires"));
check("performance evidence records current Core Web Vitals fields", ["lcpMs", "cls", "inpMs"].every((token) => performance.includes(token)));
check("performance evidence records first-task and engine readiness", performance.includes("firstTaskCompletedMs") && performance.includes("engineReadyMs"));
check("performance evidence stays out of normal player UI", performance.includes("__CHESSMETTLE_PERFORMANCE_EVIDENCE__"));
check("bundle report uses a live generation timestamp", performanceBudget.includes("new Date().toISOString()") && !performanceBudget.includes('generated: "2026-09-30"'));
check("bundle report includes gzip evidence", performanceBudget.includes("gzipSync") && performanceBudget.includes("largestJavaScriptGzipBytes"));
check("bundle report says device evidence is still required", performanceBudget.includes("deviceEvidenceRequiredForLaunch: true"));
check("editorial policy describes build-time content verification", editorial.includes("Every published tactic example, endgame solution, model-study PGN, opening main line"));
check("English localized Play landing has distinct editorial intent", enPlayTitle.includes("review") && enPlayTitle !== "Play chess against the computer", { enPlayTitle });
check("direct interactive Play title remains product-action focused", directPrerender.includes('"/play/computer", "Play chess vs computer — interactive board"'));
check("R4 rebrand/deployment audit remains retained", pkg.scripts.build.includes("repair-r4-brand-deployment-audit.mjs") && r4.includes("No player-facing ChessAnvil brand strings"));
check("R1-R3 repair gates remain retained", ["repair-r1-chess-truth-audit.mjs", "repair-r2-access-ux-audit.mjs", "repair-r3-release-integrity-audit.mjs"].every((token) => pkg.scripts.build.includes(token)));
check("real prior stable backend baseline remains present", exists(".old/src/backend/dist/backend.most"));
check("R5 device-evidence audit exists", exists("src/frontend/scripts/repair-r5-device-evidence-audit.mjs"));
check("R5 launch validator ships with the candidate", exists("CHESSMETTLE_REPAIR_R5_VALIDATE_USERLAND.sh"));

const failed = checks.filter((item) => !item.pass);
for (const item of checks) console.log(`${item.pass ? "PASS" : "BLOCK"} ${item.name}`);
console.log(`\nRepair R5 launch source audit: ${checks.length - failed.length}/${checks.length} PASS`);
fs.writeFileSync(path.join(root, "CHESSMETTLE_REPAIR_R5_SOURCE_AUDIT.json"), JSON.stringify({ generatedAt: new Date().toISOString(), pass: failed.length === 0, checks }, null, 2));
if (failed.length) process.exit(1);
