import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const clientRoot = join(process.cwd(), "client");
const packagePath = join(clientRoot, "package.json");
const engineSettingsPath = join(clientRoot, "settings", "v2", "packages", "engine.json");
const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as {
  name?: string;
  version?: string;
  creator?: { version?: string };
};
const engineSettings = JSON.parse(readFileSync(engineSettingsPath, "utf8")) as {
  modules?: {
    configs?: {
      migrationsConfig?: {
        cache?: Record<string, { _value?: boolean }>;
        includeModules?: string[];
      };
    };
  };
};

const requiredPaths = [
  ".creator",
  "assets",
  "assets/main.scene",
  "assets/script/Main.ts",
  "settings",
  "package.json",
  "tsconfig.json",
];

const missing = requiredPaths.filter((relativePath) => !existsSync(join(clientRoot, relativePath)));
const scriptFiles = listTypeScriptFiles(join(clientRoot, "assets", "script"));
const enabledSkyboxes = findEnabledSkyboxes([
  join(clientRoot, "assets"),
]);
const primitiveModuleEnabled = isEngineModuleEnabled(engineSettings, "primitive");

const result = {
  name: packageJson.name,
  kitVersion: packageJson.version,
  creatorVersion: packageJson.creator?.version,
  requiredCreatorVersion: "3.8.7",
  missing,
  scriptFileCount: scriptFiles.length,
  enabledSkyboxes,
  primitiveModuleEnabled,
  status:
    packageJson.name === "oops-game-kit" &&
    packageJson.creator?.version === "3.8.7" &&
    missing.length === 0 &&
    scriptFiles.length > 0 &&
    enabledSkyboxes.length === 0 &&
    primitiveModuleEnabled
      ? "ready"
      : "invalid",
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

function findEnabledSkyboxes(paths: string[]): string[] {
  return paths.flatMap((path) => {
    if (!existsSync(path)) {
      return [];
    }

    if (statSync(path).isFile()) {
      return skyboxEnabledInFile(path) ? [path] : [];
    }

    const entries = readdirSync(path, { withFileTypes: true });
    return entries.flatMap((entry) => {
      const fullPath = join(path, entry.name);
      if (entry.isDirectory()) {
        return findEnabledSkyboxes([fullPath]);
      }
      if (!entry.isFile() || (!entry.name.endsWith(".json") && !entry.name.endsWith(".scene"))) {
        return [];
      }
      return skyboxEnabledInFile(fullPath) ? [fullPath] : [];
    });
  });
}

function skyboxEnabledInFile(path: string): boolean {
  const content = readFileSync(path, "utf8");
  if (!content.includes('"cc.SkyboxInfo"')) {
    return false;
  }

  const value = JSON.parse(content) as unknown;
  const records = Array.isArray(value) ? value : [value];
  return records.some(
    (record) => isRecord(record) && record.__type__ === "cc.SkyboxInfo" && record._enabled === true,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isEngineModuleEnabled(settings: typeof engineSettings, moduleName: string): boolean {
  const config = settings.modules?.configs?.migrationsConfig;
  return (
    config?.cache?.[moduleName]?._value === true &&
    config.includeModules?.includes(moduleName) === true
  );
}
