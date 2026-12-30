#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const DIST_DIR = join(FRONTEND_DIR, "dist");
if (!existsSync(DIST_DIR)) throw new Error("[performance] dist/ is missing");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else {
      const bytes = stat.size;
      const ext = extname(full);
      const compressible = [".js", ".css", ".html", ".json", ".svg", ".xml"].includes(ext);
      const gzipBytes = compressible ? gzipSync(readFileSync(full)).byteLength : null;
      out.push({ file: relative(DIST_DIR, full).replaceAll("\\", "/"), bytes, gzipBytes });
    }
  }
  return out;
}

const files = walk(DIST_DIR);
const js = files.filter((entry) => extname(entry.file) === ".js");
const css = files.filter((entry) => extname(entry.file) === ".css");
const maps = files.filter((entry) => entry.file.endsWith(".map"));
const appJs = js.filter((entry) => !entry.file.startsWith("assets/stockfish/"));
const sum = (items, key = "bytes") => items.reduce((total, entry) => total + (entry[key] ?? 0), 0);
const largest = (items, key = "bytes") => [...items].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0))[0] ?? { file: "", bytes: 0, gzipBytes: 0 };
const sourceIdentity = createHash("sha256")
  .update(JSON.stringify(files.map(({ file, bytes }) => [file, bytes]).sort((a, b) => a[0].localeCompare(b[0]))))
  .digest("hex");

const report = {
  schema: "chessmettle.bundle-performance.v2",
  generatedAt: new Date().toISOString(),
  sourceIdentity,
  appJavaScriptBytes: sum(appJs),
  appJavaScriptGzipBytes: sum(appJs, "gzipBytes"),
  largestJavaScript: largest(appJs),
  cssBytes: sum(css),
  cssGzipBytes: sum(css, "gzipBytes"),
  sourceMapCount: maps.length,
  thresholds: {
    appJavaScriptBytes: 3_500_000,
    largestJavaScriptBytes: 1_250_000,
    largestJavaScriptGzipBytes: 400_000,
    cssBytes: 500_000,
  },
  deviceEvidenceRequiredForLaunch: true,
  note: "Bundle budgets are build hygiene, not Core Web Vitals certification. R5 launch qualification separately requires real-device LCP, INP, CLS, first useful task and engine-start evidence.",
};

const failures = [];
if (report.appJavaScriptBytes > report.thresholds.appJavaScriptBytes) {
  failures.push(`app JavaScript ${report.appJavaScriptBytes} > ${report.thresholds.appJavaScriptBytes}`);
}
if (report.largestJavaScript.bytes > report.thresholds.largestJavaScriptBytes) {
  failures.push(`largest JS ${report.largestJavaScript.file} is ${report.largestJavaScript.bytes} bytes`);
}
if ((report.largestJavaScript.gzipBytes ?? 0) > report.thresholds.largestJavaScriptGzipBytes) {
  failures.push(`largest JS gzip ${report.largestJavaScript.file} is ${report.largestJavaScript.gzipBytes} bytes`);
}
if (report.cssBytes > report.thresholds.cssBytes) failures.push(`CSS ${report.cssBytes} > ${report.thresholds.cssBytes}`);
if (maps.length > 0) failures.push(`${maps.length} source map(s) emitted`);

writeFileSync(join(DIST_DIR, "chessmettle-performance-report.json"), JSON.stringify(report, null, 2));
// Preserve the historical filename for operator tooling that still reads it.
writeFileSync(join(DIST_DIR, "phase6d-performance-report.json"), JSON.stringify(report, null, 2));
if (failures.length) throw new Error(`[performance] budget failed: ${failures.join("; ")}`);
console.log(`[performance] PASS — app JS ${report.appJavaScriptBytes} bytes (${report.appJavaScriptGzipBytes} gzip), largest ${report.largestJavaScript.bytes} bytes / ${report.largestJavaScript.gzipBytes ?? 0} gzip, CSS ${report.cssBytes}, no source maps.`);
