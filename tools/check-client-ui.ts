import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

interface ScreenTuple {
  key: string;
  id: string;
  title: string;
}

const root = process.cwd();
const clientRoot = join(root, "client");
const mainPath = join(clientRoot, "assets", "script", "Main.ts");
const mobileRoot = join(clientRoot, "assets", "script", "game", "mobile");
const mobileAppPath = join(mobileRoot, "MobilePrototypeApp.ts");
const mobileDataPath = join(mobileRoot, "mobilePrototypeData.ts");
const coreScreensPath = join(
  clientRoot,
  "assets",
  "script",
  "game",
  "screens",
  "_shared",
  "coreScreens.ts",
);
const projectPath = join(clientRoot, "settings", "v2", "packages", "project.json");
const configPath = join(clientRoot, "assets", "resources", "config.json");
const webDesktopTemplatePath = join(clientRoot, "build-templates", "web-desktop", "index.ejs");
const webDesktopStylePath = join(clientRoot, "build-templates", "web-desktop", "style.css");

const mainSource = readText(mainPath);
const mobileAppSource = readText(mobileAppPath);
const mobileDataSource = readText(mobileDataPath);
const combinedMobileSource = `${mobileAppSource}\n${mobileDataSource}`;
const coreScreensSource = readOptionalText(coreScreensPath);
const screenTuples = extractMobileScreenTuples(mobileDataSource);
const tokenHex = extractTokenHex(mobileAppSource);
const projectConfig = existsSync(projectPath)
  ? (JSON.parse(readFileSync(projectPath, "utf8")) as {
      general?: {
        designResolution?: {
          width?: number;
          height?: number;
          fitWidth?: boolean;
          fitHeight?: boolean;
        };
      };
    })
  : {};
const runtimeConfig = existsSync(configPath)
  ? (JSON.parse(readFileSync(configPath, "utf8")) as {
      config?: Record<string, { mobileSafeArea?: boolean; stats?: boolean }>;
    })
  : {};
const webDesktopTemplate = readOptionalText(webDesktopTemplatePath);
const webDesktopStyle = readOptionalText(webDesktopStylePath);
const generatedSvgFiles = listFiles(
  join(clientRoot, "assets", "resources", "art", "generated"),
).filter((path) => path.endsWith(".svg") || path.endsWith(".svg.meta"));

const expectedTokens: Record<string, string> = {
  bg: "#11100d",
  panel: "#191713",
  panel2: "#211d17",
  gold: "#f0c76d",
  gold2: "#d99638",
  ember: "#c95f3b",
  ruby: "#b94044",
  jade: "#4bbf96",
  cyan: "#6cc6c8",
  violet: "#8f78d7",
  text: "#f5eddc",
  muted: "#b8ad98",
  dim: "#776f61",
  black: "#080807",
};

const requiredNavKeys = ["equipment", "bag", "skill", "map", "dungeon", "social", "shop"];
const requiredRouteKeys = [
  "launch",
  "login",
  "compliance",
  "createRole",
  "guide",
  "home",
  "forge",
  "choice",
  "loot",
  "share",
];
const requiredRuntimeArtPaths = [
  "art/generated/keyart/keyart_equipment_build_16x9",
  "art/generated/keyart/keyart_equipment_trade_16x9",
  "art/generated/keyart/keyart_forge_loot_16x9",
  "art/generated/keyart/keyart_guild_season_16x9",
  "art/generated/keyart/keyart_smith_order_16x9",
  "art/generated/keyart/keyart_tide_trial_16x9",
];
const blockedOldRuntimeNeedles = ["M0ForgeRuntimePanel", "../screens", "game/screens"];

