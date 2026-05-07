import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const appPath = path.join(root, "docs/prototypes/high-fidelity/app.js");
const indexPath = path.join(root, "docs/prototypes/high-fidelity/index.html");

const appCode = fs.readFileSync(appPath, "utf8");
const indexHtml = fs.readFileSync(indexPath, "utf8");

function createElement() {
  return {
    innerHTML: "",
    textContent: "",
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener() {},
    querySelectorAll() {
      return [];
    },
  };
}

const sandbox = {
  console,
  document: {
    querySelector: () => createElement(),
    querySelectorAll: () => [],
    addEventListener() {},
  },
  window: {
    location: { hash: "" },
    addEventListener() {},
  },
};

vm.createContext(sandbox);
vm.runInContext(`${appCode}\nglobalThis.__screens = screens; globalThis.__screenCatalog = screenCatalog;`, sandbox);

const screens = sandbox.__screens;
const screenCatalog = sandbox.__screenCatalog.map(([key]) => key);
const screenKeys = Object.keys(screens);

const failures = [];

function fail(message) {
  failures.push(message);
}

function targetsForHtml(html) {
  return [...html.matchAll(/data-screen="([^"]+)"/g)].map((match) => match[1]);
}

function htmlFor(screen) {
  return screens[screen].html();
}

function assertScreen(screen) {
  if (!screens[screen]) fail(`Missing screen registration: ${screen}`);
}

if (screenKeys.length <= 100) {
  fail(`Expected more than 100 prototype screens, found ${screenKeys.length}`);
}

for (const key of screenCatalog) assertScreen(key);

for (const key of screenKeys) {
  const html = htmlFor(key);
  if (!html.trim()) fail(`Empty screen html: ${key}`);
  for (const target of targetsForHtml(html)) {
    if (!screens[target]) fail(`Bad data-screen target: ${key} -> ${target}`);
  }
}

for (const target of targetsForHtml(indexHtml)) {
  if (!screens[target]) fail(`Bad index data-screen target: index -> ${target}`);
}

const incoming = Object.fromEntries(screenKeys.map((key) => [key, []]));
for (const target of targetsForHtml(indexHtml)) {
  if (screens[target]) incoming[target].push("index");
}
for (const key of screenKeys) {
  for (const target of targetsForHtml(htmlFor(key))) {
    if (screens[target]) incoming[target].push(key);
  }
}

for (const key of screenKeys) {
  if (key !== "launch" && incoming[key].length === 0) {
    fail(`No business entry into screen: ${key}`);
  }
}

const expectedEntries = {
  launch: ["login"],
  login: ["compliance", "createRole", "guide"],
  compliance: ["createRole"],
  createRole: ["guide"],
  guide: ["forge"],
  home: ["forge", "daily", "offline", "mail", "settings", "pageCatalog"],
  forge: ["choice", "loot"],
  choice: ["forge"],
  loot: ["equipment", "share"],
  equipment: ["equipDetail", "refine", "skill", "rebirth", "element", "warehouse"],
  bag: ["equipDetail", "decompose", "refine", "warehouse", "mail"],
  equipDetail: ["equipment", "refine", "inherit", "trade"],
  map: ["smith", "warehouse", "shop"],
  dungeon: ["boss", "tide", "smith"],
  dungeonRun: ["loot"],
  tide: ["tideSkillChoice"],
  daily: ["boss"],
  social: ["mail", "guild", "friends", "rank", "trade", "settings"],
  friends: ["privateChat", "friendSearch", "friendRequest"],
  privateChat: ["friends"],
  trade: ["tradeItemDetail", "tradeMyListings", "tradeListItem", "tradeSearch", "tradeHistory"],
  tradeItemDetail: ["tradeConfirm"],
  tradeConfirm: ["tradeHistory", "tradeItemDetail"],
  shop: ["payment", "vip", "daily"],
  vip: ["vipBenefitDetail", "monthlyClaim", "titleSelect", "outfitWardrobe"],
  outfitWardrobe: ["titleSelect", "vip"],
  titleSelect: ["outfitWardrobe", "vip"],
  payment: ["shop", "home"],
  adminLogin: ["admin"],
  admin: ["adminPayment", "adminConfig", "adminGm", "adminCs", "adminActivity", "adminEconomy", "adminReport", "adminAudit"],
  adminCs: ["adminPayment", "adminGm", "admin"],
  adminReport: ["adminAudit", "adminEconomy"],
  adminAudit: ["admin", "adminConfig"],
};

const requiredTradeScreens = [
  "tradeMyListings",
  "tradeListItem",
  "tradeItemDetail",
  "tradeSearch",
  "tradeFilter",
  "tradePriceReference",
  "tradeListingConfirm",
  "tradeListingSuccess",
  "tradeListingExpired",
  "tradeRiskHold",
  "tradeSellerMail",
  "tradeHistory",
  "tradeTaxDetail",
];

