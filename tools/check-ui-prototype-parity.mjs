import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const prototypeDir = path.join(root, "docs", "prototypes", "high-fidelity");
const prototypeAppPath = path.join(prototypeDir, "app.js");
const prototypeCssPath = path.join(prototypeDir, "styles.css");
const mobileRoot = path.join(root, "client", "assets", "script", "game", "mobile");
const mobileDataPath = path.join(mobileRoot, "mobilePrototypeData.ts");
const mobileAppPath = path.join(mobileRoot, "MobilePrototypeApp.ts");
const mainPath = path.join(root, "client", "assets", "script", "Main.ts");
const reportPath = path.join(root, "docs", "ui-prototype-parity-report.json");

const prototypeApp = fs.readFileSync(prototypeAppPath, "utf8");
const prototypeCss = fs.readFileSync(prototypeCssPath, "utf8");
const mobileData = fs.readFileSync(mobileDataPath, "utf8");
const mobileApp = fs.readFileSync(mobileAppPath, "utf8");
const mainSource = fs.readFileSync(mainPath, "utf8");

const prototype = loadPrototypeScreens(prototypeApp);
const prototypeScreens = Object.entries(prototype.screens).map(([key, screen]) => ({
  key,
  id: stringValue(screen.id),
  title: stringValue(screen.title),
  priority: stringValue(screen.priority),
  summary: stringValue(screen.summary),
  flow: arrayValue(screen.flow),
  states: arrayValue(screen.states),
}));
const prototypePlayerScreens = prototypeScreens
  .filter((screen) => isPlayerPrototypeScreen(screen))
  .sort(byKey);
const prototypeAdminScreens = prototypeScreens
  .filter((screen) => isAdminPrototypeScreen(screen))
  .sort(byKey);

const runtimeScreens = extractRuntimeScreenTuples(mobileData).sort(byKey);
const runtimeByKey = new Map(runtimeScreens.map((screen) => [screen.key, screen]));
const prototypePlayerByKey = new Map(prototypePlayerScreens.map((screen) => [screen.key, screen]));
const prototypeAdminByKey = new Map(prototypeAdminScreens.map((screen) => [screen.key, screen]));

const missingRuntimeScreens = prototypePlayerScreens
  .filter((screen) => !runtimeByKey.has(screen.key))
  .map(compactScreen);
const extraRuntimeScreens = runtimeScreens
  .filter((screen) => !prototypePlayerByKey.has(screen.key))
  .map(compactScreen);
const leakedAdminScreens = runtimeScreens
  .filter((screen) => prototypeAdminByKey.has(screen.key) || isAdminPrototypeScreen(screen))
  .map(compactScreen);
const fieldMismatches = compareRuntimeToPrototype(prototypePlayerScreens, runtimeByKey);
const tokenDiffs = compareTokens(extractPrototypeTokens(prototypeCss), extractRuntimeTokens(mobileApp));
const requiredSectionGaps = ["Prototype Scope", "流程节点", "关键状态"].filter(
  (section) => !mobileApp.includes(section),
);
const oldRuntimeLeaks = ["M0ForgeRuntimePanel", "../screens", "game/screens"].filter((needle) =>
  `${mobileData}\n${mobileApp}`.includes(needle),
);
const mainMountIssues = checkMainMount(mainSource);
const routeIssues = checkCoreRoute(mobileData);
const navIssues = checkBottomNav(mobileData);
const diagnosticIssues = checkDiagnostics(mobileApp);

const result = {
  status:
    prototypePlayerScreens.length === 110 &&
    prototypeAdminScreens.length === 25 &&
    runtimeScreens.length === 110 &&
    missingRuntimeScreens.length === 0 &&
    extraRuntimeScreens.length === 0 &&
    leakedAdminScreens.length === 0 &&
    fieldMismatches.length === 0 &&
    tokenDiffs.length === 0 &&
    requiredSectionGaps.length === 0 &&
    oldRuntimeLeaks.length === 0 &&
    mainMountIssues.length === 0 &&
    routeIssues.length === 0 &&
    navIssues.length === 0 &&
    diagnosticIssues.length === 0
      ? "ready"
      : "blocked",
  summary: {
    prototypeScreenCount: prototypeScreens.length,
    prototypePlayerScreenCount: prototypePlayerScreens.length,
    prototypeAdminScreenCount: prototypeAdminScreens.length,
    runtimeScreenCount: runtimeScreens.length,
    missingRuntimeScreenCount: missingRuntimeScreens.length,
    extraRuntimeScreenCount: extraRuntimeScreens.length,
    leakedAdminScreenCount: leakedAdminScreens.length,
    fieldMismatchCount: fieldMismatches.length,
    tokenDiffCount: tokenDiffs.length,
    requiredSectionGapCount: requiredSectionGaps.length,
    oldRuntimeLeakCount: oldRuntimeLeaks.length,
    mainMountIssueCount: mainMountIssues.length,
    routeIssueCount: routeIssues.length,
    bottomNavIssueCount: navIssues.length,
    diagnosticIssueCount: diagnosticIssues.length,
  },
  missingRuntimeScreens,
  extraRuntimeScreens,
  leakedAdminScreens,
  fieldMismatches,
  tokenDiffs,
  requiredSectionGaps,
  oldRuntimeLeaks,
  mainMountIssues,
  routeIssues,
  navIssues,
  diagnosticIssues,
};

