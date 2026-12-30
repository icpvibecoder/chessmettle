#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

const frontend = path.resolve(__dirname, "..");
let ts;
try {
  ts = require("typescript");
} catch (error) {
  console.error("BLOCK: TypeScript runtime is unavailable. Install the locked frontend dependencies before running this behavioral smoke test.");
  process.exit(2);
}

const cache = new Map();
function resolveLocal(fromFile, request) {
  let candidate = request.startsWith("@/")
    ? path.join(frontend, "src", request.slice(2))
    : path.resolve(path.dirname(fromFile), request);
  if (path.extname(candidate)) return candidate;
  for (const suffix of [".ts", ".tsx", ".json", "/index.ts", "/index.tsx"]) {
    const resolved = candidate + suffix;
    if (fs.existsSync(resolved)) return resolved;
  }
  return candidate;
}
function loadTs(file) {
  if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const localRequire = (request) => {
    if (request.startsWith("@/") || request.startsWith(".")) {
      return loadTs(resolveLocal(file, request));
    }
    return createRequire(file)(request);
  };
  new Function("exports", "require", "module", "__filename", "__dirname", output)(
    mod.exports,
    localRequire,
    mod,
    file,
    path.dirname(file),
  );
  return mod.exports;
}
function source(relative) {
  return loadTs(path.join(frontend, "src", relative));
}

const gc = source("lib/chess/game-controller.ts");
const analysisLib = source("lib/chess/analysis.ts");
const stockfish = source("lib/chess/stockfish-adapter.ts");
const levels = source("lib/chess/engine-levels.ts");
const reviewLib = source("lib/chess/game-review.ts");
const openings = source("lib/chess/opening-recognition.ts");
const ledger = source("lib/player/review-ledger.ts");
const mistakes = source("lib/training/mistake-library.ts");
const playerIntel = source("lib/player/player-intelligence.ts");
const progress = source("lib/training/progress.ts");
const fenLib = source("lib/chess/fen.ts");
const puzzleData = source("data/puzzles.ts");
const endgameData = source("data/endgames.ts");
const tacticData = source("data/tactics.ts");

const checks = [];
function check(name, pass, detail = {}) {
  checks.push({ name, pass: Boolean(pass), detail });
  if (!pass) throw new Error(`Behavioral check failed: ${name} ${JSON.stringify(detail)}`);
}
function engineEvaluation(scoreCp, mateIn = null, bestMove = null) {
  return { scoreCp, mateIn, depth: 12, bestMove, pv: bestMove ? [bestMove] : [] };
}
function play(fen, moves) {
  let state = gc.createInitialState(fen);
  for (const uci of moves) {
    const move = gc.uciToMove(uci);
    if (!move) throw new Error(`Invalid UCI ${uci}`);
    const next = gc.applyGameMove(state, move);
    if (next === state) throw new Error(`Illegal move ${uci}`);
    state = next;
  }
  return state;
}
function unavailableAdapter() {
  return new stockfish.StockfishAdapter(stockfish.STOCKFISH_WORKER_URL, () => {
    throw new Error("worker unavailable for deterministic smoke test");
  });
}

