import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const clientRoot = join(process.cwd(), "client");
const packagePath = join(clientRoot, "package.json");
const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as {
  name?: string;
  version?: string;
  creator?: { version?: string };
};

const requiredPaths = [
  ".creator",
  "assets",
  "assets/main.scene",
  "assets/script/Main.ts",
  "settings",
  "package.json",
  "tsconfig.json"
];

const missing = requiredPaths.filter((relativePath) => !existsSync(join(clientRoot, relativePath)));
const scriptFiles = listTypeScriptFiles(join(clientRoot, "assets", "script"));

const result = {
  name: packageJson.name,
  kitVersion: packageJson.version,
  creatorVersion: packageJson.creator?.version,
  requiredCreatorVersion: "3.8.7",
  missing,
  scriptFileCount: scriptFiles.length,
  status:
    packageJson.name === "oops-game-kit" &&
    packageJson.creator?.version === "3.8.7" &&
    missing.length === 0 &&
    scriptFiles.length > 0
      ? "ready"
      : "invalid"
};

console.log(JSON.stringify(result, null, 2));

if (result.status !== "ready") {
  process.exit(1);
}

function listTypeScriptFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      return listTypeScriptFiles(fullPath);
    }
    return entry.isFile() && entry.name.endsWith(".ts") ? [fullPath] : [];
  });
}
