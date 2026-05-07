import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const prototypeAppPath = path.join(root, "docs", "prototypes", "high-fidelity", "app.js");
const mobileDataPath = path.join(
  root,
  "client",
  "assets",
  "script",
  "game",
  "mobile",
  "mobilePrototypeData.ts",
);
const generatedActionPath = path.join(
  root,
  "client",
  "assets",
  "script",
  "game",
  "mobile",
  "mobilePrototypeActions.generated.ts",
);
const generatedActionMetaPath = `${generatedActionPath}.meta`;
const reportDir = path.join(root, "docs", "reports");
const jsonReportPath = path.join(reportDir, "mobile-button-action-audit.json");
const mdReportPath = path.join(reportDir, "mobile-button-action-audit.md");

const prototypeApp = fs.readFileSync(prototypeAppPath, "utf8");
const mobileData = fs.readFileSync(mobileDataPath, "utf8");
const runtimeScreens = extractRuntimeScreenTuples(mobileData);
const runtimeKeys = new Set(runtimeScreens.map((screen) => screen.key));
const prototype = loadPrototype(prototypeApp);
const roles = buildScreenRoles(prototype.screens);
const screensByKey = Object.fromEntries(
  Object.entries(prototype.screens).map(([key, screen]) => [
    key,
    {
      key,
      id: stringValue(screen.id),
      title: stringValue(screen.title) || key,
      priority: stringValue(screen.priority),
      role: roles.get(key) ?? "unknown",
    },
  ]),
);
const runtimeControlImplementationIds = new Set([
  "bag#000",
  "bag#001",
  "bag#002",
  "bag#003",
  "refine#000",
  "createRole#004",
  "dungeonRun#000",
  "dungeonRun#001",
  "dungeonRun#002",
  "settings#002",
  "settings#003",
  "warehouse#000",
  "warehouse#001",
]);

const allActions = extractPrototypeActions(prototype.screens, roles, screensByKey);
const playerActions = allActions.filter((action) => action.sourceRole === "player");
const playerScreens = Object.values(screensByKey).filter((screen) => screen.role === "player");
const adminScreens = Object.values(screensByKey).filter((screen) => screen.role === "admin");
const playerNavigationActions = playerActions.filter((action) => action.kind === "navigation");
const playerToPlayerActions = playerNavigationActions.filter(
  (action) => action.targetRole === "player",
);
const playerToAdminActions = playerNavigationActions.filter((action) => action.targetRole === "admin");
const playerControls = playerActions.filter((action) => action.kind === "control");
const implementedPlayerControls = playerControls.filter((action) => action.implemented);
const pendingPlayerControls = playerControls.filter((action) => !action.implemented);
const missingRuntimeScreens = playerScreens.filter((screen) => !runtimeKeys.has(screen.key));
const missingNavigationImplementation = playerToPlayerActions.filter(
  (action) => !runtimeKeys.has(action.source) || !runtimeKeys.has(action.target ?? ""),
);
const sourceActionCounts = playerScreens
  .map((screen) => ({
    key: screen.key,
    title: screen.title,
    actions: playerActions.filter((action) => action.source === screen.key).length,
    visibleUserActions: visibleActionCount(screen.key, playerActions),
    adminFilteredActions: playerToAdminActions.filter((action) => action.source === screen.key).length,
    controls: playerControls.filter((action) => action.source === screen.key).length,
  }))
  .sort((a, b) => b.visibleUserActions - a.visibleUserActions || a.key.localeCompare(b.key));

const summary = {
  prototypeScreenCount: Object.keys(prototype.screens).length,
  prototypePlayerScreenCount: playerScreens.length,
  prototypeAdminScreenCount: adminScreens.length,
  runtimePlayerScreenCount: runtimeScreens.length,
  missingRuntimeScreenCount: missingRuntimeScreens.length,
  playerButtonCount: playerActions.length,
  playerNavigationButtonCount: playerNavigationActions.length,
  playerToPlayerNavigationCount: playerToPlayerActions.length,
  playerToAdminNavigationCount: playerToAdminActions.length,
  playerControlButtonCount: playerControls.length,
  runtimeImplementedControlCount: implementedPlayerControls.length,
  pendingControlButtonCount: pendingPlayerControls.length,
  missingNavigationImplementationCount: missingNavigationImplementation.length,
  runtimeImplementedNavigationCount: playerToPlayerActions.length - missingNavigationImplementation.length,
  visibleRuntimeActionCount: sourceActionCounts.reduce(
    (total, item) => total + item.visibleUserActions,
    0,
  ),
};

