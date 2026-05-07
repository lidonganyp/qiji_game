# 用户端真人体验功能核查

生成时间: 2026-05-07T12:54:27.353Z

## 判定

**READY** - 当前用户端未发现自动化阻断项，但仍需人工试玩确认体验质量。

这份报告检查的是客户打开后是否像一款可体验的游戏，而不是页面数量、原型还原度或按钮跳转覆盖率。

## 门禁命令

- 一键真人体验核查: `npm run customer:playtest`
- Playwright 报告: `tmp/playwright-report/index.html`
- Playwright 结果目录: `tmp/playwright-results`
- 退出策略: 任何 P0/P1 失败项都以非 0 退出，不能把原型文案、页面跳转或静态数据算作可交付玩法。

## 真人交互证据

- Playwright spec: `tests/e2e/cocos-mobile-smoke.spec.ts`
- Playwright config: `playwright.config.ts`
- 设备/浏览器: mobile-chromium / Pixel 7 / 393x852
- 覆盖步骤: 12/12
- 真实 canvas 点击: yes
- 运行时按钮命中区点击: yes
- 客户路径固定坐标点击: no
- 状态变化断言: yes
- 画面差异断言: yes
- 通过截图附件: yes

## 可操作性矩阵

| 体验面 | 判定 | 自动化/静态证据 |
| --- | --- | --- |
| 默认启动进入客户 runtime | PASS | sourceDefault=true, buildDefault=true |
| 移动端真实点击主循环 | PASS | npm run customer:playtest; steps=12/12 |
| 熔炉选择与结算 | PASS | Playwright verifies screen, selectedId, actions, screenshot delta |
| 装备/背包/副本/商城状态变化 | PASS | Playwright verifies runtime state mutations and visible canvas deltas |
| 原型/评审文案隔离 | PASS | customerRuntimePrototypeCopyLeakCount=0 |
| 原型包装页不能算玩法实现 | PASS | customerRuntimeScreenContracts=4/4, prototypeDebtParityFiles=105 |
| 按钮不是只做页面跳转 | PASS | runtimeHitAreaTouch=true, stateAssertions=true, prototypeDebtNavigation=1103, prototypeDebtControl=13 |
| 页面覆盖不等于客户可玩 | PASS | customerPlaytest=true, prototypeScreenTupleCount=110, parityScreenRatio=1 |

## 摘要

| 指标 | 数值 |
| --- | ---: |
| P0 阻断项 | 0 |
| P1 阻断项 | 0 |
| 失败项总数 | 0 |
| 可操作性失败项 | 0 |
| 真人交互覆盖步骤 | 12/12 |
| 默认入口为 M0 主循环 | yes |
| 原型入口显式参数隔离 | yes |
| 构建产物为 M0 默认入口 | yes |
| 已同步构建产物 | 2/2 |
| runtime 核心标记 | 15 |
| runtime 状态效果 case | 54 |
| 客户玩法页契约 | 4/4 |
| mobilePrototypeData 页面元组 | 110 |
| screens TS 文件 | 105 |
| buildParityScreen 包装页 | 105 |
| 原型包装页占比 | 100.0% |
| 客户可见原型/评审文案命中 | 0 |
| 玩家导航按钮 | 1103 |
| 玩家控制按钮 | 13 |
| 已实现导航按钮 | 1085 |
| 已实现控制按钮 | 13 |

## 原型债务背景

以下指标说明原型回归和历史 parity 包装页仍然存在；它们不再冒充客户玩法，也不在默认 M0 runtime 路径上直接判定失败。

| 指标 | 数值 |
| --- | ---: |
| 原型页面元组 | 110 |
| parity screen 文件 | 105/105 |
| parity screen 占比 | 100.0% |
| 原型架构引用 | 230 |
| 原型按钮审计-导航 | 1103 |
| 原型按钮审计-控制 | 13 |

## 阻断与风险

