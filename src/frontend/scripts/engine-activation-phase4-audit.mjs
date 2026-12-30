#!/usr/bin/env node
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const appRoot = resolve(root, "../..");
const checks = [];
const pass = (name, ok, detail) => checks.push({ name, ok, detail });
const text = async (relative) => readFile(join(root, relative), "utf8");

const engine = await text("src/lib/phase45/phase45-engine.ts");
const readiness = await text("src/lib/phase45/engine-readiness.ts");
const panel = await text("src/components/analysis/EngineReadinessPanel.tsx");
const deep = await text("src/components/analysis/DeepAnalysisPanel.tsx");
const profiles = await text("src/lib/phase45/engine-profiles.ts");
const providers = await text("src/lib/phase45/provider-config.ts");
const maxReview = await text("src/lib/phase45/maximum-review.ts");
const vendor = await text("scripts/vendor-phase45-stockfish.mjs");
const verify = await text("scripts/verify-phase45-engine-assets.mjs");
const pkg = JSON.parse(await text("package.json"));

pass("Quick/Deep/Maximum remain separate engine identities", profiles.includes('stockfish-19-lite-single') && profiles.includes('stockfish-19-full-single') && profiles.includes('stockfish-19-full-multi'), "No Lite-as-full relabelling.");
pass("Deep explicitly falls back to Quick", engine.includes("full-single-unavailable→lite-single"), "Deep remains usable without misrepresenting the provider.");
pass("Maximum has full fallback chain", engine.includes("full-multi-unavailable→full-single-unavailable→lite-single"), "Maximum → Deep → Quick is explicit in provenance.");
pass("Requested mode preserved in fallback provenance", engine.includes("modeRequested: requested") && engine.includes('modeRequested: "maximum"'), "UI/analytics can distinguish requested vs actual tier.");
pass("Readiness preflight validates local full-asset manifest", readiness.includes("PHASE45_ENGINE_ASSETS.json") && readiness.includes("REQUIRED_FULL_ASSETS") && readiness.includes("sha256"), "Large WASM is not downloaded merely to paint readiness.");
pass("Maximum checks browser isolation/threading", readiness.includes("crossOriginIsolated") && readiness.includes("sharedArrayBuffer") && readiness.includes("logicalCores"), "Maximum cannot claim readiness on unsupported browsers/devices.");
pass("Engine readiness UI is wired into real deep analysis", deep.includes("EngineReadinessPanel") && panel.includes("Phase 4 · Engine readiness"), "Status is user-visible in the actual analysis surface.");
pass("Full Stockfish vendor script remains pinned", vendor.includes('VERSION = "19.0.0"') && vendor.includes("releaseCommit") && vendor.includes("stockfish-19-single.wasm") && vendor.includes("stockfish-19.wasm"), "Acquisition is deterministic/pinned.");
pass("Static full-engine integrity verifier remains present", verify.includes("SHA-256") && verify.includes("stockfish-19-single.wasm") && verify.includes("stockfish-19.wasm"), "Production promotion requires local hash evidence.");
pass("Optional Lc0/Maia remain same-origin/checksum gated", providers.includes("same-origin") && providers.includes("artifactSha256") && providers.includes("license"), "No frontend secrets or unqualified checkpoint activation.");
pass("Optional models cannot override Stockfish authority", maxReview.includes("No provider voting or score averaging") && maxReview.includes("final RESERVED unrestricted Stockfish"), "Lc0/Maia remain supplementary.");
pass("Phase 4 package scripts are available", Boolean(pkg.scripts?.["phase4-engine:vendor-stockfish"] && pkg.scripts?.["phase4-engine:verify-assets"] && pkg.scripts?.["phase4-engine:audit"]), "UserLAnd can acquire, verify and audit explicitly.");
pass("Real .old upgrade baseline preserved", existsSync(join(appRoot, ".old/src/backend/dist/backend.most")), "Deployment repair baseline is still present.");
pass("Phase 48 production architecture preserved", existsSync(join(appRoot, "PHASE48H_STATUS.json")) && existsSync(join(appRoot, "PHASE48H_SOURCE_VERIFICATION.md")), "Engine work did not overwrite corpus architecture.");
pass("Phase 1/2/3 handoffs preserved", ["CHESSANVIL_MOBILE_UX_PHASE1_HANDOFF.md", "CHESSANVIL_INTELLIGENCE_DISCOVERY_PHASE2_HANDOFF.md", "CHESSANVIL_ACTIVATION_NATIVE_POLISH_PHASE3_HANDOFF.md"].every((name) => existsSync(join(appRoot, name))), "Cumulative package provenance remains intact.");

let fullAssets = false;
const fullManifest = join(root, "public/assets/stockfish/PHASE45_ENGINE_ASSETS.json");
if (existsSync(fullManifest)) {
  try {
    const manifest = JSON.parse(await readFile(fullManifest, "utf8"));
    fullAssets = ["stockfish-19-single.js", "stockfish-19-single.wasm", "stockfish-19.js", "stockfish-19.wasm"].every((name) => existsSync(join(root, "public/assets/stockfish", name)) && manifest.assets?.[name]?.sha256);
  } catch {
    fullAssets = false;
  }
}

const failed = checks.filter((item) => !item.ok);
for (const item of checks) console.log(`[${item.ok ? "PASS" : "BLOCK"}] ${item.name} — ${item.detail}`);
console.log(`\nPhase 4 source audit: ${checks.length - failed.length}/${checks.length} PASS.`);
console.log(fullAssets
  ? "[RUNTIME-ASSETS PASS] Full single/multithread Stockfish files appear present with a local manifest; run phase4-engine:verify-assets and live worker smoke before production certification."
  : "[RUNTIME-ASSETS REVIEW] Full Stockfish binaries are not bundled in this source environment. Quick is operational; Deep/Maximum use explicit fallback until UserLAnd vendoring + verification completes.");
if (failed.length) process.exit(1);
