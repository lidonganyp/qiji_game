# 用户端真人体验功能核查

生成时间: 2026-05-07T12:22:13.228Z

## 判定

**BLOCKED** - 当前用户端不能作为客户可体验游戏版本交付；4 项真人体验门禁未通过。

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
| 原型/评审文案隔离 | FAIL | prototypeCopyLeakCount=100 |
| 原型包装页不能算玩法实现 | FAIL | parityScreenFileCount=105, screenFileCount=105 |
| 按钮不是只做页面跳转 | FAIL | playerNavigationButtonCount=1103, playerControlButtonCount=13 |
| 页面覆盖不等于客户可玩 | FAIL | mobilePrototypeScreenTupleCount=110, parityScreenRatio=1 |

## 摘要

| 指标 | 数值 |
| --- | ---: |
| P0 阻断项 | 0 |
| P1 阻断项 | 4 |
| 失败项总数 | 4 |
| 可操作性失败项 | 4 |
| 真人交互覆盖步骤 | 12/12 |
| 默认入口为 M0 主循环 | yes |
| 原型入口显式参数隔离 | yes |
| 构建产物为 M0 默认入口 | yes |
| 已同步构建产物 | 2/2 |
| runtime 核心标记 | 15 |
| runtime 状态效果 case | 54 |
| mobilePrototypeData 页面元组 | 110 |
| screens TS 文件 | 105 |
| buildParityScreen 包装页 | 105 |
| 原型包装页占比 | 100.0% |
| 客户可见原型/评审文案命中 | 100 |
| 玩家导航按钮 | 1103 |
| 玩家控制按钮 | 13 |
| 已实现导航按钮 | 1085 |
| 已实现控制按钮 | 13 |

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
- 指标: checkedBuildOutputCount=2, currentBuildOutputCount=2, missingBuildOutputCount=0, staleBuildOutputCount=0, playableHomeEntryCount=2, stalePrototypeHomeEntryCount=0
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
  - client/build/wechatgame-debug/assets/main/index.js exists
  - ... 10 more

### P0 m0-runtime-core-loop - PASS

