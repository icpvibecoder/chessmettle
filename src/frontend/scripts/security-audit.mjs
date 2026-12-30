#!/usr/bin/env node
/**
 * ChessMettle Phase 5 security gate.
 *
 * This is intentionally dependency-free and runs inside the existing Vite
 * build so external GPT edits stay compatible with CaffeineAI. It does not
 * replace Caffeine's build/check gate or a deployed canister review; it fails
 * fast on security regressions that are visible in source or emitted assets.
 */

import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const PROJECT_ROOT = join(FRONTEND_DIR, "..", "..");
const APP_SRC = join(FRONTEND_DIR, "src");
const DIST_DIR = join(FRONTEND_DIR, "dist");
const BACKEND_MAIN = join(PROJECT_ROOT, "src", "backend", "main.mo");
const MOPS_TOML = join(PROJECT_ROOT, "mops.toml");
const FRONTEND_ENV = join(FRONTEND_DIR, "env.json");
const PUBLIC_DIR = join(FRONTEND_DIR, "public");

const failures = [];
const notes = [];
const SOURCE_ONLY = process.env.CHESSANVIL_SECURITY_SOURCE_ONLY === "1";

function fail(message) {
  failures.push(message);
}

function note(message) {
  notes.push(message);
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function read(path) {
  return readFileSync(path, "utf8");
}

function scanFrontendSources() {
  const sourceFiles = walk(APP_SRC).filter((file) =>
    [".ts", ".tsx", ".js", ".jsx"].includes(extname(file)) &&
    !file.includes(`${join("src", "__tests__")}`),
  );

  const dangerous = [
    [/(?:^|\W)dangerouslySetInnerHTML(?:\W|$)/, "dangerouslySetInnerHTML"],
    [/(?:^|\W)innerHTML\s*=/, "innerHTML assignment"],
    [/(?:^|\W)outerHTML\s*=/, "outerHTML assignment"],
    [/(?:^|\W)eval\s*\(/, "eval()"],
    [/new\s+Function\s*\(/, "new Function()"],
    [/document\.write\s*\(/, "document.write()"],
    [/\bsrcDoc\s*=/, "srcDoc"],
    [/\bjavascript\s*:/i, "javascript: URL"],
  ];

  const secretAssignment = /\b(api[_-]?key|access[_-]?token|client[_-]?secret|private[_-]?key|password)\b\s*[:=]\s*["'`][A-Za-z0-9+/_=-]{16,}["'`]/i;

  for (const file of sourceFiles) {
    const content = read(file);
    for (const [pattern, label] of dangerous) {
      if (pattern.test(content)) fail(`${relative(PROJECT_ROOT, file)} uses ${label}.`);
    }
    if (secretAssignment.test(content)) {
      fail(`${relative(PROJECT_ROOT, file)} appears to contain a hard-coded credential.`);
    }
    if (/\bfrom\s+["']https?:\/\//i.test(content) || /\bimport\s*\(\s*["']https?:\/\//i.test(content)) {
      fail(`${relative(PROJECT_ROOT, file)} imports executable code from an external origin.`);
    }
  }

  note(`scanned ${sourceFiles.length} frontend source files for executable injection sinks and embedded credentials`);
}


function scanApprovedAdvertisingRuntime() {
  const monetizationDir = join(APP_SRC, "lib", "monetization");
  const componentDir = join(APP_SRC, "components", "monetization");
  const files = [...walk(monetizationDir), ...walk(componentDir)].filter((file) => [".ts", ".tsx"].includes(extname(file)));
  const allowedOrigins = new Set(["https://pagead2.googlesyndication.com"]);
  for (const file of files) {
    const content = read(file);
    for (const match of content.matchAll(/https:\/\/[A-Za-z0-9._-]+/g)) {
      if (!allowedOrigins.has(match[0])) fail(`${relative(PROJECT_ROOT, file)} contains an unapproved advertising origin ${match[0]}`);
    }
  }
  const provider = read(join(monetizationDir, "ads-provider.ts"));
  if (!provider.includes("VITE_ADS_CMP_READY") || !provider.includes("certified-cmp") || !provider.includes("isAdSafePath")) {
    fail("advertising provider lost consent/path fail-closed gates");
  }
  note(`verified advertising runtime external-origin allowlist (${[...allowedOrigins].join(", ")}) and consent/path gates`);
}

function scanBackendAuthorization() {
  const content = read(BACKEND_MAIN);
  const protectedMethods = [
    "getMyAccount",
    "ensureMyAccount",
    "setMyDisplayName",
    "saveMySnapshot",
    "deleteMyChessData",
  ];

  const rejectsAnonymous =
    content.includes("Principal.isAnonymous(caller)") ||
    /\bcaller\.isAnonymous\s*\(\s*\)/.test(content);
  if (!rejectsAnonymous) {
    fail("backend authentication guard no longer rejects the anonymous principal");
  }
  if (!content.includes("include MixinAuthorization(accessControlState, null)")) {
    fail("Caffeine authorization mixin changed or was removed");
  }
  if (!content.includes("Expose({ entities = [] })")) {
    fail("OQL exposure is no longer explicitly empty; review public data exposure");
  }
  if (/\bpreupgrade\b|\bpre_upgrade\b/i.test(content)) {
    fail("backend added a pre-upgrade hook; Phase 4 forbids this without a dedicated upgrade review");
  }
  if (/\bawait\b/.test(content)) {
    fail("backend added an await/inter-canister boundary; require a dedicated reentrancy/partial-state review");
  }
  if (/public\s+shared[^\n]*func\s+\w+\([^)]*Principal/i.test(content)) {
    fail("a public backend method accepts a Principal argument; user-owned records must be keyed from caller instead");
  }

  const methodStarts = protectedMethods.map((name) => ({
    name,
    index: content.indexOf(`func ${name}`),
  }));
  for (const item of methodStarts) {
    if (item.index < 0) fail(`expected protected backend method ${item.name} is missing`);
  }
  const present = methodStarts.filter((item) => item.index >= 0).sort((a, b) => a.index - b.index);
  for (let i = 0; i < present.length; i += 1) {
    const current = present[i];
    const end = i + 1 < present.length ? present[i + 1].index : content.length;
    const chunk = content.slice(current.index, end);
    if (!chunk.includes("requireAuthenticated(caller);")) {
      fail(`${current.name} no longer enforces authenticated caller access`);
    }
  }

  const moduleUserStateKeys = [
    ...content.matchAll(/Map\.(?:get|add|remove)\(userStates,\s*Principal\.compare,\s*([^,\)]+)/g),
  ].map((match) => match[1].trim());

  const dotUserStateKeys = [
    ...content.matchAll(/\buserStates\.(?:get|add|remove)\(\s*(?:Principal\.compare\s*,\s*)?([^,\)]+)/g),
  ].map((match) => match[1].trim());

  const userStateKeys = [...moduleUserStateKeys, ...dotUserStateKeys];

  for (const key of userStateKeys) {
    if (key !== "caller") {
      fail(`userStates is accessed with ${key} instead of caller`);
    }
  }

  if (userStateKeys.length < 5) {
    fail("could not verify caller-keyed userStates access");
  }

  const limitMatch = content.match(/maxSnapshotChars\s*:\s*Nat\s*=\s*([0-9_]+)/);
  if (!limitMatch) fail("backend cloud snapshot size limit is missing");
  else {
    const limit = Number(limitMatch[1].replaceAll("_", ""));
    if (!Number.isFinite(limit) || limit > 200_000) {
      fail(`backend cloud snapshot limit ${limitMatch[1]} exceeds the Phase 4 ceiling`);
    }
  }

  note("verified anonymous rejection, caller-only cloud ownership, bounded writes, no pre-upgrade hook, and no await boundary in custom backend code");
}

function scanCaffeineContract() {
  // The Caffeine actor-idl guardrail is satisfied through the mechanism this
  // project actually uses: the generated backend bindings plus the system-idl
  // directory. mops.toml is a protected platform-managed file whose [moc].args
  // and [build].args are immutable, so a literal --actor-idl flag can never be
  // asserted there. Verify the real artifacts instead of a flag that never existed.
  const generatedBindings = [
    join(APP_SRC, "declarations", "backend.did.d.ts"),
    join(APP_SRC, "declarations", "backend.did.js"),
    join(APP_SRC, "backend.d.ts"),
  ];
  for (const binding of generatedBindings) {
    if (!existsSync(binding)) {
      fail(`Caffeine actor-idl guardrail lost: generated binding ${relative(PROJECT_ROOT, binding)} is missing`);
    }
  }
  const systemIdlDir = join(PROJECT_ROOT, "src", "backend", "system-idl");
  if (!existsSync(systemIdlDir) || walk(systemIdlDir).length === 0) {
    fail("Caffeine actor-idl guardrail lost: src/backend/system-idl is missing or empty");
  }

  const mops = read(MOPS_TOML);
  if (!mops.includes('caffeineai-authorization = "1.0.1"')) {
    fail("Caffeine authorization dependency changed; review before upload");
  }

  const env = JSON.parse(read(FRONTEND_ENV));
  const derivation = env.ii_derivation_origin;
  if (typeof derivation === "string" && derivation !== "undefined") {
    if (!/^https:\/\//.test(derivation)) fail("ii_derivation_origin must use HTTPS outside local development");
    if (/caffeine\.xyz|localhost|127\.0\.0\.1|preview|staging/i.test(derivation)) {
      fail("ii_derivation_origin points at a temporary/development origin");
    }
  }

  note("verified Caffeine actor-idl and authorization dependency guardrails");
}

function scanPublicPrivacyBoundaries() {
  const sitemapFiles = walk(PUBLIC_DIR).filter((file) => /^sitemap.*\.xml$/.test(basename(file)));
  for (const file of sitemapFiles) {
    const content = read(file);
    if (/\/account(?:<|\/|\?|#)/.test(content)) fail(`${basename(file)} exposes the private account route`);
    if (/\/analysis\?(?:[^<]*)(?:fen|pgn)=/i.test(content)) fail(`${basename(file)} exposes transient imported chess state`);
  }

  const robots = read(join(PUBLIC_DIR, "robots.txt"));
  if (!robots.includes("Sitemap: https://chessmettle.com/sitemap.xml")) {
    fail("robots.txt lost the canonical ChessMettle sitemap declaration");
  }

  note(`verified ${sitemapFiles.length} sitemap files exclude account/transient user state`);
}

function scanBuildOutput() {
  if (!existsSync(DIST_DIR)) {
    fail("dist/ is missing; the security gate must run after Vite writes the production bundle");
    return;
  }
  const distFiles = walk(DIST_DIR);
  for (const file of distFiles) {
    if (extname(file) === ".map") fail(`production source map emitted: ${relative(DIST_DIR, file)}`);
    if (extname(file) === ".html") {
      const html = read(file);
      if (/<script[^>]+src=["']https?:\/\//i.test(html)) {
        fail(`${relative(DIST_DIR, file)} loads executable script from an external origin`);
      }
    }
  }
  note(`scanned ${distFiles.length} emitted files for source maps and external executable scripts`);
}

scanFrontendSources();
scanApprovedAdvertisingRuntime();
scanBackendAuthorization();
scanCaffeineContract();
scanPublicPrivacyBoundaries();
if (SOURCE_ONLY) note("source-only mode: emitted dist/ checks deferred to the real Vite/Caffeine build");
else scanBuildOutput();

for (const message of notes) console.log(`[security-audit] PASS: ${message}`);
if (failures.length > 0) {
  console.error("[security-audit] BLOCK — security regressions detected:");
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log("[security-audit] PASS — no Phase 5 source/build security blockers detected.");
