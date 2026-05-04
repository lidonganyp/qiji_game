import * as esbuild from "esbuild";
import { writeFileSync, mkdirSync, existsSync, readdirSync, rmSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const cloudfunctionsDir = "server/cloudfunctions";
const expectedCloudFunctions = ["dungeon"];
const entries = readdirSync(cloudfunctionsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => join(cloudfunctionsDir, d.name, "index.ts"))
  .filter((f) => existsSync(f) && hasCloudFunctionEntry(f));
const builtNames = [];

assertExpectedEntries(entries);

if (!existsSync("dist/server")) {
  mkdirSync("dist/server", { recursive: true });
}

for (const file of readdirSync("dist/server").filter((file) => file.endsWith(".mjs"))) {
  rmSync(join("dist/server", file));
}

for (const entry of entries) {
  const name = basename(dirname(entry));
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: `dist/server/${name}.mjs`,
    target: "node18",
    sourcemap: false,
    minify: false,
    external: ["wx-server-sdk"],
    write: false
  });

  writeFileSync(`dist/server/${name}.mjs`, result.outputFiles[0].text, "utf-8");
  builtNames.push(name);
  console.log(`[build:server] ${name}: ${(Buffer.byteLength(result.outputFiles[0].text) / 1024).toFixed(1)} KB`);
}

writeFileSync("dist/server/cloudfunctions.json", `${JSON.stringify({ functions: builtNames }, null, 2)}\n`, "utf-8");
console.log(`[build:server] built ${entries.length} cloud functions`);

function assertExpectedEntries(entries) {
  const names = entries.map((entry) => basename(dirname(entry))).sort();
  const expected = [...expectedCloudFunctions].sort();
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`[build:server] cloudfunction entry mismatch. expected=${expected.join(",")} actual=${names.join(",")}`);
  }
}

function hasCloudFunctionEntry(file) {
  const source = readFileSync(file, "utf-8");
  return /export\s+(async\s+)?function\s+main\s*\(/.test(source)
    || /export\s+const\s+main\s*=/.test(source);
}
