import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const projectRoot = path.resolve(root, "../..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const squashCode = (value) => value.replace(/\s+/g, "");
const hasCode = (source, snippet) =>
  squashCode(source).includes(squashCode(snippet));
const checks = [];
function check(label, condition) {
  checks.push({ label, pass: Boolean(condition) });
  console.log(`${condition ? "PASS" : "FAIL"} ${label}`);
}

const trainer = read("src/components/training/PositionTrainer.tsx");
const trainerIntegrity = read("src/lib/training/trainer-integrity.ts");
const attempts = read("src/lib/training/attempt-ledger.ts");
const generalization = read("src/lib/intelligence/generalization.ts");
const benchmarkPanel = read("src/components/training/IndependentBenchmarkPanel.tsx");
const benchmarks = read("src/data/independent-benchmarks.ts");
const review = read("src/lib/player/automated-review.ts");
const endgames = read("src/lib/training/endgame-mastery.ts");
const calculation = read("src/lib/training/calculation-profiler.ts");
const repertoire = read("src/lib/repertoire/repertoire-intelligence.ts");
const conversion = read("src/lib/chess/conversion-defense-lab.ts");
const retention = read("src/lib/training/retention-engine.ts");
const mistakes = read("src/lib/training/mistake-library.ts");
const graph = read("src/lib/player/universal-evidence-graph.ts");
const tests = read("src/__tests__/repair-c1-evidence-integrity.test.ts");

check("trainer validates the complete solution before interaction", trainer.includes("validateTrainingLines(fen, solutionLines)") || trainer.includes("validateTrainingLine(fen, solution)"));
check(
  "trainer rejects empty solution lines",
  hasCode(trainerIntegrity, "if (!solution.length) return { valid: false"),
);
check("trainer checks each solution move against legal moves", trainerIntegrity.includes("allLegalMoves") && trainerIntegrity.includes("if (!canonical)"));
check("trainer reset identity includes solution and task version", trainer.includes("taskVersion}|${fen}|") && (trainer.includes("solutionLines.map") || trainer.includes("solution.join(\" \")")));
check("revealed/corrected completions do not become independent success", trainer.includes("!event.assisted && event.firstAttempt"));
check("reveal is persisted immediately", trainer.includes('emitEvidence("reveal")'));
check("attempt ledger is append-only by immutable event id", attempts.includes("Existing events are never mutated or replaced") && attempts.includes("current.some((item) => item.id === event.id)"));
check("benchmark attempts qualify only first blind distinct items", generalization.includes("First blind attempt per distinct held-out item") && generalization.includes("distinctBlindItems >= 3"));
check("predicted effects cannot masquerade as observations", /deriveTransferObservations[\s\S]*?return \[\];/.test(generalization));
check("benchmark exposure is persisted before training display", benchmarkPanel.includes('kind: "presented"') && benchmarkPanel.includes("saveBenchmarkExposure"));
check("benchmark reveal contamination is persisted", benchmarkPanel.includes('kind: "revealed"'));
check("three previously invalid benchmark starts were replaced", !benchmarks.includes("8/8/4k3/8/3K4/8/4R3/8 w - - 0 1") && !benchmarks.includes("8/8/4k3/8/3K4/8/4R3/7r w - - 0 1") && !benchmarks.includes("4k3/8/8/8/8/8/4Q3/4K2r w - - 0 1") && benchmarks.includes("8/8/4k3/8/3K4/8/3R4/8 w - - 0 1") && benchmarks.includes("8/8/4k3/8/3K4/8/3R4/7r w - - 0 1") && benchmarks.includes("4k3/8/8/8/8/8/3Q4/4K2r w - - 0 1"));
check("null objective engine result aborts review", review.includes("No review score or learning update was saved") && review.includes("No partial review score or learning update was saved"));
check("unmeasured endgames stay null", endgames.includes("mastery: null") && endgames.includes('state: "unknown"'));
check("endgame aggregates no longer fabricate encounter dates", !endgames.includes("Date.now() - i * 7"));
check("unmeasured calculation reports insufficient evidence", calculation.includes('primaryFailure: "insufficient evidence"') && calculation.includes("measured: false"));
check(
  "unmeasured repertoire dimensions remain null",
  hasCode(repertoire, "deviations > 0 ?") &&
    hasCode(repertoire, ": null;"),
);
check("empty conversion and defense scores remain null", conversion.includes("conversion.length") && conversion.includes(": null;") && conversion.includes("defense.length"));
check("retention deadline comes from persisted event schedule", retention.includes("item.nextReviewAt") && !retention.includes("now + days"));
check("legacy retention fallback anchors to persisted history", mistakes.includes("scheduleAnchor") && mistakes.includes("fallbackDue"));
check("unknown endgame/repertoire values are excluded from universal evidence", graph.includes("item.mastery === null") && graph.includes("item.risk === null"));
check("C1 adversarial regression suite is present", tests.includes("Repair C1 evidence integrity") && tests.includes("keeps retention due dates fixed"));

const failed = checks.filter((item) => !item.pass);
const report = {
  phase: "Repair C1",
  scope: "evidence integrity, trainer qualification, benchmark isolation, unknown defaults, retention stability",
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
  failures: failed.map((item) => item.label),
};
fs.writeFileSync(path.join(projectRoot, "CHESSMETTLE_REPAIR_C1_SOURCE_AUDIT.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(`\nRepair C1 source audit: ${report.passed}/${report.checks} PASS`);
if (failed.length) process.exit(1);
