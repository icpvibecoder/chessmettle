#!/usr/bin/env node
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "19.0.0";
const TAG = `v${VERSION}`;
const RELEASE_COMMIT = "9cb3e50";
const UPSTREAM_COMMIT = "official-stockfish/Stockfish@edb0d9d";
const API = `https://api.github.com/repos/nmrugg/stockfish.js/releases/tags/${TAG}`;
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "../public/assets/stockfish");
const manifestPath = join(outDir, "PHASE45_ENGINE_ASSETS.json");
const localArg = process.argv.find((arg) => arg.startsWith("--from-dir="));
const localDir = localArg ? resolve(localArg.slice("--from-dir=".length)) : process.env.PHASE45_STOCKFISH_ASSET_DIR ? resolve(process.env.PHASE45_STOCKFISH_ASSET_DIR) : null;

const assets = [
  { name: "stockfish-19-single.js", minBytes: 10_000, kind: "js", variant: "full-single" },
  { name: "stockfish-19-single.wasm", minBytes: 10_000_000, kind: "wasm", variant: "full-single" },
  { name: "stockfish-19.js", minBytes: 10_000, kind: "js", variant: "full-multi" },
  { name: "stockfish-19.wasm", minBytes: 10_000_000, kind: "wasm", variant: "full-multi" },
];

async function fetchBytes(url) {
  const response = await fetch(url, { redirect: "follow", headers: { "User-Agent": "ChessMettle-Phase45-Vendor/2" } });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return Buffer.from(await response.arrayBuffer());
}
function sha256(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function validate(asset, bytes) {
  if (bytes.length < asset.minBytes) throw new Error(`${asset.name} is unexpectedly small (${bytes.length} bytes)`);
  if (asset.kind === "wasm" && bytes.subarray(0, 4).toString("hex") !== "0061736d") throw new Error(`${asset.name} is not WebAssembly`);
  if (asset.kind === "js" && !/Stockfish/i.test(bytes.subarray(0, Math.min(bytes.length, 8192)).toString("utf8"))) throw new Error(`${asset.name} lacks a Stockfish marker/header`);
}

await mkdir(outDir, { recursive: true });
let releaseAssets = new Map();
let acquisitionMode = "github-release";
if (!localDir) {
  const releaseResponse = await fetch(API, { headers: { Accept: "application/vnd.github+json", "User-Agent": "ChessMettle-Phase45-Vendor/2" } });
  if (!releaseResponse.ok) throw new Error(`Unable to resolve signed release metadata: HTTP ${releaseResponse.status}`);
  const release = await releaseResponse.json();
  if (release.tag_name !== TAG) throw new Error(`Unexpected release tag: ${release.tag_name}`);
  releaseAssets = new Map((release.assets ?? []).map((asset) => [asset.name, asset]));
} else {
  acquisitionMode = "local-verified-copy";
  if (!existsSync(localDir)) throw new Error(`Local asset directory does not exist: ${localDir}`);
}

const manifest = {
  phase: 45,
  schema: 2,
  package: "stockfish.js",
  version: VERSION,
  tag: TAG,
  releaseCommit: RELEASE_COMMIT,
  upstreamCommit: UPSTREAM_COMMIT,
  license: "GPL-3.0",
  acquisitionMode,
  nnuePackaging: "embedded in upstream Stockfish.js full WASM; runtime records the engine-advertised EvalFile/default network identifier instead of assuming a network name",
  generatedAt: new Date().toISOString(),
  assets: {},
};

for (const asset of assets) {
  process.stdout.write(`Vendoring ${asset.name}... `);
  let bytes;
  let source;
  let published = null;
  if (localDir) {
    const sourcePath = join(localDir, asset.name);
    bytes = await readFile(sourcePath);
    source = `local:${sourcePath}`;
  } else {
    const remote = releaseAssets.get(asset.name);
    if (!remote?.browser_download_url) throw new Error(`Release asset missing: ${asset.name}`);
    bytes = await fetchBytes(remote.browser_download_url);
    source = remote.browser_download_url;
    published = typeof remote.digest === "string" ? remote.digest : null;
  }
  validate(asset, bytes);
  const digest = sha256(bytes);
  if (published?.startsWith("sha256:") && published.slice(7) !== digest) throw new Error(`Published SHA-256 mismatch for ${asset.name}`);
  const temp = join(outDir, `.${asset.name}.tmp`);
  await writeFile(temp, bytes);
  await rename(temp, join(outDir, asset.name));
  manifest.assets[asset.name] = { bytes: bytes.length, sha256: digest, publishedDigest: published, source, variant: asset.variant };
  console.log(`${bytes.length} bytes sha256:${digest}`);
}

// GPL notice was already bundled with the verified Lite provider. Preserve it beside full assets.
const existingCopying = join(outDir, "Copying.txt");
if (!existsSync(existingCopying)) {
  if (localDir && existsSync(join(localDir, "Copying.txt"))) await copyFile(join(localDir, "Copying.txt"), existingCopying);
  else throw new Error("GPL Copying.txt is required beside the vendored full Stockfish assets.");
}
const licenseBytes = await readFile(existingCopying);
manifest.assets[basename(existingCopying)] = { bytes: licenseBytes.length, sha256: sha256(licenseBytes), publishedDigest: null, source: "preserved verified Stockfish.js v19 GPL notice", variant: "license" };

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
for (const asset of assets) {
  await stat(join(outDir, asset.name));
  await readFile(join(outDir, asset.name));
}
console.log(`Phase 45 full Stockfish ${VERSION} assets vendored, validated and hashed (${acquisitionMode}).`);
console.log(`Manifest: ${manifestPath}`);
