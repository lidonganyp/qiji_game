import { existsSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const distDir = "dist/server";
const deployDir = "deploy/cloudfunctions";
const manifestPath = join(distDir, "cloudfunctions.json");

if (!existsSync(distDir)) {
  console.error("[deploy] dist/server not found. Run build:server first.");
  process.exit(1);
}

if (!existsSync(manifestPath)) {
  console.error("[deploy] dist/server/cloudfunctions.json not found. Run build:server first.");
  process.exit(1);
}

if (!existsSync(deployDir)) {
  mkdirSync(deployDir, { recursive: true });
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
const functions = Array.isArray(manifest.functions) ? manifest.functions : [];

if (functions.length === 0) {
  console.error("[deploy] no cloud functions listed in build manifest.");
  process.exit(1);
}

for (const entry of readdirSync(deployDir, { withFileTypes: true })) {
  if (entry.isDirectory() && !functions.includes(entry.name)) {
    rmSync(join(deployDir, entry.name), { recursive: true, force: true });
    console.log(`[deploy] removed stale cloudfunction: ${entry.name}`);
  }
}

for (const name of functions) {
  const file = `${name}.mjs`;
  const sourceFile = join(distDir, file);
  if (!existsSync(sourceFile)) {
    console.error(`[deploy] missing build artifact for ${name}: ${sourceFile}`);
    process.exit(1);
  }
  const targetDir = join(deployDir, name);
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }

  copyFileSync(sourceFile, join(targetDir, "index.js"));
  console.log(`[deploy] ${name} -> deploy/cloudfunctions/${name}/index.js`);
}

console.log(`[deploy] ${functions.length} cloud functions ready for upload`);
console.log("[deploy] Use WeChat DevTools to upload cloud functions from deploy/cloudfunctions/");
