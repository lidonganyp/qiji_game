import { existsSync, readFileSync } from "node:fs";

const dashboardPath = "D:\\Program Files (x86)\\CocosDashboard\\CocosDashboard.exe";
const creator387Path = "C:\\ProgramData\\cocos\\editors\\Creator\\3.8.7\\CocosCreator.exe";
const creator388Path = "C:\\ProgramData\\cocos\\editors\\Creator\\3.8.8\\CocosCreator.exe";
const dashboardProfilePath = "C:\\Users\\Administrator\\.Cocos\\profiles\\editor.json";

const profile = existsSync(dashboardProfilePath)
  ? JSON.parse(readFileSync(dashboardProfilePath, "utf8"))
  : undefined;

const installedEditors =
  profile?.editor?.Creator3D?.map((item: { version: string; file: string }) => ({
    version: item.version,
    file: item.file,
    exists: existsSync(item.file),
  })) ?? [];

const result = {
  dashboard: {
    path: dashboardPath,
    exists: existsSync(dashboardPath),
  },
  requiredCreator: {
    version: "3.8.7",
    path: creator387Path,
    exists: existsSync(creator387Path),
  },
  detectedCreator388: {
    version: "3.8.8",
    path: creator388Path,
    exists: existsSync(creator388Path),
  },
  installedEditors,
  status: existsSync(creator387Path) ? "ready" : "blocked_version_mismatch",
};

console.log(JSON.stringify(result, null, 2));
