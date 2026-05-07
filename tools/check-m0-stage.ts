import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

const root = process.cwd();
const clientRoot = join(root, "client");
const buildRoot = join(clientRoot, "build", "web-desktop-debug");
const buildLog = join(clientRoot, "temp", "logs", "web-desktop-build.log");
const wechatBuildRoot = join(clientRoot, "build", "wechatgame-debug");
const wechatBuildLog = join(clientRoot, "temp", "logs", "wechatgame-build.log");
const panelPath = join(clientRoot, "assets", "script", "game", "forge", "M0ForgeRuntimePanel.ts");
const runtimeArtPath = join(
  clientRoot,
  "assets",
  "script",
  "game",
  "screens",
  "_shared",
  "runtimeArt.ts",
);
const runtimeArtSource = existsSync(runtimeArtPath) ? readFileSync(runtimeArtPath, "utf8") : "";
const runtimeArtAssets = extractRuntimeArtPaths(
  `${readFileSync(panelPath, "utf8")}\n${runtimeArtSource}`,
);

const checks: CheckResult[] = [
  checkPath(
    "Cocos Creator 3.8.7",
    "C:\\ProgramData\\cocos\\editors\\Creator\\3.8.7\\CocosCreator.exe",
  ),
  checkJson(
    "oops-game-kit template",
    join(clientRoot, "package.json"),
    (value) => {
      if (!isRecord(value) || !isRecord(value.creator)) return false;
      return (
        value.name === "oops-game-kit" &&
        value.version === "3.6.3" &&
        value.creator.version === "3.8.7"
      );
    },
    "client/package.json name/version/creator.version",
  ),
  checkPath("oops-plugin-framework", join(clientRoot, "extensions", "oops-plugin-framework")),
  checkPath("oops-plugin-hot-update", join(clientRoot, "extensions", "oops-plugin-hot-update")),
  checkPath("M0 forge ViewModel", join(clientRoot, "src", "store", "forgePrototypeVm.ts")),
  checkPath(
    "M0 Cocos render component",
    join(clientRoot, "assets", "script", "game", "forge", "M0ForgePrototypeViewComp.ts"),
  ),
  checkPath(
    "M0 Cocos runtime panel",
    join(clientRoot, "assets", "script", "game", "forge", "M0ForgeRuntimePanel.ts"),
  ),
  checkPath(
    "mobile prototype runtime app",
    join(clientRoot, "assets", "script", "game", "mobile", "MobilePrototypeApp.ts"),
  ),
  checkPath(
    "mobile prototype runtime data",
    join(clientRoot, "assets", "script", "game", "mobile", "mobilePrototypeData.ts"),
  ),
  checkFileIncludes(
    "active M0 customer runtime mount",
    join(clientRoot, "assets", "script", "Main.ts"),
    "this.node.addComponent(M0ForgeRuntimePanel)",
    "Main.run() mounts M0ForgeRuntimePanel by default",
  ),
  checkFileIncludes(
    "e2e mobile prototype fallback",
    join(clientRoot, "assets", "script", "Main.ts"),
    "shouldUseMobilePrototypeApp()",
    "Main.run() keeps MobilePrototypeApp behind e2e/prototype mode",
  ),
  checkBuildOutput("web-desktop build output", buildRoot),
  checkBuildMainEntrypoint("web-desktop customer runtime entry", buildRoot),
  checkBuildLog("web-desktop build log", buildLog, "web-desktop-debug"),
  checkBuildResourceConfig("web-desktop generated art resources", buildRoot),
  checkBuildOutput("wechatgame build output", wechatBuildRoot),
  checkBuildMainEntrypoint("wechatgame customer runtime entry", wechatBuildRoot),
  checkBuildLog("wechatgame build log", wechatBuildLog, "wechatgame-debug"),
  checkBuildResourceConfig("wechatgame generated art resources", wechatBuildRoot),
];

const failed = checks.filter((check) => !check.ok);

console.log(JSON.stringify({ status: failed.length === 0 ? "ready" : "blocked", checks }, null, 2));

if (failed.length > 0) {
  process.exit(1);
}

