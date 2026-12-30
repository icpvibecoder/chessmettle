#!/usr/bin/env node
const origin = process.env.PHASE45_ORIGIN;
const mode = process.env.PHASE45_BROWSER_MODE ?? "single";
if (!origin) {
  console.error("REVIEW: set PHASE45_ORIGIN to a running/deployed ChessMettle origin before browser worker smoke.");
  process.exit(2);
}
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("REVIEW: playwright is not installed; target-browser worker smoke not run.");
  process.exit(2);
}
const workerPath = mode === "multi" ? "/assets/stockfish/stockfish-19.js" : "/assets/stockfish/stockfish-19-single.js";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const report = await page.goto(origin, { waitUntil: "domcontentloaded" }).then(async () => page.evaluate(async ({ workerPath, mode }) => {
  const isolation = { crossOriginIsolated: globalThis.crossOriginIsolated === true, sharedArrayBuffer: typeof SharedArrayBuffer !== "undefined" };
  if (mode === "multi" && (!isolation.crossOriginIsolated || !isolation.sharedArrayBuffer)) {
    return { status: "review", mode, isolation, reason: "full multithread requires deployed isolation + SharedArrayBuffer" };
  }
  const lines = [];
  let worker;
  try { worker = new Worker(workerPath); } catch (error) { return { status: "block", mode, isolation, reason: String(error) }; }
  const waitFor = (predicate, timeoutMs = 15000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
    const handler = (event) => {
      const line = String(event.data ?? ""); lines.push(line);
      if (predicate(line)) { clearTimeout(timer); worker.removeEventListener("message", handler); resolve(line); }
    };
    worker.addEventListener("message", handler);
  });
  try {
    worker.postMessage("uci"); await waitFor((line) => line === "uciok");
    worker.postMessage("isready"); await waitFor((line) => line === "readyok");
    worker.postMessage("position startpos"); worker.postMessage("go movetime 200");
    const best = await waitFor((line) => line.startsWith("bestmove "));
    worker.postMessage("quit"); worker.terminate();
    return { status: "pass", mode, isolation, bestmove: best, lines: lines.slice(-80) };
  } catch (error) {
    try { worker.terminate(); } catch {}
    return { status: "block", mode, isolation, reason: String(error), lines: lines.slice(-80) };
  }
}, { workerPath, mode }));
await browser.close();
console.log(JSON.stringify(report, null, 2));
process.exit(report.status === "pass" ? 0 : report.status === "review" ? 2 : 1);