(async () => {
  // Terminal truth and the exact Fool's Mate failure mode from the independent audit.
  const mateFen = "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1";
  const mateResult = await unavailableAdapter().findBestMove({
    fen: mateFen,
    level: levels.getEngineLevel("apprentice"),
  });
  check(
    "terminal checkmate keeps decisive utility",
    mateResult.bestMove === null && mateResult.evaluation.scoreCp < -90000 && mateResult.evaluation.mateIn < 0,
    mateResult.evaluation,
  );

  const stalemateFen = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
  const staleResult = await unavailableAdapter().findBestMove({
    fen: stalemateFen,
    level: levels.getEngineLevel("apprentice"),
  });
  check(
    "terminal stalemate remains neutral",
    staleResult.bestMove === null && staleResult.evaluation.scoreCp === 0 && staleResult.evaluation.mateIn === null,
    staleResult.evaluation,
  );

  const fools = analysisLib.replayPgn("1. f3 e5 2. g4 Qh4# 0-1");
  if (fools.error) throw new Error(fools.error);
  const final = fools.moves.at(-1);
  if (!final) throw new Error("Fool's Mate replay did not produce a final move");
  const afterMate = await unavailableAdapter().evaluate(
    final.afterFen,
    levels.getEngineLevel("apprentice"),
  );
  const beforeMate = engineEvaluation(100000, 1, final.uci);
  const beforeWhite = analysisLib.whitePerspective(final.beforeFen, beforeMate);
  const afterWhite = analysisLib.whitePerspective(final.afterFen, afterMate);
  const mateLoss = analysisLib.centipawnLoss(final.mover, beforeWhite, afterWhite);
  const mateQuality = analysisLib.classifyLoss(mateLoss);
  const mateInsight = reviewLib.insightForMove({
    ...final,
    beforeEvaluation: beforeMate,
    afterEvaluation: afterMate,
    lossCp: mateLoss,
    quality: mateQuality,
  });
  check(
    "Fool's Mate Qh4# is not a blunder or missed mate",
    final.san === "Qh4#" && mateLoss === 0 && mateQuality === "best" && mateInsight.pattern !== "missed-mate",
    { san: final.san, mateLoss, mateQuality, pattern: mateInsight.pattern, afterMate },
  );

  // Exact rules reproductions from the audit.
  const threefold = play(gc.createInitialState().fen, [
    "e2e4", "g8f6", "g1f3", "f6g8", "f3g1", "g8f6", "g1f3", "f6g8", "f3g1",
  ]);
  check("uncapturable en-passant no longer blocks threefold claim", threefold.result === "ongoing" && (threefold.drawClaims || []).includes("threefold-repetition"), {
    status: threefold.status,
    result: threefold.result,
    drawClaims: threefold.drawClaims,
  });
  const pinned = "4r1k1/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
  const pinnedNoEp = "4r1k1/8/8/3pP3/8/8/8/4K3 w - - 0 1";
  const capturable = "6k1/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
  const capturableNoEp = "6k1/8/8/3pP3/8/8/8/4K3 w - - 0 1";
  check("pinned en-passant target is excluded from repetition identity", gc.repetitionKey(pinned) === gc.repetitionKey(pinnedNoEp));
  check("legally capturable en-passant target remains in repetition identity", gc.repetitionKey(capturable) !== gc.repetitionKey(capturableNoEp));

  const fifty = play("7k/8/8/8/8/8/8/K6R w - - 99 1", ["h1h7"]);
  check("50-move threshold becomes claimable even when the threshold move gives check", fifty.result === "ongoing" && (fifty.drawClaims || []).includes("fifty-move"), {
    status: fifty.status,
    result: fifty.result,
    drawClaims: fifty.drawClaims,
  });
  const dead = gc.createInitialState("8/8/8/8/8/8/4K3/7k w - - 0 1");
  check("loaded insufficient-material position is immediately drawn", dead.status === "draw" && dead.result === "draw", {
    status: dead.status,
    result: dead.result,
  });

  // Opening ambiguity.
  check("1.e4 remains ambiguous", openings.recognizeOpening([{ from: "e2", to: "e4" }]) === null);
  check("1.e4 e5 remains ambiguous", openings.recognizeOpening([{ from: "e2", to: "e4" }, { from: "e7", to: "e5" }]) === null);
  const ruy = openings.recognizeOpening([
    { from: "e2", to: "e4" }, { from: "e7", to: "e5" }, { from: "g1", to: "f3" },
    { from: "b8", to: "c6" }, { from: "f1", to: "b5" },
  ]);
  check("Ruy Lopez is identified once distinguishable", ruy?.slug === "ruy-lopez", { observed: ruy?.slug ?? null });

  // Personal evidence must ignore the opponent's error.
  const twoPly = analysisLib.replayPgn("1. e4 e5 *");
  if (twoPly.error) throw new Error(twoPly.error);
  const analyzed = twoPly.moves.map((move, index) => ({
    ...move,
    beforeEvaluation: engineEvaluation(0),
    afterEvaluation: engineEvaluation(0),
    lossCp: index === 0 ? 10 : 500,
    quality: index === 0 ? "best" : "blunder",
  }));
  const whole = reviewLib.buildGameReview(analyzed);
  const whiteOnly = reviewLib.buildGameReview(analyzed, "white");
  const personalRecord = ledger.buildReviewLedgerRecord({
    analysis: analyzed,
    summary: whole,
    pgn: "1. e4 e5 *",
    playerColor: "white",
  });
  check(
    "selected-player review excludes opponent blunder",
    whole.qualityCounts.blunder === 1 && whiteOnly.qualityCounts.blunder === 0 && personalRecord.qualityCounts.blunder === 0 && personalRecord.criticalMoments.length === 0,
    {
      wholeBlunders: whole.qualityCounts.blunder,
      whiteBlunders: whiteOnly.qualityCounts.blunder,
      ledgerBlunders: personalRecord.qualityCounts.blunder,
      critical: personalRecord.criticalMoments.length,
    },
  );

  // Contaminated v1 coaching stores are no longer active.
  check("mistake library active key is v2", mistakes.MISTAKE_LIBRARY_KEY === "chessanvil.mistakes.v2", { key: mistakes.MISTAKE_LIBRARY_KEY });
  check("review ledger active key is v2", ledger.REVIEW_LEDGER_KEY === "chessanvil.review-ledger.v2", { key: ledger.REVIEW_LEDGER_KEY });

  // Empty profiles must not look measured.
  const emptyModel = playerIntel.buildPlayerIntelligence({
    records: [],
    mistakes: [],
    progress: progress.EMPTY_TRAINING_PROGRESS,
    history: [],
    now: "2026-10-05T00:00:00.000Z",
  });
  check(
    "empty profile has no measured mastery or skill scores",
    emptyModel.mastery === null && emptyModel.skills.every((skill) => skill.score === null) && emptyModel.priorities.length === 0,
    { mastery: emptyModel.mastery, scores: emptyModel.skills.map((skill) => skill.score), priorities: emptyModel.priorities.length },
  );

  // Audited instruction defects are removed or corrected.
  const ids = new Set(puzzleData.PUZZLES.map((item) => item.id));
  const quarantined = ["center-fork-01", "pin-the-knight-01", "rook-file-01"];
  check("audited unsound seed exercises are out of rotation", quarantined.every((id) => !ids.has(id)), {
    activePuzzleIds: [...ids],
  });
  const queen = endgameData.ENDGAMES.find((item) => item.slug === "queen-vs-king");
  const forks = tacticData.TACTICS.find((item) => item.slug === "forks");
  for (const [label, fen] of [["queen-vs-king", queen?.fen], ["forks", forks?.exampleFen]]) {
    if (!fen) throw new Error(`Missing corrected ${label} FEN`);
    const parsed = fenLib.parseFen(fen);
    const other = parsed.turn === "white" ? "black" : "white";
    check(`${label} diagram does not start with side-not-to-move in check`, !gc.inCheck(parsed.board, other), { fen });
  }

  const datasetPositionChecks = [];
  for (const [label, entries, fenKey] of [
    ["puzzles", puzzleData.PUZZLES, "fen"],
    ["endgames", endgameData.ENDGAMES, "fen"],
    ["tactics", tacticData.TACTICS, "exampleFen"],
  ]) {
    for (const item of entries) {
      const fen = item[fenKey];
      if (!fen) continue;
      const parsed = fenLib.parseFen(fen);
      const other = parsed.turn === "white" ? "black" : "white";
      const sideNotToMoveInCheck = gc.inCheck(parsed.board, other);
      let state = gc.createInitialState(fen);
      let solutionLegal = true;
      for (const uci of item.solution ?? []) {
        const move = gc.uciToMove(uci);
        if (!move) { solutionLegal = false; break; }
        const next = gc.applyGameMove(state, move);
        if (next === state) { solutionLegal = false; break; }
        state = next;
      }
      datasetPositionChecks.push({ label, id: item.id ?? item.slug, sideNotToMoveInCheck, solutionLegal });
    }
  }
  check(
    "active teaching datasets have legal starts and solution moves",
    datasetPositionChecks.every((item) => !item.sideNotToMoveInCheck && item.solutionLegal),
    { invalid: datasetPositionChecks.filter((item) => item.sideNotToMoveInCheck || !item.solutionLegal) },
  );

  const result = {
    schema: "chessanvil.repair-r1.behavioral-validation.v1",
    generatedAt: new Date().toISOString(),
    methodology: "Pure-source runtime smoke using the available TypeScript compiler; no browser or external engine download required. Official locked dependency gates remain separate.",
    checks,
    passed: checks.filter((item) => item.pass).length,
    total: checks.length,
    pass: checks.every((item) => item.pass),
  };
  const output = process.argv[2];
  if (output) fs.writeFileSync(path.resolve(output), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
  if (!result.pass) process.exit(1);
})().catch((error) => {
  console.error(error?.stack || String(error));
  process.exit(1);
});