const report = {
  status:
    missingRuntimeScreens.length === 0 &&
    missingNavigationImplementation.length === 0 &&
    pendingPlayerControls.length === 0
      ? "ready"
      : "blocked",
  summary,
  missingRuntimeScreens,
  missingNavigationImplementation,
  playerToAdminActions,
  playerControls,
  pendingPlayerControls,
  topScreensByVisibleActionCount: sourceActionCounts.slice(0, 20),
  playerActions,
};

fs.mkdirSync(path.dirname(generatedActionPath), { recursive: true });
fs.writeFileSync(generatedActionPath, renderGeneratedActionTable(playerActions), "utf8");
writeGeneratedMeta(generatedActionMetaPath);

fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(jsonReportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
fs.writeFileSync(mdReportPath, renderMarkdownReport(report), "utf8");

console.log(JSON.stringify({ status: report.status, summary, reports: [toRepoPath(jsonReportPath), toRepoPath(mdReportPath)], generated: toRepoPath(generatedActionPath) }, null, 2));
if (report.status !== "ready") process.exit(1);

function loadPrototype(appCode) {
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
    `${appCode}\nglobalThis.__screens = screens; globalThis.__screenCatalog = screenCatalog;`,
    sandbox,
    { filename: prototypeAppPath },
  );
  return {
    screens: sandbox.__screens ?? {},
    screenCatalog: sandbox.__screenCatalog ?? [],
  };
}

function buildScreenRoles(screens) {
  const roles = new Map();
  for (const [key, screen] of Object.entries(screens)) {
    const id = stringValue(screen.id);
    if (id.startsWith("AD-") || key.startsWith("admin")) roles.set(key, "admin");
    else if (/^(UI|PX)-/.test(id)) roles.set(key, "player");
    else roles.set(key, "unknown");
  }
  return roles;
}

function extractPrototypeActions(screens, roles, screensByKeyMap) {
  const actions = [];
  for (const [source, screen] of Object.entries(screens)) {
    const sourceRole = roles.get(source) ?? "unknown";
    const html = typeof screen.html === "function" ? screen.html() : "";
    let buttonIndex = 0;
    for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const attrs = match[1] ?? "";
      const classes = readAttr(attrs, "class");
      const target = readAttr(attrs, "data-screen");
      const targetRole = target ? roles.get(target) ?? "missing" : undefined;
      const area = classifyArea(classes);
      const kind = target ? "navigation" : "control";
      const id = `${source}#${String(buttonIndex).padStart(3, "0")}`;
      const adminOnly = targetRole === "admin";
      const implemented =
        (kind === "navigation" &&
          sourceRole === "player" &&
          targetRole === "player" &&
          runtimeKeys.has(source) &&
          runtimeKeys.has(target)) ||
        (kind === "control" &&
          sourceRole === "player" &&
          runtimeKeys.has(source) &&
          runtimeControlImplementationIds.has(id));
      const notes = noteForAction({ kind, target, targetRole, adminOnly, implemented });
      actions.push({
        id,
        source,
        sourceTitle: screensByKeyMap[source]?.title ?? source,
        sourceRole,
        index: buttonIndex,
        label: extractLabel(match[2] ?? "", classes, target, screensByKeyMap),
        kind,
        area,
        classes,
        implemented,
        adminOnly,
        notes,
        ...(target ? { target, targetTitle: screensByKeyMap[target]?.title ?? target, targetRole } : {}),
      });
      buttonIndex += 1;
    }
  }
  return actions;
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
    });
  }
  return screens;
}

function readAttr(attrs, name) {
  return (
    attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i"))?.[1] ??
    attrs.match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, "i"))?.[1] ??
    ""
  );
}

function extractLabel(html, classes, target, screensByKeyMap) {
  let text = html
    .replace(/<img\b[^>]*\balt\s*=\s*"([^"]*)"[^>]*>/gi, " $1 ")
    .replace(/<img\b[^>]*\balt\s*=\s*'([^']*)'[^>]*>/gi, " $1 ")
    .replace(/<[^>]+>/g, " ");
  text = decodeHtml(text).replace(/\s+/g, " ").trim();
  const parts = text.split(" ").filter(Boolean);
  if (parts.length === 2 && parts[0] === parts[1]) return parts[0];
  if (classes.includes("nav-button") && target) return screensByKeyMap[target]?.title ?? text;
  return text || (target ? screensByKeyMap[target]?.title ?? target : "未命名按钮");
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function classifyArea(classes) {
  if (classes.includes("nav-button")) return "bottomNav";
  if (classes.includes("feature-button")) return "featureGrid";
  if (classes.includes("primary-button")) return "primary";
  if (classes.includes("ghost-button")) return "ghost";
  if (classes.includes("minor-button")) return "minor";
  if (classes.includes("segment-button")) return "segment";
  return "other";
}