fs.writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
console.log(JSON.stringify(result, null, 2));
if (result.status !== "ready") process.exit(1);

function loadPrototypeScreens(appCode) {
  const inertElement = () => ({
    innerHTML: "",
    textContent: "",
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener() {},
    querySelectorAll() {
      return [];
    },
  });
  const sandbox = {
    console,
    document: {
      querySelector: inertElement,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    window: { location: { hash: "" }, addEventListener() {} },
  };

  vm.createContext(sandbox);
  vm.runInContext(
    `${appCode}\nglobalThis.__screens = screens; globalThis.__screenCatalog = screenCatalog; globalThis.__extras = extraScreenDefinitions;`,
    sandbox,
    { filename: prototypeAppPath },
  );
  return {
    screens: sandbox.__screens ?? {},
    screenCatalog: sandbox.__screenCatalog ?? [],
    extras: sandbox.__extras ?? [],
  };
}

function extractRuntimeScreenTuples(source) {
  const stringPattern = '"(?:\\\\.|[^"\\\\])*"';
  const tupleRegex = new RegExp(
    `^\\s*\\[(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*\\[([^\\]]*)\\],\\s*\\[([^\\]]*)\\]\\],?`,
    "gm",
  );
  const screens = [];
  let match;
  while ((match = tupleRegex.exec(source)) !== null) {
    screens.push({
      key: JSON.parse(match[1]),
      id: JSON.parse(match[2]),
      title: JSON.parse(match[3]),
      priority: JSON.parse(match[4]),
      summary: JSON.parse(match[5]),
      flow: parseStringArray(match[6]),
      states: parseStringArray(match[7]),
    });
  }
  return screens;
}

function parseStringArray(rawItems) {
  const trimmed = rawItems.trim();
  if (!trimmed) return [];
  return JSON.parse(`[${trimmed}]`);
}

function compareRuntimeToPrototype(prototypePlayer, runtimeByKeyMap) {
  const mismatches = [];
  const fields = ["id", "title", "priority", "summary"];
  for (const prototypeScreen of prototypePlayer) {
    const runtimeScreen = runtimeByKeyMap.get(prototypeScreen.key);
    if (!runtimeScreen) continue;
    for (const field of fields) {
      if (runtimeScreen[field] !== prototypeScreen[field]) {
        mismatches.push({
          key: prototypeScreen.key,
          field,
          prototype: prototypeScreen[field],
          runtime: runtimeScreen[field],
        });
      }
    }
    for (const field of ["flow", "states"]) {
      const prototypeValue = JSON.stringify(prototypeScreen[field]);
      const runtimeValue = JSON.stringify(runtimeScreen[field]);
      if (runtimeValue !== prototypeValue) {
        mismatches.push({
          key: prototypeScreen.key,
          field,
          prototype: prototypeScreen[field],
          runtime: runtimeScreen[field],
        });
      }
    }
  }
  return mismatches;
}

function extractPrototypeTokens(css) {
  const rootBlock = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(rootBlock.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)).map((match) => [
      match[1],
      match[2].trim().toLowerCase(),
    ]),
  );
}

function extractRuntimeTokens(source) {
  const tokenBlock = source.match(/const TOKEN_HEX = \{([\s\S]*?)\} as const;/)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(tokenBlock.matchAll(/([a-zA-Z0-9]+):\s*"(#[0-9a-fA-F]{6})"/g)).map(
      (match) => [match[1], match[2].toLowerCase()],
    ),
  );
}