const checks: CheckResult[] = [
  check(
    "portrait design resolution",
    projectConfig.general?.designResolution?.width === 720 &&
      projectConfig.general.designResolution.height === 1280 &&
      projectConfig.general.designResolution.fitWidth === true &&
      projectConfig.general.designResolution.fitHeight === false,
    "client/settings/v2/packages/project.json width=720 height=1280 fitWidth=true",
  ),
  check(
    "runtime mobile safe area",
    Object.values(runtimeConfig.config ?? {}).length > 0 &&
      Object.values(runtimeConfig.config ?? {}).every((entry) => entry.mobileSafeArea === true),
    "client/assets/resources/config.json enables mobileSafeArea for all environments",
  ),
  check(
    "web build uses mobile viewport shell",
    webDesktopTemplate.includes('cc_exact_fit_screen="true"') &&
      webDesktopTemplate.includes("viewport-fit=cover") &&
      !webDesktopTemplate.includes("previewWidth") &&
      !webDesktopTemplate.includes("previewHeight") &&
      webDesktopStyle.includes("width: 100vw") &&
      webDesktopStyle.includes("height: 100vh") &&
      webDesktopStyle.includes("overflow: hidden") &&
      !webDesktopStyle.includes("border:5px solid black"),
    "client/build-templates/web-desktop renders GameCanvas as full mobile viewport",
  ),
  check(
    "production stats overlay disabled",
    runtimeConfig.config?.prod?.stats === false && !mainSource.includes("profiler.showStats"),
    "prod stats=false and Main.ts does not show Cocos profiler overlay",
  ),
  check(
    "Main defaults to customer runtime with prototype fallback",
    mainUsesCustomerRuntimeWithPrototypeFallback(mainSource),
    "Main.ts mounts M0ForgeRuntimePanel by default and reserves MobilePrototypeApp for e2e/prototype mode",
  ),
  check(
    "mobile implementation files exist",
    existsSync(mobileAppPath) && existsSync(mobileDataPath),
    "client/assets/script/game/mobile/MobilePrototypeApp.ts and mobilePrototypeData.ts",
  ),
  check(
    "mobile implementation stays isolated from old UI tree",
    blockedOldRuntimeNeedles.every((needle) => !combinedMobileSource.includes(needle)),
    `blocked imports/needles absent: ${blockedOldRuntimeNeedles.join(", ")}`,
  ),
  check(
    "legacy home map labels stay centered",
    legacyHomeMapLabelsCentered(coreScreensSource),
    "coreScreens.ts map title and boss status use x=0 with CENTER alignment",
  ),
  check(
    "active mobile home matches UI-005 hero alignment",
    activeMobileHomeMatchesPrototype(mobileAppSource),
    "MobilePrototypeApp home renders centered 冰封峡谷 hero copy and no old combat-scene dock",
  ),
  check(
    "mobile player screen data covers 110 pages",
    screenTuples.length === 110,
    `mobilePrototypeData.ts contains ${screenTuples.length} UI/PX player tuples`,
  ),
  check(
    "admin prototype pages are excluded from mobile runtime",
    screenTuples.every(
      (screen) => !screen.id.startsWith("AD-") && !screen.key.startsWith("admin"),
    ) && !/\["admin[A-Za-z0-9_]*","AD-/.test(mobileDataSource),
    "no AD-* or admin* screen tuple is present in client/assets/script/game/mobile",
  ),
  check(
    "prototype scope panels are implemented",
    ["Prototype Scope", "流程节点", "关键状态"].every((text) => mobileAppSource.includes(text)),
    "MobilePrototypeApp renders the three required inspector sections inside the phone UI",
  ),
  check(
    "prototype route can exercise core flow",
    requiredRouteKeys.every((key) => mobileDataSource.includes(`${key}:`)) &&
      mobileDataSource.includes('launch: "login"') &&
      mobileDataSource.includes('forge: "choice"') &&
      mobileDataSource.includes('loot: "share"'),
    "MOBILE_ROUTE_NEXT covers launch/login/compliance/createRole/guide/home/forge/choice/loot/share",
  ),
  check(
    "bottom nav covers mobile modules",
    requiredNavKeys.every(
      (key) =>
        mobileDataSource.includes(`key: "${key}"`) &&
        mobileAppSource.includes("buildBottomNav") &&
        mobileAppSource.includes("footerNavY()") &&
        mobileAppSource.includes("this.viewportBottomY() + FOOTER_NAV_H / 2"),
    ),
    `bottom nav keys: ${requiredNavKeys.join(", ")}`,
  ),
  check(
    "visual tokens match high-fidelity prototype",
    compareTokenHex(expectedTokens, tokenHex).length === 0,
    tokenDetail(expectedTokens, tokenHex),
  ),
  check(
    "mobile layout uses prototype scale and fixed touch targets",
    mobileAppSource.includes("DESIGN_W = 720") &&
      mobileAppSource.includes("DESIGN_H = 1280") &&
      mobileAppSource.includes("FOOTER_NAV_H = 106") &&
      minButtonHeight(mobileAppSource) >= 42,
    `design=720x1280, minimum button height=${minButtonHeight(mobileAppSource)}`,
  ),
  check(
    "text shrinks inside constrained mobile controls",
    mobileAppSource.includes("Label.Overflow.SHRINK"),
    "labels in buttons/cards use Cocos shrink overflow where needed",
  ),
  check(
    "runtime diagnostics are available only for e2e",
    mobileAppSource.includes("__qijiMobileRuntime") &&
      mobileAppSource.includes('includes("e2e=1")'),
    "Playwright can inspect active screen, flow, states, tokens, and admin/player counts",
  ),
  check(
    "runtime art loads prototype raster resources",
    requiredRuntimeArtPaths.every((assetPath) => mobileAppSource.includes(`"${assetPath}"`)) &&
      mobileAppSource.includes("resources.load(path, SpriteFrame") &&
      mobileAppSource.includes("resources.load(`${path}/texture`, Texture2D") &&
      mobileAppSource.includes("assetManager.loadAny({ uuid }, { type: SpriteFrame }") &&
      mobileAppSource.includes("assetManager.loadAny({ uuid }, { type: Texture2D }"),
    "Cocos image SpriteFrame assets load first, with Texture2D UUID and legacy fallbacks",
  ),
  check(
    "generated runtime resources are raster-only",
    generatedSvgFiles.length === 0,
    generatedSvgFiles.length === 0
      ? "client/assets/resources/art/generated contains only bitmap runtime assets"
      : `remove generated SVG copies: ${generatedSvgFiles.slice(0, 10).map(toRepoPath).join(", ")}${generatedSvgFiles.length > 10 ? " ..." : ""}`,
  ),
  ...requiredRuntimeArtPaths.map(assetTextureCheck),
];

const failed = checks.filter((item) => !item.ok);

console.log(JSON.stringify({ status: failed.length === 0 ? "ready" : "blocked", checks }, null, 2));

if (failed.length > 0) {
  process.exit(1);
}

function check(name: string, ok: boolean, detail: string): CheckResult {
  return { name, ok, detail };
}

function readText(path: string): string {
  return readFileSync(path, "utf8");
}

function readOptionalText(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function extractMobileScreenTuples(source: string): ScreenTuple[] {
  return Array.from(source.matchAll(/^\s*\["([^"]+)","([^"]+)","([^"]+)"/gm)).map((match) => ({
    key: match[1],
    id: match[2],
    title: match[3],
  }));
}