function checkPath(name: string, path: string): CheckResult {
  return {
    name,
    ok: existsSync(path),
    detail: path,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function checkJson(
  name: string,
  path: string,
  predicate: (value: unknown) => boolean,
  detail: string,
): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  const value = JSON.parse(readFileSync(path, "utf8"));
  return { name, ok: predicate(value), detail };
}

function checkFileIncludes(
  name: string,
  path: string,
  expected: string,
  detail: string,
): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  return {
    name,
    ok: readFileSync(path, "utf8").includes(expected),
    detail,
  };
}

function checkBuildOutput(name: string, path: string): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  const stats = collectFileStats(path);
  return {
    name,
    ok: stats.count > 0 && stats.bytes > 0,
    detail: `${stats.count} files, ${stats.bytes} bytes`,
  };
}

function checkBuildMainEntrypoint(name: string, buildPath: string): CheckResult {
  const path = join(buildPath, "assets", "main", "index.js");
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  const mainModule = extractMainModule(readFileSync(path, "utf8"));
  const hasCustomerRuntimeMount = mainModule.includes("addComponent(M0ForgeRuntimePanel)");
  const hasPrototypeFallback = mainModule.includes("addComponent(MobilePrototypeApp)");
  const hasExplicitPrototypeGate =
    mainModule.includes("shouldUseMobilePrototypeApp") &&
    mainModule.includes("e2e=1") &&
    mainModule.includes("prototype=1");
  const prototypeFallbackGated =
    /if\s*\(\s*shouldUseMobilePrototypeApp\(\)\s*\)\s*\{[\s\S]*?addComponent\(MobilePrototypeApp\)[\s\S]*?return;?[\s\S]*?\}[\s\S]*?addComponent\(M0ForgeRuntimePanel\)/.test(
      mainModule,
    );

  return {
    name,
    ok: hasCustomerRuntimeMount && hasPrototypeFallback && hasExplicitPrototypeGate && prototypeFallbackGated,
    detail: `${path}: hasCustomerRuntimeMount=${hasCustomerRuntimeMount}, hasExplicitPrototypeGate=${hasExplicitPrototypeGate}, prototypeFallbackGated=${prototypeFallbackGated}`,
  };
}

function extractMainModule(source: string): string {
  const marker = 'System.register("chunks:///_virtual/Main.ts"';
  const start = source.indexOf(marker);
  if (start < 0) return "";
  const next = source.indexOf('\nSystem.register("chunks:///_virtual/', start + marker.length);
  return source.slice(start, next > start ? next : undefined);
}

function checkBuildLog(name: string, path: string, taskName: string): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  const content = readFileSync(path, "utf8");
  const finished = content.includes(`build Task (${taskName}) Finished`);
  const successTasks = content.includes("run build task 打包脚本 success");
  const warnings = (content.match(/warn:/g) ?? []).length;

  return {
    name,
    ok: finished && successTasks,
    detail: `${statSync(path).size} bytes, warnings=${warnings}`,
  };
}

function checkBuildResourceConfig(name: string, buildPath: string): CheckResult {
  const configPath = join(buildPath, "assets", "resources", "config.json");
  if (!existsSync(configPath)) {
    return { name, ok: false, detail: `${configPath} missing` };
  }

  const config = JSON.parse(readFileSync(configPath, "utf8")) as {
    paths?: Record<string, [string, string, number]>;
  };
  const paths = Object.values(config.paths ?? {}).map(([assetPath]) => assetPath);
  const missing = runtimeArtAssets.filter((assetPath) => !paths.includes(`${assetPath}/texture`));

  return {
    name,
    ok: missing.length === 0,
    detail:
      missing.length === 0
        ? configPath
        : `missing texture subresources from ${configPath}: ${missing.join(", ")}`,
  };
}

function collectFileStats(path: string): { count: number; bytes: number } {
  const entries = readdirSync(path, { withFileTypes: true });
  let count = 0;
  let bytes = 0;

  for (const entry of entries) {
    const fullPath = join(path, entry.name);
    if (entry.isDirectory()) {
      const child = collectFileStats(fullPath);
      count += child.count;
      bytes += child.bytes;
    } else if (entry.isFile()) {
      count += 1;
      bytes += statSync(fullPath).size;
    }
  }

  return { count, bytes };
}

function extractRuntimeArtPaths(source: string): string[] {
  return Array.from(
    new Set(Array.from(source.matchAll(/"(art\/generated\/[^"]+)"/g)).map((match) => match[1])),
  ).sort();
}