### P0 entrypoint-customer-runtime - PASS

- 要求: 用户端默认启动入口必须进入可玩的 M0 游戏主循环，而不是原型壳。
- 修复方向: Main.ts 默认挂载 M0ForgeRuntimePanel；MobilePrototypeApp 只能作为 e2e/prototype 参数下的回归入口。
- 指标: hasCustomerRuntimeImport=true, hasCustomerRuntimeMount=true, hasPrototypeFallback=true, hasExplicitPrototypeGate=true, prototypeFallbackGated=true
- 证据:
  - client/assets/script/Main.ts:13 import { M0ForgeRuntimePanel } from './game/forge/M0ForgeRuntimePanel';
  - client/assets/script/Main.ts:14 import { MobilePrototypeApp } from './game/mobile/MobilePrototypeApp';
  - client/assets/script/Main.ts:26 if (shouldUseMobilePrototypeApp()) {
  - client/assets/script/Main.ts:27 this.node.addComponent(MobilePrototypeApp);
  - client/assets/script/Main.ts:30 this.node.addComponent(M0ForgeRuntimePanel);
  - client/assets/script/Main.ts:42 function shouldUseMobilePrototypeApp(): boolean {
  - client/assets/script/Main.ts:44 return search.includes("e2e=1") || search.includes("prototype=1");

### P0 build-output-customer-runtime - PASS

- 要求: 客户实际打开的 Cocos 构建产物必须同步到可玩的 M0 默认入口，不能只停留在源码改动。
- 修复方向: 重新构建 web-desktop-debug 与 wechatgame-debug，并确保构建包 Main.ts 模块默认 addComponent(M0ForgeRuntimePanel)，原型入口只在 e2e/prototype 参数下进入。
- 指标: checkedBuildOutputCount=2, currentBuildOutputCount=2, missingBuildOutputCount=0, staleBuildOutputCount=0, playableHomeEntryCount=2, customerRuntimeDiagnosticsCount=2, stalePrototypeHomeEntryCount=0
- 证据:
  - client/build/web-desktop-debug/assets/main/index.js exists
  - client/build/web-desktop-debug/assets/main/index.js:1 System.register("chunks:///_virtual/Main.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './OopsBridge.ts', './Account.ts', './SingletonModuleComp.ts', './GameUIConfig.ts', './Initialize.ts', './M0ForgeRuntimePanel.ts', './MobilePrototypeApp.ts', './ECS.ts', './Oops.ts', './Root.ts'], function (exports) {
  - client/build/web-desktop-debug/assets/main/index.js:2 var _inheritsLoose, cclegacy, _decorator, Account, smc, UIConfigData, Initialize, M0ForgeRuntimePanel, MobilePrototypeApp, ecs, oops, Root;
  - client/build/web-desktop-debug/assets/main/index.js:18 M0ForgeRuntimePanel = module.M0ForgeRuntimePanel;
  - client/build/web-desktop-debug/assets/main/index.js:20 MobilePrototypeApp = module.MobilePrototypeApp;
  - client/build/web-desktop-debug/assets/main/index.js:43 if (shouldUseMobilePrototypeApp()) {
  - client/build/web-desktop-debug/assets/main/index.js:44 this.node.addComponent(MobilePrototypeApp);
  - client/build/web-desktop-debug/assets/main/index.js:47 this.node.addComponent(M0ForgeRuntimePanel);
  - client/build/web-desktop-debug/assets/main/index.js:60 function shouldUseMobilePrototypeApp() {
  - client/build/web-desktop-debug/assets/main/index.js:63 return search.includes("e2e=1") || search.includes("prototype=1");
  - client/build/web-desktop-debug/assets/main/index.js:6219 buildFeatureButton(host, entryPanel, -172, 42, "铁匠订单", "可交付委托", "smith");
  - client/build/web-desktop-debug/assets/main/index.js:6812 if (!search.includes("e2e=1") && !search.includes("customerE2e=1")) return null;
  - ... 18 more

### P0 m0-runtime-core-loop - PASS

- 要求: 默认入口背后的 runtime 必须包含主界面、熔炉、结算和可验证状态变化。
- 修复方向: 补齐 M0ForgeRuntimePanel 与 GameRuntime 的主循环、状态效果和诊断标记，再开放客户体验。
- 指标: runtimeCoreMarkerCount=15, runtimeEffectCaseCount=54, missingPanelMarkerCount=0, missingStateMarkerCount=0
- 证据:
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:181 rt = new GameRuntime();
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:204 this.registerScreen("main", this.buildMain(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:205 this.registerScreen("forge", this.buildForge(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:206 this.registerScreen("result", this.buildResult(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:222 this.goMain();
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:444 private goForge() {
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:452 private goResult() {
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:516 const effectMessage = this.rt.applyEffect(spec.effect);
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:526 const effectMessage = this.rt.applyEffect(action.effect);
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:541 recordStates(this.rt.diagnosticsState());
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:547 goMain: () => this.goMain(),
  - client/assets/script/game/forge/M0ForgeRuntimeState.ts:38 export class GameRuntime {
  - ... 5 more

### P0 customer-playtest-real-interaction - PASS

- 要求: 客户体验门禁必须用移动端浏览器真实点击 Cocos canvas，并验证画面、状态和流程变化。
- 修复方向: 维护 tests/e2e/cocos-mobile-smoke.spec.ts 的客户路径，并用 npm run customer:playtest 生成 Playwright HTML/trace 证据。
- 指标: requiredCustomerStepCount=12, coveredCustomerStepCount=12, missingCustomerStepCount=0, requiredCustomerButtonLabelCount=12, coveredCustomerButtonLabelCount=12, missingCustomerButtonLabelCount=0, hasMobileProject=true, hasCustomerPath=true, hasRealCanvasTouch=true, hasRuntimeHitAreaTouch=true, hasNoCustomerDesignPointTaps=true, hasStateChangeAssertions=true, hasScreenshotDeltaAssertions=true, hasPrototypeScopeGuard=true, hasPassScreenshotAttachment=true
- 证据:
  - npm run customer:playtest runs Playwright mobile canvas flow before static readiness
  - tests/e2e/cocos-mobile-smoke.spec.ts:149 test("Cocos web build defaults to a playable M0 customer runtime", async ({ page }, testInfo) => {
  - tests/e2e/cocos-mobile-smoke.spec.ts:156 await page.goto("/index.html?customerE2e=1", { waitUntil: "domcontentloaded" });
  - tests/e2e/cocos-mobile-smoke.spec.ts:173 await tapCustomerStep(page, "enter forge from home", () => tapCustomerButton(page, "进入熔炉"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:178 await tapCustomerStep(page, "choose recommended forge blessing", () => tapCustomerButton(page, "选择推荐路线"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:182 await tapCustomerStep(page, "confirm forge choice", () => tapCustomerButton(page, "确认选择"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:200 await tapCustomerStep(page, "return to home from forge result", () => tapCustomerButton(page, "返回大厅"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:205 await tapCustomerStep(page, "open equipment feature", () => tapCustomerButton(page, "装备"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:209 await tapCustomerStep(page, "apply equipment recommendation", () => tapCustomerButton(page, "推荐替换"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:210 stateChanges: ["equipment.recommendApplied", "equipment.armorEquipped", "equipment.power"],
  - tests/e2e/cocos-mobile-smoke.spec.ts:215 await tapCustomerStep(page, "return home from equipment", () => tapCustomerButton(page, "返回大厅"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:219 await tapCustomerStep(page, "open inventory feature", () => tapCustomerButton(page, "背包"), {
  - ... 5 more

### P1 prototype-fallback-gated - PASS

- 要求: 高保真原型只能通过显式 e2e/prototype 参数进入，不能成为客户默认入口。
- 修复方向: 把 MobilePrototypeApp 挂载包在显式参数判断内，并确保默认分支仍挂载 M0ForgeRuntimePanel。
- 指标: hasCustomerRuntimeImport=true, hasCustomerRuntimeMount=true, hasPrototypeFallback=true, hasExplicitPrototypeGate=true, prototypeFallbackGated=true
- 证据:
  - client/assets/script/Main.ts:13 import { M0ForgeRuntimePanel } from './game/forge/M0ForgeRuntimePanel';
  - client/assets/script/Main.ts:14 import { MobilePrototypeApp } from './game/mobile/MobilePrototypeApp';
  - client/assets/script/Main.ts:26 if (shouldUseMobilePrototypeApp()) {
  - client/assets/script/Main.ts:27 this.node.addComponent(MobilePrototypeApp);
  - client/assets/script/Main.ts:30 this.node.addComponent(M0ForgeRuntimePanel);
  - client/assets/script/Main.ts:42 function shouldUseMobilePrototypeApp(): boolean {
  - client/assets/script/Main.ts:44 return search.includes("e2e=1") || search.includes("prototype=1");

### P1 customer-visible-prototype-copy - PASS

- 要求: 客户默认 M0 runtime 源码不能出现原型、评审、录屏、页面清单等内部交付文字。
- 修复方向: 只检查 Main.ts、M0 runtime 和默认客户 screen；MobilePrototypeApp 与 mobilePrototypeData 属于显式 prototype/e2e 回归路径，单独记为原型债务。
- 指标: customerRuntimePrototypeCopyLeakCount=0

### P1 parity-screen-runtime - PASS

- 要求: 客户默认路径里的关键玩法页必须由 feature spec、GameRuntime effect 和 Playwright 状态断言驱动，不能靠 buildParityScreen 充数。
- 修复方向: 补齐 FEATURE_PAGE_SPECS、M0ForgeRuntimePanel 注册顺序和客户 Playwright 动作契约，确保装备、背包、副本、商城走真实 runtime screen。
- 指标: customerRuntimeScreenContractCount=4, customerRuntimeScreenContractPassCount=4, hasFeatureRegistration=true, hasAliasBeforeParity=true
- 证据:
  - hasFeatureRegistration=true
  - hasAliasBeforeParity=true
  - equipment: ok=true, label=true, effect=true, playtestStep=true, runtimeButtonTap=true
  - inventory: ok=true, label=true, effect=true, playtestStep=true, runtimeButtonTap=true
  - dungeon: ok=true, label=true, effect=true, playtestStep=true, runtimeButtonTap=true
  - shop: ok=true, label=true, effect=true, playtestStep=true, runtimeButtonTap=true
  - client/assets/script/game/screens/_shared/featurePageSpecs.ts:22 meta: "背包推荐替换",
  - client/assets/script/game/screens/_shared/featurePageSpecs.ts:34 primaryAction: { text: "推荐替换", effect: "equipment.recommend", tone: "primary" },
  - client/assets/script/game/screens/_shared/featurePageSpecs.ts:49 action: { text: "使用", effect: "inventory.useOil", tone: "primary" },
  - client/assets/script/game/screens/_shared/featurePageSpecs.ts:162 primaryAction: { text: "进入副本", effect: "dungeon.start", tone: "primary" },
  - client/assets/script/game/screens/_shared/featurePageSpecs.ts:226 primaryAction: { text: "模拟支付", effect: "shop.pay", tone: "primary" },

### P1 navigation-counted-as-implementation - PASS

- 要求: 按钮实现不能只按页面跳转算完成，客户路径里的关键按钮必须由运行时命中区点击，并产生可验证状态变化。
- 修复方向: 客户 E2E 禁用固定坐标脚本，继续用 __qijiMobileRuntime.actionHitAreas 按当前可见按钮文字触屏点击并校验状态变化。
- 指标: hasRuntimeHitAreaTouch=true, hasNoCustomerDesignPointTaps=true, hasStateChangeAssertions=true
- 证据:
  - hasRuntimeHitAreaTouch=true
  - hasNoCustomerDesignPointTaps=true
  - hasStateChangeAssertions=true
  - coveredCustomerStepCount=12/12
  - tests/e2e/cocos-mobile-smoke.spec.ts:173 await tapCustomerStep(page, "enter forge from home", () => tapCustomerButton(page, "进入熔炉"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:178 await tapCustomerStep(page, "choose recommended forge blessing", () => tapCustomerButton(page, "选择推荐路线"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:182 await tapCustomerStep(page, "confirm forge choice", () => tapCustomerButton(page, "确认选择"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:200 await tapCustomerStep(page, "return to home from forge result", () => tapCustomerButton(page, "返回大厅"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:205 await tapCustomerStep(page, "open equipment feature", () => tapCustomerButton(page, "装备"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:209 await tapCustomerStep(page, "apply equipment recommendation", () => tapCustomerButton(page, "推荐替换"), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:210 stateChanges: ["equipment.recommendApplied", "equipment.armorEquipped", "equipment.power"],
  - tests/e2e/cocos-mobile-smoke.spec.ts:215 await tapCustomerStep(page, "return home from equipment", () => tapCustomerButton(page, "返回大厅"), {

### INFO existing-gate-rewards-prototype - PASS

- 要求: UI parity gate 可以继续服务原型一致性，但客户就绪以 customer:playtest 为准。
- 修复方向: 保留 UI parity gate，不再把原型入口条件计入客户版本阻断项。
- 证据:
  - tools/check-client-ui.ts:176 "prototype scope panels are implemented",

### INFO runtime-screen-coverage-is-prototype-coverage - PASS

- 要求: 页面数量覆盖不能等价于功能完成度；原型页、parity 包装页和按钮审计比例只作为债务背景，不作为客户默认 runtime 的通过条件。
- 修复方向: 继续把原型债务放入 prototypeDebt；客户能否交付由默认入口、真实点击、状态变化、构建同步共同判定。
- 指标: mobilePrototypeScreenTupleCount=110, parityScreenFileCount=105, screenFileCount=105, parityScreenRatio=1, prototypeArchitectureNeedleCount=230, playerNavigationButtonCount=1103, playerControlButtonCount=13, runtimeImplementedNavigationCount=1085, runtimeImplementedControlCount=13
- 证据:
  - mobilePrototypeScreenTupleCount=110
  - parityScreenFileCount=105
  - playerNavigationButtonCount=1103
  - playerControlButtonCount=13
  - client/assets/script/game/mobile/mobilePrototypeData.ts:179 export const MOBILE_PROTOTYPE_SCREENS: readonly MobilePrototypeScreen[] = SCREEN_TUPLES.map(
  - client/assets/script/game/mobile/mobilePrototypeData.ts:194 buildScreenByKey(MOBILE_PROTOTYPE_SCREENS);
  - client/assets/script/game/mobile/mobilePrototypeData.ts:205 return Math.max(0, MOBILE_PROTOTYPE_SCREENS.findIndex((screen) => screen.key === key));

## 真人体验验收口径

- 玩家首次打开能走完登录、实名/游客、新手引导，并进入核心玩法，不出现内部原型说明。
- 至少一条核心循环能连续玩 3-5 分钟：进入熔炉/副本、选择策略、战斗推进、掉落、装备替换、背包变化、返回继续。
- 关键按钮必须有状态变化、失败反馈和可重复验证结果，不能只跳到另一个说明页。
- 商城、支付、社交、邮件、仓库、交易等暂不可交付的功能必须隐藏、降级或明确做成真实沙箱流程。
- UI parity、按钮覆盖、视觉差异检查可以继续保留，但只能证明原型一致性，不能代表客户可交付。

