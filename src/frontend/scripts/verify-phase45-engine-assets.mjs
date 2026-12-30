#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "../public/assets/stockfish");
const path = join(dir, "PHASE45_ENGINE_ASSETS.json");
if (!existsSync(path)) {
  console.log("[phase45-engine-assets] REVIEW — full Stockfish assets have not been vendored. Quick remains available; Deep/Maximum must report unavailable or explicit full-single fallback only after that full asset exists.");
  process.exit(2);
}
const manifest = JSON.parse(await readFile(path, "utf8"));
if (manifest.version !== "19.0.0" || manifest.license !== "GPL-3.0") throw new Error("Unexpected full Stockfish manifest version/license.");
if (manifest.releaseCommit !== "9cb3e50" || manifest.upstreamCommit !== "official-stockfish/Stockfish@edb0d9d") throw new Error("Unexpected Stockfish.js v19 release/upstream commit.");
for (const [name, expected] of Object.entries(manifest.assets ?? {})) {
  const bytes = await readFile(join(dir, name));
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== expected.sha256 || bytes.length !== expected.bytes) throw new Error(`Integrity mismatch: ${name}`);
  if (name.endsWith(".wasm") && bytes.subarray(0, 4).toString("hex") !== "0061736d") throw new Error(`Invalid WASM: ${name}`);
}
for (const required of ["stockfish-19-single.js", "stockfish-19-single.wasm", "stockfish-19.js", "stockfish-19.wasm", "Copying.txt"]) {
  if (!manifest.assets?.[required]) throw new Error(`Missing required Phase 45 full engine asset/notice: ${required}`);
}
console.log("[phase45-engine-assets] PASS — full single/multithread Stockfish v19 assets and GPL notice verified against local SHA-256 manifest.");
console.log("[phase45-engine-assets] REVIEW — deployed cross-origin isolation and live UCI output must still be smoke-tested; static asset integrity is not runtime certification.");
