import * as esbuild from "esbuild";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

if (!existsSync("dist/shared")) {
  mkdirSync("dist/shared", { recursive: true });
}

const result = await esbuild.build({
  entryPoints: ["shared/domain/index.ts"],
  bundle: true,
  platform: "neutral",
  format: "esm",
  outfile: "dist/shared/domain.bundle.mjs",
  target: "es2022",
  sourcemap: false,
  minify: false,
  external: ["crypto"],
  write: false
});

const code = result.outputFiles[0].text;
writeFileSync("dist/shared/domain.bundle.mjs", code, "utf-8");

const stats = await esbuild.build({
  entryPoints: ["shared/domain/index.ts"],
  bundle: true,
  platform: "neutral",
  format: "esm",
  outfile: "dist/shared/domain.bundle.min.mjs",
  target: "es2022",
  sourcemap: true,
  minify: true,
  external: ["crypto"],
  write: false
});

writeFileSync("dist/shared/domain.bundle.min.mjs", stats.outputFiles[0].text, "utf-8");
writeFileSync("dist/shared/domain.bundle.min.mjs.map", stats.outputFiles[1].text, "utf-8");

console.log(`[build:shared] domain bundle: ${(Buffer.byteLength(code) / 1024).toFixed(1)} KB`);
console.log(`[build:shared] domain bundle (min): ${(Buffer.byteLength(stats.outputFiles[0].text) / 1024).toFixed(1)} KB`);