function extractTokenHex(source: string): Record<string, string> {
  const block = source.match(/const TOKEN_HEX = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(block.matchAll(/([a-zA-Z0-9]+):\s*"(#[0-9a-fA-F]{6})"/g)).map((match) => [
      match[1],
      match[2].toLowerCase(),
    ]),
  );
}

function compareTokenHex(
  expected: Record<string, string>,
  actual: Record<string, string>,
): string[] {
  return Object.entries(expected)
    .filter(([key, value]) => actual[key] !== value)
    .map(([key, value]) => `${key}: expected ${value}, got ${actual[key] ?? "missing"}`);
}

function tokenDetail(expected: Record<string, string>, actual: Record<string, string>): string {
  const diffs = compareTokenHex(expected, actual);
  return diffs.length === 0 ? "all high-fidelity CSS color tokens are mirrored" : diffs.join("; ");
}

function legacyHomeMapLabelsCentered(source: string): boolean {
  return (
    /mapBarLabels\.mapName\s*=\s*lbl\(root,\s*"[^"]+",\s*0,\s*352,\s*360,\s*48,\s*38,\s*P\.white,\s*Label\.HorizontalAlign\.CENTER\)/.test(
      source,
    ) &&
    /mapBarLabels\.bossStatus\s*=\s*lbl\(root,\s*"[^"]+",\s*0,\s*312,\s*620,\s*34,\s*20,\s*new Color\(231,\s*214,\s*183,\s*255\),\s*Label\.HorizontalAlign\.CENTER\)/.test(
      source,
    ) &&
    !/mapBarLabels\.(mapName|bossStatus)\s*=\s*lbl\(root,\s*"[^"]+",\s*-330,/.test(source)
  );
}

function mainUsesCustomerRuntimeWithPrototypeFallback(source: string): boolean {
  return (
    source.includes("./game/forge/M0ForgeRuntimePanel") &&
    source.includes("this.node.addComponent(M0ForgeRuntimePanel)") &&
    source.includes("./game/mobile/MobilePrototypeApp") &&
    source.includes("this.node.addComponent(MobilePrototypeApp)") &&
    source.includes("shouldUseMobilePrototypeApp()") &&
    source.includes('search.includes("e2e=1")') &&
    source.includes('search.includes("prototype=1")') &&
    /if\s*\(\s*shouldUseMobilePrototypeApp\(\)\s*\)\s*\{[\s\S]*?this\.node\.addComponent\(MobilePrototypeApp\);[\s\S]*?return;[\s\S]*?\}\s*this\.node\.addComponent\(M0ForgeRuntimePanel\);/.test(
      source,
    )
  );
}