function compareTokens(prototypeTokens, runtimeTokens) {
  const mapping = {
    bg: "bg",
    panel: "panel",
    "panel-2": "panel2",
    gold: "gold",
    "gold-2": "gold2",
    ember: "ember",
    ruby: "ruby",
    jade: "jade",
    cyan: "cyan",
    violet: "violet",
    text: "text",
    muted: "muted",
    dim: "dim",
    black: "black",
  };
  return Object.entries(mapping)
    .filter(([prototypeKey, runtimeKey]) => prototypeTokens[prototypeKey] !== runtimeTokens[runtimeKey])
    .map(([prototypeKey, runtimeKey]) => ({
      token: prototypeKey,
      prototype: prototypeTokens[prototypeKey] ?? "missing",
      runtime: runtimeTokens[runtimeKey] ?? "missing",
    }));
}

function checkMainMount(source) {
  const issues = [];
  if (!source.includes("./game/mobile/MobilePrototypeApp")) {
    issues.push("Main.ts does not import the isolated MobilePrototypeApp");
  }
  if (!source.includes("this.node.addComponent(MobilePrototypeApp)")) {
    issues.push("Main.ts does not mount MobilePrototypeApp");
  }
  if (!source.includes("./game/forge/M0ForgeRuntimePanel")) {
    issues.push("Main.ts does not import the customer M0 runtime");
  }
  if (!source.includes("this.node.addComponent(M0ForgeRuntimePanel)")) {
    issues.push("Main.ts does not mount M0ForgeRuntimePanel by default");
  }
  if (!source.includes("shouldUseMobilePrototypeApp()")) {
    issues.push("Main.ts does not gate the prototype runtime behind an explicit helper");
  }
  if (!source.includes('search.includes("e2e=1")')) {
    issues.push("Main.ts e2e mode cannot reach the mobile prototype runtime");
  }
  if (!source.includes('search.includes("prototype=1")')) {
    issues.push("Main.ts prototype mode cannot reach the mobile prototype runtime");
  }
  if (
    !/if\s*\(\s*shouldUseMobilePrototypeApp\(\)\s*\)\s*\{[\s\S]*?this\.node\.addComponent\(MobilePrototypeApp\);[\s\S]*?return;[\s\S]*?\}\s*this\.node\.addComponent\(M0ForgeRuntimePanel\);/.test(
      source,
    )
  ) {
    issues.push("Main.ts does not keep MobilePrototypeApp as an explicit fallback before the default M0 runtime");
  }
  return issues;
}

function checkCoreRoute(source) {
  const expectedRoute = [
    ["launch", "login"],
    ["login", "compliance"],
    ["compliance", "createRole"],
    ["createRole", "guide"],
    ["guide", "home"],
    ["home", "forge"],
    ["forge", "choice"],
    ["choice", "loot"],
    ["loot", "share"],
    ["share", "home"],
  ];
  const routeBlock = source.match(/MOBILE_ROUTE_NEXT[^=]*=\s*\{([\s\S]*?)\};/)?.[1] ?? "";
  return expectedRoute
    .filter(([from, to]) => !new RegExp(`${from}:\\s*"${to}"`).test(routeBlock))
    .map(([from, to]) => `missing route ${from} -> ${to}`);
}

function checkBottomNav(source) {
  const navBlock = source.match(/MOBILE_BOTTOM_NAV\s*=\s*\[([\s\S]*?)\] as const;/)?.[1] ?? "";
  const keys = Array.from(navBlock.matchAll(/key:\s*"([^"]+)"/g)).map((match) => match[1]);
  const expected = ["equipment", "bag", "skill", "map", "dungeon", "social", "shop"];
  const issues = expected.filter((key) => !keys.includes(key)).map((key) => `missing bottom nav ${key}`);
  const extras = keys.filter((key) => !expected.includes(key)).map((key) => `unexpected bottom nav ${key}`);
  return [...issues, ...extras];
}

function checkDiagnostics(source) {
  const required = [
    "__qijiMobileRuntime",
    "e2e=1",
    "prototypeScope",
    "playerScreenCount",
    "adminScreenCount",
    "currentNav",
    "tokenBg",
    "tokenGold",
  ];
  return required.filter((needle) => !source.includes(needle)).map((needle) => `missing diagnostic ${needle}`);
}

function isPlayerPrototypeScreen(screen) {
  return /^(UI|PX)-/.test(screen.id) && !isAdminPrototypeScreen(screen);
}

function isAdminPrototypeScreen(screen) {
  return screen.id.startsWith("AD-") || screen.key.startsWith("admin");
}

function compactScreen(screen) {
  return {
    key: screen.key,
    id: screen.id,
    title: screen.title,
    priority: screen.priority,
  };
}

function byKey(a, b) {
  return a.key.localeCompare(b.key);
}

function stringValue(value) {
  return typeof value === "string" ? value : "";
}

function arrayValue(value) {
  return Array.isArray(value) ? value.map(stringValue) : [];
}
