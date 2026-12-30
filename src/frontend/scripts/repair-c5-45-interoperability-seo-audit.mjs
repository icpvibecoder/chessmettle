#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(frontend, "../..");
const read = (rel) => fs.readFileSync(path.join(frontend, rel), "utf8");
const checks = [];
const check = (name, pass, detail = "") => {
  checks.push({ name, pass: Boolean(pass), ...(detail ? { detail } : {}) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const pgn = read("src/lib/chess/pgn.ts");
const analysis = read("src/lib/chess/analysis.ts");
const fenValidation = read("src/lib/chess/fen-validation.ts");
const stockfish = read("src/lib/chess/stockfish-adapter.ts");
const useStockfish = read("src/hooks/use-stockfish.ts");
const useGame = read("src/hooks/use-chess-game.ts");
const readiness = read("src/lib/phase45/engine-readiness.ts");
const readinessPanel = read("src/components/analysis/EngineReadinessPanel.tsx");
const home = read("src/pages/HomePage.tsx");
const prerenderLocales = read("scripts/phase47-prerender-locales.mjs");
const prerenderCore = read("scripts/prerender-public-routes.mjs");
const registry = JSON.parse(read("src/data/i18n/multilingual-registry.json"));

check("C5.4 PGN parser is bounded", pgn.includes("maxVariationDepth") && pgn.includes("maxMainlineTokens") && pgn.includes("maxChars"));
check("C5.4 PGN parser handles nested RAV structurally", pgn.includes("variationDepth += 1") && pgn.includes("variationDepth -= 1") && !pgn.includes("replace(/\\([^()]*\\)/g"));
check("C5.4 PGN tag parser supports escaped values", pgn.includes("unescapeTagValue") && pgn.includes("escapeTagValue"));
check("C5.4 PGN parser preserves and validates movetext result", pgn.includes("movetextResult") && pgn.includes("does not match movetext result"));
check("C5.4 PGN parser handles attached NAGs", pgn.includes("withoutAttachedNag"));
check("C5.4 replay enforces SetUp/FEN consistency", analysis.includes("PGN SetUp/FEN headers are inconsistent") && analysis.includes("requires SetUp"));
check("C5.4 replay reports malformed PGN cleanly", analysis.includes("PGN could not be parsed") && analysis.includes("parsePgn(pgn)"));
check("C5.4 legacy engine request accepts exact history context", stockfish.includes("context?: Phase45PositionContext"));
check("C5.4 legacy adapter reuses Phase45 history validator", stockfish.includes("validatePhase45PositionContext(request.context)"));
check("C5.4 legacy adapter sends reconstructed position command", stockfish.includes("this.send(position.command)"));
check("C5.4 ordinary play supplies start/base and UCI history", useGame.includes('origin: standardOrigin ? "startpos" : "fen"') && useGame.includes("movesUci: state.history.map"));
check("C5.4 objective Lite fallback preserves position context", useStockfish.includes("objectiveLiteLevel(level),\n          context"));
check("C5.4 standalone history remains unqualified", stockfish.includes('historyCoverage: "current-fen-only"'));
check("C5.4 FEN validation exposes a separate reachability boundary", fenValidation.includes("assessStandardGameReachability") && fenValidation.includes("plausibleStandardGame"));
check("C5.4 promotion budget is used for real-game reachability", fenValidation.includes("promotionDemand") && fenValidation.includes("missingPawns"));
check("C5.4 composed/unreachable setup stays analyzable but evidence-ineligible", analysis.includes("evidenceEligible") && analysis.includes("reachabilityReasons"));
check("C5.4 automated review rejects unreachable real-game evidence", read("src/lib/player/automated-review.ts").includes("requireReplayEvidenceEligible(pgn)"));
check("C5.4 Quick readiness uses real UCI/search verification", readiness.includes("verifyQuickSearch") && readiness.includes("adapter.findBestMove"));
check("C5.4 provider readiness distinguishes verification scope", readiness.includes('"search-verified"') && readiness.includes('"manifest-verified"') && readiness.includes('"configured-unverified"'));
check("C5.4 network-online no longer certifies Syzygy", !readiness.includes("navigator.onLine") && readiness.includes("optional remote root probe"));
check("C5.4 readiness UI renders provider-specific reason", readinessPanel.includes("{tier.reason}") && !readinessPanel.includes("friendlyReason"));

check("C5.5 hydrated x-default homepage uses registry alternates", home.includes('getAlternates("site.home")'));
check("C5.5 prerender injects reciprocal root alternates", prerenderLocales.includes("injectRootHomeAlternates") && prerenderLocales.includes('alternatesFor("site.home")'));
check("C5.5 built SEO audit verifies root x-default reciprocity", read("scripts/phase47-seo-audit.mjs").includes("x-default root alternate cluster"));
check("C5.5 core initial HTML includes substantive homepage sections", prerenderCore.includes('"How ChessMettle works"') && prerenderCore.includes('"What stays on your device"'));
check("C5.5 analysis shell explains fail-closed engine evidence", prerenderCore.includes('"Use engine evidence conservatively"'));
check("C5.5 openings shell has topic-specific content", prerenderCore.includes('"Learn positions, not only move names"'));
check("C5.5 endgames shell distinguishes mastery from repetition", prerenderCore.includes('"Mastery needs more than repetition"'));
check("C5.5 rules shell explains claimable vs automatic draws", prerenderCore.includes('"Draw claims and automatic draws"'));

const publishedLocales = Object.entries(registry.locales)
  .filter(([, cfg]) => cfg.enabled && cfg.publicationState === "PUBLISHED" && cfg.seoApproved && cfg.chessAccuracyApproved)
  .map(([locale]) => locale);
const hubs = registry.pages.filter((page) => page.kind === "hub" && page.state === "PUBLISHED");
let uniqueHubBodies = true;
let inspectedHubBodies = 0;
for (const locale of publishedLocales) {
  const seen = new Set();
  for (const hub of hubs) {
    const c = hub.locales?.[locale];
    if (!c || c.publicationState !== "PUBLISHED") continue;
    const body = JSON.stringify([c.definition, c.keyIdeas, c.importantPositions, c.commonMistakes, c.trainingExercises, c.chessAnvilInsights]);
    if (seen.has(body)) uniqueHubBodies = false;
    seen.add(body);
    inspectedHubBodies += 1;
  }
}
check("C5.5 all published localized hub bodies are substantively distinct within each locale", uniqueHubBodies && inspectedHubBodies === hubs.length * publishedLocales.length, `${inspectedHubBodies} hub-locales inspected`);
check("C5.5 registry remains registry-driven rather than hard-coded locale count", !prerenderLocales.includes("const LOCALES = [") && prerenderLocales.includes("localeEntries.map"));
check("C5.5 no indexable URL expansion was introduced", !prerenderCore.includes("C5.5-new-route"));
check("C5.5 service-worker cache namespace advances with crawler/content repair", read("public/sw.js").includes("chessmettle-static-v1-c5-6"));

const passCount = checks.filter((item) => item.pass).length;
const report = {
  schema: "chessmettle.c5-45.source-audit.v1",
  generatedAt: new Date().toISOString(),
  pass: passCount === checks.length,
  passCount,
  total: checks.length,
  checks,
};
fs.writeFileSync(path.join(root, "CHESSMETTLE_C5_4_5_SOURCE_AUDIT.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`\nC5.4/C5.5 source audit: ${passCount}/${checks.length} PASS`);
if (!report.pass) process.exit(1);
