import * as esbuild from "esbuild";
import { writeFileSync, mkdirSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

if (!existsSync("dist/client")) {
  mkdirSync("dist/client", { recursive: true });
}

const result = await esbuild.build({
  entryPoints: ["client/src/game/GameManager.ts"],
  bundle: true,
  platform: "neutral",
  format: "esm",
  outfile: "dist/client/game-manager.bundle.mjs",
  target: "es2022",
  sourcemap: false,
  minify: false,
  external: ["crypto"],
  metafile: true,
  write: false
});

assertProductionClientBoundary(result.metafile);
assertClientApiBoundary();

writeFileSync("dist/client/game-manager.bundle.mjs", result.outputFiles[0].text, "utf-8");

console.log(`[build:client] game-manager bundle: ${(Buffer.byteLength(result.outputFiles[0].text) / 1024).toFixed(1)} KB`);

function assertProductionClientBoundary(metafile) {
  const blocked = Object.keys(metafile.inputs).filter((input) => input.includes("server/cloudfunctions"));
  if (blocked.length > 0) {
    throw new Error(`[build:client] production bundle must not include server cloudfunction fakes: ${blocked.join(", ")}`);
  }
}

function assertClientApiBoundary() {
  const allowedDevAdapters = new Set(["localForgeAdapter.ts"]);
  const blocked = listTypeScriptFiles("client/src/api")
    .filter((file) => !allowedDevAdapters.has(file.split(/[\\/]/).at(-1)))
    .filter((file) => readFileSync(file, "utf-8").includes("server/cloudfunctions"));

  if (blocked.length > 0) {
    throw new Error(`[build:client] production api adapters must not import server cloudfunction fakes: ${blocked.join(", ")}`);
  }
}

function listTypeScriptFiles(root) {
  if (!existsSync(root)) return [];
  const result = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      result.push(...listTypeScriptFiles(path));
    } else if (entry.isFile() && path.endsWith(".ts")) {
      result.push(path);
    }
  }

  return result;
}