function noteForAction(action) {
  if (action.kind === "control" && action.implemented) return "runtime control is handled by MobilePrototypeApp state feedback";
  if (action.kind === "control") return "prototype control has no data-screen; runtime behavior is not implemented";
  if (action.adminOnly) return "target is admin-only and is filtered from the user runtime";
  if (action.targetRole === "missing") return "target screen is missing from the prototype screen map";
  if (action.implemented) return "runtime navigation is implemented by MobilePrototypeApp";
  return "runtime navigation is not implemented";
}

function visibleActionCount(source, actions) {
  return visibleActionsForSource(source, actions).length;
}

function visibleActionsForSource(source, actions) {
  const seen = new Set();
  const visible = [];
  for (const action of actions) {
    if (action.source !== source) continue;
    if (action.area === "bottomNav" || action.adminOnly) continue;
    if (action.kind === "navigation" && action.targetRole !== "player") continue;
    const key = `${action.kind}:${action.target ?? ""}:${action.label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    visible.push(action);
  }
  return visible;
}

function renderGeneratedActionTable(actions) {
  const bySource = new Map();
  for (const action of actions) {
    const list = bySource.get(action.source) ?? [];
    list.push(action);
    bySource.set(action.source, list);
  }

  const sourceBlocks = Array.from(bySource.entries())
    .map(([source, sourceActions]) => {
      const rows = sourceActions.map((action) => `        ${renderTsObject(action)},`).join("\n");
      return `    ${JSON.stringify(source)}: [\n${rows}\n    ],`;
    })
    .join("\n");

  return `// Generated by tools/audit-mobile-button-actions.mjs from docs/prototypes/high-fidelity/app.js.\n// Do not edit this file by hand; update the prototype or generator instead.\n\nexport type MobilePrototypeActionRole = \"player\" | \"admin\" | \"unknown\" | \"missing\";\nexport type MobilePrototypeActionKind = \"navigation\" | \"control\";\nexport type MobilePrototypeActionArea = \"bottomNav\" | \"featureGrid\" | \"primary\" | \"ghost\" | \"minor\" | \"segment\" | \"other\";\n\nexport interface MobilePrototypeButtonAction {\n    id: string;\n    source: string;\n    sourceTitle: string;\n    sourceRole: MobilePrototypeActionRole;\n    index: number;\n    label: string;\n    kind: MobilePrototypeActionKind;\n    area: MobilePrototypeActionArea;\n    classes: string;\n    implemented: boolean;\n    adminOnly: boolean;\n    notes: string;\n    target?: string;\n    targetTitle?: string;\n    targetRole?: MobilePrototypeActionRole;\n}\n\nconst EMPTY_ACTIONS: readonly MobilePrototypeButtonAction[] = [];\n\nexport const MOBILE_BUTTON_ACTIONS_BY_SOURCE: Readonly<Record<string, readonly MobilePrototypeButtonAction[]>> = {\n${sourceBlocks}\n};\n\nexport function getMobileButtonActions(source: string): readonly MobilePrototypeButtonAction[] {\n    return MOBILE_BUTTON_ACTIONS_BY_SOURCE[source] ?? EMPTY_ACTIONS;\n}\n\nexport function getVisibleMobileButtonActions(source: string): MobilePrototypeButtonAction[] {\n    const seen: Record<string, boolean> = {};\n    const visible: MobilePrototypeButtonAction[] = [];\n    getMobileButtonActions(source).forEach((action) => {\n        if (action.area === \"bottomNav\" || action.adminOnly) return;\n        if (action.kind === \"navigation\" && action.targetRole !== \"player\") return;\n        const key = [action.kind, action.target ?? \"\", action.label].join(\":\" );\n        if (seen[key]) return;\n        seen[key] = true;\n        visible.push(action);\n    });\n    return visible;\n}\n`;
}

function renderTsObject(action) {
  const fields = [
    ["id", action.id],
    ["source", action.source],
    ["sourceTitle", action.sourceTitle],
    ["sourceRole", action.sourceRole],
    ["index", action.index],
    ["label", action.label],
    ["kind", action.kind],
    ["area", action.area],
    ["classes", action.classes],
    ["implemented", action.implemented],
    ["adminOnly", action.adminOnly],
    ["notes", action.notes],
  ];
  if (action.target) {
    fields.push(["target", action.target], ["targetTitle", action.targetTitle], ["targetRole", action.targetRole]);
  }
  return `{ ${fields
    .map(([key, value]) => `${key}: ${typeof value === "string" ? JSON.stringify(value) : String(value)}`)
    .join(", ")} }`;
}

function writeGeneratedMeta(metaPath) {
  if (fs.existsSync(metaPath)) return;
  const meta = {
    ver: "4.0.24",
    importer: "typescript",
    imported: true,
    uuid: crypto.randomUUID(),
    files: [],
    subMetas: {},
    userData: {},
  };
  fs.writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`, "utf8");
}

function renderMarkdownReport(reportData) {
  const actionRows = reportData.playerActions
    .map(
      (action) =>
        `| ${mdCell(action.source)} | ${mdCell(action.sourceTitle)} | ${action.index} | ${mdCell(action.label)} | ${action.area} | ${action.kind} | ${mdCell(action.target ?? "-")} | ${mdCell(action.targetTitle ?? "-")} | ${runtimeActionStatus(action)} | ${runtimeVisibility(action)} | ${mdCell(action.notes)} |`,
    )
    .join("\n");
  const adminRows = reportData.playerToAdminActions
    .map(
      (action) =>
        `| ${mdCell(action.source)} | ${mdCell(action.label)} | ${mdCell(action.target)} | ${mdCell(action.notes)} |`,
    )
    .join("\n");
  const controlRows = reportData.pendingPlayerControls
    .map((action) => `| ${mdCell(action.source)} | ${mdCell(action.label)} | ${action.area} | ${mdCell(action.notes)} |`)
    .join("\n");
  const topRows = reportData.topScreensByVisibleActionCount
    .slice(0, 20)
    .map(
      (item) =>
        `| ${mdCell(item.key)} | ${mdCell(item.title)} | ${item.visibleUserActions} | ${item.adminFilteredActions} | ${item.controls} |`,
    )
    .join("\n");

  return `# Mobile Button Action Audit

Generated from \`docs/prototypes/high-fidelity/app.js\` and checked against \`client/assets/script/game/mobile/mobilePrototypeData.ts\`.

## Summary

| Metric | Value |
| --- | ---: |
| Prototype screens | ${reportData.summary.prototypeScreenCount} |
| Prototype player screens | ${reportData.summary.prototypePlayerScreenCount} |
| Runtime player screens | ${reportData.summary.runtimePlayerScreenCount} |
| Missing runtime player screens | ${reportData.summary.missingRuntimeScreenCount} |
| Player buttons | ${reportData.summary.playerButtonCount} |
| Player navigation buttons | ${reportData.summary.playerNavigationButtonCount} |
| Player-to-player navigation implemented | ${reportData.summary.runtimeImplementedNavigationCount} |
| Player-to-admin navigation filtered | ${reportData.summary.playerToAdminNavigationCount} |
| Prototype control buttons | ${reportData.summary.playerControlButtonCount} |
| Runtime control buttons implemented | ${reportData.summary.runtimeImplementedControlCount} |
| Prototype control buttons pending behavior | ${reportData.summary.pendingControlButtonCount} |
| Visible user action buttons after dedupe/filter | ${reportData.summary.visibleRuntimeActionCount} |

## Top User Screens By Visible Actions

| Source | Title | Visible actions | Admin filtered | Controls |
| --- | --- | ---: | ---: | ---: |
${topRows}

## Button-Level Action Table

| Source | Title | Index | Button | Area | Kind | Target | Target Title | Runtime Status | User Runtime | Notes |
| --- | --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- |
${actionRows || "| none | none | 0 | none | none | none | none | none | none | none | none |"}

## User Buttons Filtered Because They Target Admin Screens

| Source | Label | Target | Status |
| --- | --- | --- | --- |
${adminRows || "| none | none | none | none |"}

## Prototype Control Buttons Without data-screen And Pending Runtime Behavior

| Source | Label | Area | Status |
| --- | --- | --- | --- |
${controlRows || "| none | none | none | none |"}
`;
}

function stringValue(value) {
  return typeof value === "string" ? value : "";
}

function runtimeActionStatus(action) {
  if (action.kind === "control") return action.implemented ? "implemented-control" : "pending-control";
  if (action.adminOnly) return "filtered-admin";
  if (action.implemented) return "implemented";
  return "missing";
}

function runtimeVisibility(action) {
  if (action.adminOnly) return "hidden-admin-target";
  if (action.area === "bottomNav") return "bottom-nav";
  if (action.kind === "control") return action.implemented ? "visible" : "visible-pending";
  if (action.targetRole === "player") return "visible";
  return "hidden-invalid-target";
}

function mdCell(value) {
  return String(value ?? "")
    .replace(/\r?\n/g, "<br>")
    .replace(/\|/g, "\\|");
}

function toRepoPath(filePath) {
  return filePath.startsWith(root)
    ? filePath.slice(root.length + 1).replace(/\\/g, "/")
    : filePath.replace(/\\/g, "/");
}