function activeMobileHomeMatchesPrototype(source: string): boolean {
    const body = source.match(/private renderHome\([\s\S]*?\n    private homeTopHud/)?.[0] ?? "";
    return (
    /this\.label\(parent,\s*"冰封峡谷",\s*0,\s*heroTitleY,\s*640,\s*52,\s*34,\s*P\.text,\s*Label\.HorizontalAlign\.CENTER,\s*Label\.Overflow\.SHRINK\)/.test(
      body,
    ) &&
    /this\.label\(parent,\s*"第08层熔炉预热 · BOSS 03:12 后刷新",\s*0,\s*heroSubtitleY,\s*650,\s*34,\s*20,\s*P\.muted,\s*Label\.HorizontalAlign\.CENTER,\s*Label\.Overflow\.SHRINK\)/.test(
      body,
    ) &&
    body.includes("const heroTitleY = top - 254") &&
    body.includes("const heroSubtitleY = top - 308") &&
    !body.includes("this.homeMiniStat(parent, -236") &&
    !body.includes("this.homeMiniStat(parent, 236") &&
    body.includes("this.homeBattleRow(battlePanel") &&
    ["home-forge-panel", "home-battle-feed-panel", "home-entry-panel"].every((name) =>
      body.includes(name),
    ) &&
    ["home-combat-dock", "home-boss-preview", "home-player", "home-side-action"].every(
      (name) => !body.includes(name),
    )
  );
}

function minButtonHeight(source: string): number {
  const heights = Array.from(source.matchAll(/this\.button\([\s\S]*?\);/g))
    .map((match) => splitTopLevelArgs(match[0].slice(match[0].indexOf("(") + 1, -2)))
    .map((args) => Number(args[5]?.trim()))
    .filter((height) => Number.isFinite(height));

  return heights.length > 0 ? Math.min(...heights) : 0;
}

function splitTopLevelArgs(input: string): string[] {
  const args: string[] = [];
  let current = "";
  let depth = 0;
  let quote: '"' | "'" | "`" | null = null;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const prev = input[i - 1];

    if (quote) {
      current += ch;
      if (ch === quote && prev !== "\\") quote = null;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    if (ch === ")" || ch === "]" || ch === "}") depth -= 1;

    if (ch === "," && depth === 0) {
      args.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  if (current.trim().length > 0) args.push(current.trim());
  return args;
}

function assetTextureCheck(assetPath: string): CheckResult {
  const rasterFiles = findRasterFiles(assetPath);
  const svgPath = join(clientRoot, "assets", "resources", `${assetPath}.svg`);

  if (rasterFiles.length !== 1) {
    return check(
      `asset texture ready: ${assetPath}`,
      false,
      `expected exactly one raster file, found ${rasterFiles.length}: ${rasterFiles.map(toRepoPath).join(", ") || resourceDetail(assetPath)}`,
    );
  }

  if (existsSync(svgPath) || existsSync(`${svgPath}.meta`)) {
    return check(
      `asset texture ready: ${assetPath}`,
      false,
      `same-stem SVG would make Cocos extensionless paths ambiguous: ${toRepoPath(svgPath)}`,
    );
  }

  const metaPath = `${rasterFiles[0]}.meta`;
  if (!existsSync(metaPath)) {
    return check(`asset texture ready: ${assetPath}`, false, `${toRepoPath(metaPath)} missing`);
  }

  try {
    const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
      importer?: string;
      imported?: boolean;
      subMetas?: { "6c48a"?: { importer?: string; uuid?: string; name?: string } };
    };
    const ok =
      meta.importer === "image" &&
      meta.imported === true &&
      meta.subMetas?.["6c48a"]?.importer === "texture" &&
      typeof meta.subMetas?.["6c48a"]?.uuid === "string";

    return check(
      `asset texture ready: ${assetPath}`,
      ok,
      ok
        ? `${toRepoPath(rasterFiles[0])} -> ${meta.subMetas?.["6c48a"]?.uuid}`
        : `${toRepoPath(metaPath)} missing imported image texture metadata`,
    );
  } catch (error) {
    return check(
      `asset texture ready: ${assetPath}`,
      false,
      `${toRepoPath(metaPath)} invalid JSON: ${String(error)}`,
    );
  }
}

function findRasterFiles(assetPath: string): string[] {
  return [".png", ".webp", ".jpg", ".jpeg"]
    .map((ext) => join(clientRoot, "assets", "resources", `${assetPath}${ext}`))
    .filter((path) => existsSync(path));
}

function resourceDetail(assetPath: string): string {
  return join(clientRoot, "assets", "resources", assetPath);
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];

  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function toRepoPath(path: string): string {
  return path.startsWith(root)
    ? path.slice(root.length + 1).replace(/\\/g, "/")
    : path.replace(/\\/g, "/");
}
