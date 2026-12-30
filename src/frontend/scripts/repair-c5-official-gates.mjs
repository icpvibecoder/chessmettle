#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(frontend, "../..");
const pnpm = process.env.PNPM_BIN || "pnpm";
const commands = [
  ["typecheck", ["typecheck"]],
  ["test", ["test"]],
  ["check", ["check"]],
  ["build", ["build"]],
];
const results = [];
for (const [name, args] of commands) {
  const run = spawnSync(pnpm, args, { cwd: root, encoding: "utf8", env: process.env });
  const output = `${run.stdout ?? ""}${run.stderr ?? ""}`;
  fs.writeFileSync(path.join(root, `CHESSMETTLE_REPAIR_C5_OFFICIAL_${name.toUpperCase()}.log`), output);
  const pass = run.status === 0;
  results.push({ name, pass, exitCode: run.status ?? -1, command: `${pnpm} ${args.join(" ")}` });
  console.log(`${pass ? "PASS" : "FAIL"} official ${name}`);
}
const pass = results.every((item) => item.pass);
const report = {
  schema: "chessmettle.repair-c5-official-gates.v2",
  generatedAt: new Date().toISOString(),
  sourceIdentity: process.env.CHESSMETTLE_SOURCE_IDENTITY ?? null,
  node: process.version,
  pnpm: process.env.npm_config_user_agent ?? null,
  pass,
  results,
};
fs.writeFileSync(path.join(root, "CHESSMETTLE_REPAIR_C5_OFFICIAL_GATES.json"), `${JSON.stringify(report, null, 2)}\n`);
if (!pass) process.exit(1);
