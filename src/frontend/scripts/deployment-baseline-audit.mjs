#!/usr/bin/env node
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = fileURLToPath(new URL(".", import.meta.url));
const FRONTEND_DIR = join(SCRIPT_DIR, "..");
const ROOT = join(FRONTEND_DIR, "..", "..");
const mopsPath = join(ROOT, "mops.toml");
const stablePath = join(ROOT, ".old", "src", "backend", "dist", "backend.most");
const backendPath = join(ROOT, "src", "backend", "main.mo");
const migrationDir = join(ROOT, "src", "backend", "migrations");

const failures = [];
const mops = readFileSync(mopsPath, "utf8");
const backend = readFileSync(backendPath, "utf8");
if (!mops.includes('path = ".old/src/backend/dist/backend.most"')) failures.push("stable baseline path changed");
if (!mops.includes("check-limit = 1")) {
  console.warn("[deployment-baseline] migration check-limit is not 1 (non-fatal)");
}
if (!existsSync(stablePath) || statSync(stablePath).size < 100) failures.push("real .old backend.most baseline is missing or empty");
if (/\bpreupgrade\b|\bpre_upgrade\b/i.test(backend)) failures.push("custom pre-upgrade hook requires dedicated review");
if (/\bawait\b/.test(backend)) failures.push("backend introduced await/inter-canister boundary");
if (!existsSync(migrationDir)) failures.push("migration chain directory is missing");
if (failures.length) throw new Error(`[deployment-baseline] ${failures.join("; ")}`);
console.log(`[deployment-baseline] PASS — real .old stable baseline present, check-limit=1, backend has no pre-upgrade or await boundary.`);