for (const screen of requiredTradeScreens) {
  assertScreen(screen);
}

const requiredComplaintScreens = [
  "privateChat",
  "maintenance",
  "versionUpdate",
  "realNameForm",
  "minorLimit",
  "nameCheck",
  "guideReward",
  "forgeEntryCheck",
  "forgeWeakNetwork",
  "forgeRunResult",
  "forgeTempLoot",
  "outfitWardrobe",
  "tideSkillChoice",
  "adminAuditDetail",
];

for (const screen of requiredComplaintScreens) {
  assertScreen(screen);
}

const distinctiveMarkers = {
  maintenance: "notice-panel maintenance",
  versionUpdate: "notice-panel versionUpdate",
  realNameForm: "form-grid realNameForm",
  minorLimit: "notice-panel minorLimit",
  nameCheck: "form-grid nameCheck",
  guideReward: "reward-grid guideReward",
  forgeEntryCheck: "form-grid forgeEntryCheck",
  forgeWeakNetwork: "forge-console forgeWeakNetwork",
  forgeRunResult: "reward-grid forgeRunResult",
  privateChat: "chat-thread private-chat",
  tradeMyListings: "market-board tradeMyListings",
  outfitWardrobe: "compare-grid outfitWardrobe",
  adminAuditDetail: "admin-workbench adminAuditDetail",
};

for (const [screen, marker] of Object.entries(distinctiveMarkers)) {
  if (!htmlFor(screen).includes(marker)) fail(`Screen lacks distinctive layout marker: ${screen} (${marker})`);
}

for (const [screen, expectedTargets] of Object.entries(expectedEntries)) {
  const targets = new Set(targetsForHtml(htmlFor(screen)));
  for (const target of expectedTargets) {
    if (!targets.has(target)) fail(`Missing required interaction: ${screen} -> ${target}`);
  }
}

const flowPaths = [
  ["6.16启动登录创建角色", ["launch", "login", "compliance", "createRole", "guide", "forge"]],
  ["6.2熔炉闭环", ["home", "forge", "choice", "forge", "loot", "equipment"]],
  ["6.3装备替换分享", ["loot", "equipment", "equipDetail", "share", "social"]],
  ["6.4淬炼", ["equipment", "refine", "equipment"]],
  ["6.5继承", ["equipment", "equipDetail", "inherit", "equipment"]],
  ["6.18背包邮件兜底", ["home", "bag", "mail", "social"]],
  ["6.19分解", ["equipment", "bag", "decompose", "bag"]],
  ["6.20技能", ["equipment", "skill"]],
  ["6.21转生", ["equipment", "rebirth"]],
  ["6.22元素试炼", ["equipment", "element", "dungeonRun", "loot"]],
  ["6.23地图NPC", ["home", "map", "smith", "equipment"]],
  ["6.24日常离线", ["home", "daily", "boss", "dungeon"]],
  ["6.25社交举报", ["home", "social", "settings", "compliance"]],
  ["6.26好友", ["home", "social", "friends", "social"]],
  ["6.26好友私聊", ["home", "social", "friends", "privateChat", "friends"]],
  ["6.27行会魔渊", ["home", "social", "guild", "dungeonRun", "loot"]],
  ["6.28魔潮继续试炼", ["home", "dungeon", "tide", "tideSkillChoice", "tide"]],
  ["6.29交易购买", ["home", "social", "trade", "tradeItemDetail", "tradeConfirm", "tradeHistory"]],
  ["6.29交易寄售", ["home", "social", "trade", "tradeListItem", "tradePriceReference", "tradeListingConfirm", "tradeListingSuccess", "tradeMyListings"]],
  ["6.30商城权益支付", ["home", "shop", "vip", "payment", "home"]],
  ["6.30称号时装", ["home", "shop", "vip", "titleSelect", "outfitWardrobe", "vip"]],
  ["6.37仓库存取", ["equipment", "warehouse", "bag"]],
  ["6.38-6.40后台", ["adminLogin", "admin", "adminCs", "adminGm", "admin"]],
  ["6.31-6.34运营闭环", ["adminLogin", "admin", "adminActivity", "admin", "adminEconomy", "trade"]],
  ["6.33举报审计", ["adminLogin", "admin", "adminReport", "adminAudit", "adminConfig"]],
];

for (const [name, pathSteps] of flowPaths) {
  for (let index = 0; index < pathSteps.length - 1; index += 1) {
    const from = pathSteps[index];
    const to = pathSteps[index + 1];
    const targets = new Set(targetsForHtml(htmlFor(from)));
    if (!targets.has(to)) fail(`Flow path broken (${name}): ${from} -> ${to}`);
  }
}

if (failures.length) {
  console.error(`[prototype-check] failed with ${failures.length} issue(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`[prototype-check] OK: ${screenKeys.length} screens, ${screenCatalog.length} catalog entries, ${flowPaths.length} flow paths`);
