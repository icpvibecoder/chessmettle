import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(frontend, "public");
const dist = path.join(frontend, "dist");
if (!existsSync(dist)) throw new Error("[repair-r4] dist/ missing; run after vite build");

mkdirSync(path.join(dist, ".well-known"), { recursive: true });
copyFileSync(path.join(publicDir, ".well-known", "ii-app-metadata"), path.join(dist, ".well-known", "ii-app-metadata"));
copyFileSync(path.join(publicDir, ".ic-assets.json5"), path.join(dist, ".ic-assets.json5"));
copyFileSync(path.join(frontend, "env.json"), path.join(dist, "env.json"));
console.log("[repair-r4] deployment metadata and env contract copied into dist");
