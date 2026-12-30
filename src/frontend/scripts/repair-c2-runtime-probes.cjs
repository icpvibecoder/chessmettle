#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

const frontend = path.resolve(__dirname, "..");
let ts;
try { ts = require("typescript"); } catch {
  console.error("BLOCK: TypeScript runtime unavailable.");
  process.exit(2);
}
const cache = new Map();
function resolveLocal(fromFile, request) {
  let candidate = request.startsWith("@/") ? path.join(frontend, "src", request.slice(2)) : path.resolve(path.dirname(fromFile), request);
  if (path.extname(candidate)) return candidate;
  for (const suffix of [".ts", ".tsx", ".json", "/index.ts", "/index.tsx"]) {
    if (fs.existsSync(candidate + suffix)) return candidate + suffix;
  }
  return candidate;
}
function loadTs(file) {
  if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const localRequire = (request) => request.startsWith("@/") || request.startsWith(".")
    ? loadTs(resolveLocal(file, request))
    : createRequire(file)(request);
  new Function("exports", "require", "module", "__filename", "__dirname", output)(mod.exports, localRequire, mod, file, path.dirname(file));
  return mod.exports;
}
const source = (relative) => loadTs(path.join(frontend, "src", relative));
const fenValidation = source("lib/chess/fen-validation.ts");
const fen = source("lib/chess/fen.ts");
const gc = source("lib/chess/game-controller.ts");
const trainer = source("lib/training/trainer-integrity.ts");
const puzzles = source("data/puzzles.ts");
const endgames = source("data/endgames.ts");

const checks = [];
function check(name, pass, detail = {}) {
  checks.push({ name, pass: Boolean(pass), detail });
  if (!pass) throw new Error(`C2 probe failed: ${name} ${JSON.stringify(detail)}`);
}
function play(start, moves) {
  let state = gc.createInitialState(start);
  for (const uci of moves) {
    const move = gc.uciToMove(uci);
    if (!move) throw new Error(`Bad UCI ${uci}`);
    const next = gc.applyGameMove(state, move);
    if (next === state) throw new Error(`Illegal ${uci} from ${state.fen}`);
    state = next;
  }
  return state;
}

