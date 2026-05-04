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

const checks: CheckResult[] = [
  checkPath(
    "Cocos Creator 3.8.7",
    "C:\\ProgramData\\cocos\\editors\\Creator\\3.8.7\\CocosCreator.exe"
  ),
  checkJson(
    "oops-game-kit template",
    join(clientRoot, "package.json"),
    (value) =>
      value.name === "oops-game-kit" &&
      value.version === "3.6.3" &&
      value.creator?.version === "3.8.7",
    "client/package.json name/version/creator.version"
  ),
  checkPath("oops-plugin-framework", join(clientRoot, "extensions", "oops-plugin-framework")),
  checkPath("oops-plugin-hot-update", join(clientRoot, "extensions", "oops-plugin-hot-update")),
  checkPath("M0 forge ViewModel", join(clientRoot, "src", "store", "forgePrototypeVm.ts")),
  checkPath(
    "M0 Cocos render component",
    join(clientRoot, "assets", "script", "game", "forge", "M0ForgePrototypeViewComp.ts")
  ),
  checkPath(
    "M0 Cocos runtime panel",
    join(clientRoot, "assets", "script", "game", "forge", "M0ForgeRuntimePanel.ts")
  ),
  checkFileIncludes(
    "M0 runtime panel mount",
    join(clientRoot, "assets", "script", "Main.ts"),
    "this.node.addComponent(M0ForgeRuntimePanel)",
    "Main.start() mounts M0ForgeRuntimePanel"
  ),
  checkBuildOutput("web-desktop build output", buildRoot),
  checkBuildLog("web-desktop build log", buildLog, "web-desktop-debug"),
  checkBuildOutput("wechatgame build output", wechatBuildRoot),
  checkBuildLog("wechatgame build log", wechatBuildLog, "wechatgame-debug")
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
    detail: path
  };
}

function checkJson(
  name: string,
  path: string,
  predicate: (value: any) => boolean,
  detail: string
): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  const value = JSON.parse(readFileSync(path, "utf8"));
  return { name, ok: predicate(value), detail };
}

function checkFileIncludes(name: string, path: string, expected: string, detail: string): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  return {
    name,
    ok: readFileSync(path, "utf8").includes(expected),
    detail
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
    detail: `${stats.count} files, ${stats.bytes} bytes`
  };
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
    detail: `${statSync(path).size} bytes, warnings=${warnings}`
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