- 要求: 默认入口背后的 runtime 必须包含主界面、熔炉、结算和可验证状态变化。
- 修复方向: 补齐 M0ForgeRuntimePanel 与 GameRuntime 的主循环、状态效果和诊断标记，再开放客户体验。
- 指标: runtimeCoreMarkerCount=15, runtimeEffectCaseCount=54, missingPanelMarkerCount=0, missingStateMarkerCount=0
- 证据:
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:180 rt = new GameRuntime();
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:203 this.registerScreen("main", this.buildMain(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:204 this.registerScreen("forge", this.buildForge(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:205 this.registerScreen("result", this.buildResult(canvas));
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:221 this.goMain();
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:442 private goForge() {
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:450 private goResult() {
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:514 const effectMessage = this.rt.applyEffect(spec.effect);
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:524 const effectMessage = this.rt.applyEffect(action.effect);
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:539 recordStates(this.rt.diagnosticsState());
  - client/assets/script/game/forge/M0ForgeRuntimePanel.ts:545 goMain: () => this.goMain(),
  - client/assets/script/game/forge/M0ForgeRuntimeState.ts:38 export class GameRuntime {
  - ... 5 more

### P0 customer-playtest-real-interaction - PASS

- 要求: 客户体验门禁必须用移动端浏览器真实点击 Cocos canvas，并验证画面、状态和流程变化。
- 修复方向: 维护 tests/e2e/cocos-mobile-smoke.spec.ts 的客户路径，并用 npm run customer:playtest 生成 Playwright HTML/trace 证据。
- 指标: requiredCustomerStepCount=12, coveredCustomerStepCount=12, missingCustomerStepCount=0, hasMobileProject=true, hasCustomerPath=true, hasRealCanvasTouch=true, hasStateChangeAssertions=true, hasScreenshotDeltaAssertions=true, hasPrototypeScopeGuard=true, hasPassScreenshotAttachment=true
- 证据:
  - npm run customer:playtest runs Playwright mobile canvas flow before static readiness
  - tests/e2e/cocos-mobile-smoke.spec.ts:149 test("Cocos web build defaults to a playable M0 customer runtime", async ({ page }, testInfo) => {
  - tests/e2e/cocos-mobile-smoke.spec.ts:156 await page.goto("/index.html?customerE2e=1", { waitUntil: "domcontentloaded" });
  - tests/e2e/cocos-mobile-smoke.spec.ts:173 await tapCustomerStep(page, "enter forge from home", () => tapDesignPoint(page, 0, 74), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:178 await tapCustomerStep(page, "choose recommended forge blessing", () => tapDesignPoint(page, -175, -240), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:182 await tapCustomerStep(page, "confirm forge choice", () => tapDesignPoint(page, 175, -240), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:200 await tapCustomerStep(page, "return to home from forge result", () => tapDesignPoint(page, 175, -148), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:205 await tapCustomerStep(page, "open equipment feature", () => tapDesignPoint(page, -309, -590), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:209 await tapCustomerStep(page, "apply equipment recommendation", () => tapDesignPoint(page, 178, -308), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:210 stateChanges: ["equipment.recommendApplied", "equipment.armorEquipped", "equipment.power"],
  - tests/e2e/cocos-mobile-smoke.spec.ts:215 await tapCustomerStep(page, "return home from equipment", () => tapDesignPoint(page, 0, -590), {
  - tests/e2e/cocos-mobile-smoke.spec.ts:219 await tapCustomerStep(page, "open inventory feature", () => tapDesignPoint(page, -206, -590), {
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

### P1 customer-visible-prototype-copy - FAIL

- 要求: 客户默认路径不能出现原型、评审、录屏、页面清单等内部交付文字。
- 修复方向: 把 pageCatalog/Prototype Scope/评审说明等内部页面保留在原型回归路径，或替换为真实游戏任务与玩法入口。
- 证据:
  - client/assets/script/game/mobile/MobilePrototypeApp.ts:341 const panel = this.panel(parent, "Prototype Scope", 0, 226, 688, 130, P.panel, P.line, 8);
  - client/assets/script/game/mobile/MobilePrototypeApp.ts:342 this.label(panel, "Prototype Scope", centerFromLeft(-314, 230), 42, 230, 32, 24, P.gold, Label.HorizontalAlign.LEFT);
  - client/assets/script/game/mobile/mobilePrototypeData.ts:45 ["pageCatalog","PX-000","完整页面清单","P0","按模块汇总 100+ 原型页面，用于评审时核对页面覆盖、入口和跳转。",["进入页面","查看关键数据","完成确认或处理","写入状态记录","返回上一流程"],["默认","处理中","成功","失败","弱网/权限限制"]],
  - client/assets/script/game/mobile/mobilePrototypeData.ts:107 ["tide","UI-028","魔潮试炼","P1","P0阶段作为15-30秒可录屏原型，未通过素材和性能门禁前不接正式资产奖励。",["进入试录版","加载分包与低特效","自动清怪","触发技能三选一","生成录屏和评审数据"],["仅原型","低特效","分包加载","性能告警","灰度奖励关闭"]],
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:39 { id: "home#001", source: "home", sourceTitle: "玩家主界面", sourceRole: "player", index: 1, label: "页面清单 100+页面核对", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "pageCatalog", targetTitle: "完整页面清单", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:500 { id: "pageCatalog#000", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 0, label: "维护公告 UI-001A", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "maintenance", targetTitle: "维护公告", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:501 { id: "pageCatalog#001", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 1, label: "版本更新 UI-001B", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "versionUpdate", targetTitle: "版本更新", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:502 { id: "pageCatalog#002", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 2, label: "实名表单 UI-003A", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "realNameForm", targetTitle: "实名表单", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:503 { id: "pageCatalog#003", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 3, label: "未成年限制 UI-003B", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "minorLimit", targetTitle: "未成年限制提示", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:504 { id: "pageCatalog#004", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 4, label: "名称校验 UI-004A", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "nameCheck", targetTitle: "角色名称校验", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:505 { id: "pageCatalog#005", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 5, label: "引导奖励 UI-006A", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "guideReward", targetTitle: "新手引导奖励", targetRole: "player" },
  - client/assets/script/game/mobile/mobilePrototypeActions.generated.ts:506 { id: "pageCatalog#006", source: "pageCatalog", sourceTitle: "完整页面清单", sourceRole: "player", index: 6, label: "熔炉校验 UI-007A", kind: "navigation", area: "featureGrid", classes: "feature-button", implemented: true, adminOnly: false, notes: "runtime navigation is implemented by MobilePrototypeApp", target: "forgeEntryCheck", targetTitle: "熔炉进入校验", targetRole: "player" },
  - ... 4 more

### P1 parity-screen-runtime - FAIL

- 要求: 客户默认路径里的关键玩法页应由业务状态和玩家操作驱动，不能长期依赖 buildParityScreen。
- 修复方向: 继续把副本、装备、背包、商城、社交等深层页面替换成真实 runtime screen，保留 parity screen 只作原型对照。
- 指标: parityScreenFileCount=105, screenFileCount=105, parityScreenRatio=1
- 证据:
  - client/assets/script/game/screens/cosmetic/monthlyClaim.ts
  - client/assets/script/game/screens/cosmetic/outfitWardrobe.ts
  - client/assets/script/game/screens/cosmetic/titleSelect.ts
  - client/assets/script/game/screens/cosmetic/vipBenefitDetail.ts
  - client/assets/script/game/screens/dungeon/achievementDetail.ts
  - client/assets/script/game/screens/dungeon/boss.ts
  - client/assets/script/game/screens/dungeon/bossRank.ts
  - client/assets/script/game/screens/dungeon/bossReward.ts
  - client/assets/script/game/screens/dungeon/daily.ts
  - client/assets/script/game/screens/dungeon/dailyTaskDetail.ts
  - client/assets/script/game/screens/dungeon/dungeon.ts
  - client/assets/script/game/screens/dungeon/dungeonRun.ts
  - ... 8 more

### P1 navigation-counted-as-implementation - FAIL

- 要求: 按钮实现不能只按页面跳转算完成，关键按钮必须产生可验证的状态变化或服务端/领域行为。
- 修复方向: 为关键 CTA 建立动作契约：输入、前置条件、状态变更、失败反馈、持久化或服务端调用，并由自动化检查验证。
- 证据:
  - playerNavigationButtonCount=1103
  - playerControlButtonCount=13
  - runtimeImplementedNavigationCount=1085
  - docs/reports/mobile-button-action-audit.md:51 | login | 登录与角色创建 | 0 | 微信一键登录 | primary | navigation | compliance | 实名与防沉迷 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
  - docs/reports/mobile-button-action-audit.md:52 | login | 登录与角色创建 | 1 | 游客体验 | ghost | navigation | guide | 新手引导 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
  - docs/reports/mobile-button-action-audit.md:53 | login | 登录与角色创建 | 2 | 实名状态 | ghost | navigation | compliance | 实名与防沉迷 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
  - docs/reports/mobile-button-action-audit.md:54 | login | 登录与角色创建 | 3 | 选择 | minor | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
  - docs/reports/mobile-button-action-audit.md:55 | login | 登录与角色创建 | 4 | 选择 | minor | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |

### P1 existing-gate-rewards-prototype - PASS

- 要求: 客户就绪检查不能把原型入口当成通过条件。
- 修复方向: 保留 UI parity gate 作为原型一致性检查，新增并执行 customer:readiness 作为客户版本发布前置门槛。
- 证据:
  - tools/check-client-ui.ts:176 "prototype scope panels are implemented",

### P1 runtime-screen-coverage-is-prototype-coverage - FAIL

- 要求: 页面数量覆盖不能等价于功能完成度；需要按真人任务流验收。
- 修复方向: 把验收对象改成任务流：登录、创角、熔炉战斗、掉落、装备替换、背包处理、商城/支付沙箱、社交反馈。
- 证据:
  - mobilePrototypeScreenTupleCount=110
  - client/assets/script/game/mobile/mobilePrototypeData.ts:179 export const MOBILE_PROTOTYPE_SCREENS: readonly MobilePrototypeScreen[] = SCREEN_TUPLES.map(
  - client/assets/script/game/mobile/mobilePrototypeData.ts:194 buildScreenByKey(MOBILE_PROTOTYPE_SCREENS);
  - client/assets/script/game/mobile/mobilePrototypeData.ts:205 return Math.max(0, MOBILE_PROTOTYPE_SCREENS.findIndex((screen) => screen.key === key));

## 真人体验验收口径

- 玩家首次打开能走完登录、实名/游客、新手引导，并进入核心玩法，不出现内部原型说明。
- 至少一条核心循环能连续玩 3-5 分钟：进入熔炉/副本、选择策略、战斗推进、掉落、装备替换、背包变化、返回继续。
- 关键按钮必须有状态变化、失败反馈和可重复验证结果，不能只跳到另一个说明页。
- 商城、支付、社交、邮件、仓库、交易等暂不可交付的功能必须隐藏、降级或明确做成真实沙箱流程。
- UI parity、按钮覆盖、视觉差异检查可以继续保留，但只能证明原型一致性，不能代表客户可交付。