const invalid = {
  "missing kings": "8/8/8/8/8/8/8/8 w - - 0 1",
  "adjacent kings": "8/8/8/8/8/8/4k3/4K3 w - - 0 1",
  "nine-file rank": "9/8/8/8/8/8/4k3/4K3 w - - 0 1",
  "invalid side": "4k3/8/8/8/8/8/8/4K3 z - - 0 1",
  "phantom en-passant": "4k3/8/8/8/8/8/8/4K3 w - e6 0 1",
  "nonmoving side in check": "4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1",
  "back-rank pawn": "4k3/8/8/8/8/8/8/P3K3 w - - 0 1",
  "impossible castling": "4k3/8/8/8/8/8/8/4K3 w K - 0 1",
};
for (const [name, value] of Object.entries(invalid)) {
  const result = fenValidation.validateStrictFen(value);
  check(`strict FEN rejects ${name}`, !result.valid && result.errors.length > 0, result);
}
check("strict FEN accepts standard start", fenValidation.validateStrictFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1").valid);
check("strict FEN accepts legal en-passant state", fenValidation.validateStrictFen("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2").valid);

const poisoned = fen.parseFen("4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1");
check("king capture is never a legal generated move", !gc.legalMovesFrom(poisoned.board, "e7", "-", "-").some((m) => m.to === "e8"));

const bishops = gc.createInitialState("7k/8/8/8/8/4B3/8/2B1K3 w - - 0 1");
check("same-complex bishops owned by one side are dead position", bishops.result === "draw" && bishops.drawReason === "dead-position", bishops);

const three = play(gc.createInitialState().fen, ["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"]);
check("threefold is claimable not automatic", three.result === "ongoing" && (three.drawClaims || []).includes("threefold-repetition"), { result: three.result, claims: three.drawClaims });
const claimedThree = gc.claimDraw(three, "threefold-repetition");
check("threefold claim records typed terminal reason", claimedThree.result === "draw" && claimedThree.drawReason === "claimed-threefold", { reason: claimedThree.drawReason });

const five = play(gc.createInitialState().fen, [
  "g1f3", "g8f6", "f3g1", "f6g8",
  "g1f3", "g8f6", "f3g1", "f6g8",
  "g1f3", "g8f6", "f3g1", "f6g8",
  "g1f3", "g8f6", "f3g1", "f6g8",
]);
check("fivefold is automatic", five.result === "draw" && five.drawReason === "fivefold-repetition", { reason: five.drawReason });

const fifty = play("4k3/8/8/8/8/8/R7/4K3 w - - 99 60", ["a2a3"]);
check("fifty-move condition is claimable", fifty.result === "ongoing" && (fifty.drawClaims || []).includes("fifty-move"), { result: fifty.result, claims: fifty.drawClaims });
const seventyFive = play("4k3/8/8/8/8/8/R7/4K3 w - - 149 75", ["a2a3"]);
check("seventy-five-move condition is automatic", seventyFive.result === "draw" && seventyFive.drawReason === "seventy-five-move", { reason: seventyFive.drawReason });

const equivalentLines = [["e2e4"], ["d2d4"]];
const equivalentValidation = trainer.validateTrainingLines("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", equivalentLines);
check("verified equivalent solution lines validate together", equivalentValidation.valid && trainer.matchTrainingLineAtStep(equivalentLines, 0, "e2e4") === 0 && trainer.matchTrainingLineAtStep(equivalentLines, 0, "d2d4") === 1 && trainer.matchTrainingLineAtStep(equivalentLines, 0, "e2e5") === -1, equivalentValidation);

const firstPuzzle = puzzles.PUZZLES.find((item) => item.id === "loose-center-01");
check("first audited puzzle now rewards Nxe5", firstPuzzle?.solution?.[0] === "f3e5" && /Nxe5/.test(firstPuzzle.lesson), firstPuzzle || {});

const curriculum = [...puzzles.PUZZLES.map((x) => ({ kind: "puzzle", id: x.id, ...x })), ...endgames.ENDGAMES.map((x) => ({ kind: "endgame", id: x.slug, ...x }))];
const invalidCurriculum = [];
for (const item of curriculum) {
  const strict = fenValidation.validateStrictFen(item.fen);
  const line = trainer.validateTrainingLines(item.fen, [item.solution, ...(item.alternativeSolutions || [])]);
  if (!strict.valid || !line.valid) invalidCurriculum.push({ id: item.id, strict, line });
}
check("all active puzzle/endgame positions are strict-valid and solution-complete", invalidCurriculum.length === 0, { invalidCurriculum });
const lucena = endgames.ENDGAMES.find((x) => x.slug === "lucena-position");
check("Lucena uses bridge-building structure instead of immediate promotion", lucena?.fen === "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1" && lucena.solution.join(" ") === "c1c8 d8e7 c8c4", lucena || {});
const philidor = endgames.ENDGAMES.find((x) => x.slug === "philidor-position");
check("Philidor uses third-rank defensive structure", philidor?.fen === "8/4k3/r7/4PK2/8/8/8/4R3 b - - 0 1" && philidor.solution[0] === "a6c6", philidor || {});

const report = {
  schema: "chessmettle.repair-c2.runtime-probes.v1",
  generatedAt: new Date().toISOString(),
  methodology: "Pure-source TypeScript execution against the C2 chess controller, strict FEN validator, trainer validator, and active curriculum. No browser or network required.",
  checks,
  passed: checks.filter((x) => x.pass).length,
  total: checks.length,
  pass: checks.every((x) => x.pass),
};
const output = path.resolve(frontend, "..", "..", "CHESSMETTLE_REPAIR_C2_RUNTIME_PROBES.json");
fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
