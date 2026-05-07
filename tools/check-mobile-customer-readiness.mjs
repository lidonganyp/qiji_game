import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const reportDir = path.join(root, "docs", "reports");
const jsonReportPath = path.join(reportDir, "mobile-customer-readiness-audit.json");
const mdReportPath = path.join(reportDir, "mobile-customer-readiness-audit.md");

const paths = {
  main: path.join(root, "client", "assets", "script", "Main.ts"),
  clientUiCheck: path.join(root, "tools", "check-client-ui.ts"),
  mobileApp: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "mobile",
    "MobilePrototypeApp.ts",
  ),
  mobileData: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "mobile",
    "mobilePrototypeData.ts",
  ),
  generatedActions: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "mobile",
    "mobilePrototypeActions.generated.ts",
  ),
  runtimeState: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "forge",
    "M0ForgeRuntimeState.ts",
  ),
  runtimePanel: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "forge",
    "M0ForgeRuntimePanel.ts",
  ),
  coreScreens: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "screens",
    "_shared",
    "coreScreens.ts",
  ),
  featurePageSpecs: path.join(
    root,
    "client",
    "assets",
    "script",
    "game",
    "screens",
    "_shared",
    "featurePageSpecs.ts",
  ),
  webBuildMain: path.join(
    root,
    "client",
    "build",
    "web-desktop-debug",
    "assets",
    "main",
    "index.js",
  ),
  wechatBuildMain: path.join(
    root,
    "client",
    "build",
    "wechatgame-debug",
    "assets",
    "main",
    "index.js",
  ),
  screensDir: path.join(root, "client", "assets", "script", "game", "screens"),
  buttonAudit: path.join(reportDir, "mobile-button-action-audit.json"),
  mobileE2e: path.join(root, "tests", "e2e", "cocos-mobile-smoke.spec.ts"),
  playwrightConfig: path.join(root, "playwright.config.ts"),
};

const sources = Object.fromEntries(
  Object.entries(paths).map(([key, filePath]) => [
    key,
    fs.existsSync(filePath) && fs.statSync(filePath).isFile()
      ? fs.readFileSync(filePath, "utf8")
      : "",
  ]),
);

const screenFiles = listFiles(paths.screensDir).filter(
  (filePath) =>
    filePath.endsWith(".ts") &&
    !filePath.includes(`${path.sep}_shared${path.sep}`) &&
    !filePath.includes(`${path.sep}admin${path.sep}`),
);
const parityScreens = screenFiles
  .filter((filePath) => fs.readFileSync(filePath, "utf8").includes("buildParityScreen("))
  .map(toRepoPath)
  .sort();
const mobileScreenTuples = extractMobileScreenTuples(sources.mobileData);
const buttonAudit = readJson(paths.buttonAudit);
const prototypeCopyLeaks = findCustomerFacingPrototypeLeaks();
const prototypeArchitectureNeedles = findPrototypeArchitectureNeedles();
const mainEntrypoint = inspectMainEntrypoint(sources.main);
const buildEntrypoints = inspectBuildEntrypoints();
const runtimeCore = inspectM0RuntimeCore(sources.runtimePanel, sources.runtimeState);
const playtestEvidence = inspectPlaywrightPlaytest(sources.mobileE2e, sources.playwrightConfig);
const customerRuntimeScreens = inspectCustomerRuntimeScreens(
  sources.runtimePanel,
  sources.featurePageSpecs,
  sources.mobileE2e,
);
const prototypeDebt = {
  mobilePrototypeScreenTupleCount: mobileScreenTuples.length,
  parityScreenFileCount: parityScreens.length,
  screenFileCount: screenFiles.length,
  parityScreenRatio: ratio(parityScreens.length, screenFiles.length),
  prototypeArchitectureNeedleCount: prototypeArchitectureNeedles.length,
  playerNavigationButtonCount: buttonAudit?.summary?.playerNavigationButtonCount ?? null,
  playerControlButtonCount: buttonAudit?.summary?.playerControlButtonCount ?? null,
  runtimeImplementedNavigationCount: buttonAudit?.summary?.runtimeImplementedNavigationCount ?? null,
  runtimeImplementedControlCount: buttonAudit?.summary?.runtimeImplementedControlCount ?? null,
};

const findings = [
  finding({
    id: "entrypoint-customer-runtime",
    severity: "P0",
    failed: !mainEntrypoint.defaultCustomerRuntime,
    requirement: "用户端默认启动入口必须进入可玩的 M0 游戏主循环，而不是原型壳。",
    evidence: [
      ...mainEntrypoint.evidence,
    ],
    metrics: mainEntrypoint.metrics,
    fix: "Main.ts 默认挂载 M0ForgeRuntimePanel；MobilePrototypeApp 只能作为 e2e/prototype 参数下的回归入口。",
  }),
  finding({
    id: "build-output-customer-runtime",
    severity: "P0",
    failed: !buildEntrypoints.ok,
    requirement: "客户实际打开的 Cocos 构建产物必须同步到可玩的 M0 默认入口，不能只停留在源码改动。",
    evidence: buildEntrypoints.evidence,
    metrics: buildEntrypoints.metrics,
    fix: "重新构建 web-desktop-debug 与 wechatgame-debug，并确保构建包 Main.ts 模块默认 addComponent(M0ForgeRuntimePanel)，原型入口只在 e2e/prototype 参数下进入。",
  }),
  finding({
    id: "m0-runtime-core-loop",
    severity: "P0",
    failed: !runtimeCore.ok,
    requirement: "默认入口背后的 runtime 必须包含主界面、熔炉、结算和可验证状态变化。",
    evidence: runtimeCore.evidence,
    metrics: runtimeCore.metrics,
    fix: "补齐 M0ForgeRuntimePanel 与 GameRuntime 的主循环、状态效果和诊断标记，再开放客户体验。",
  }),
  finding({
    id: "customer-playtest-real-interaction",
    severity: "P0",
    failed: !playtestEvidence.ok,
    requirement: "客户体验门禁必须用移动端浏览器真实点击 Cocos canvas，并验证画面、状态和流程变化。",
    evidence: playtestEvidence.evidence,
    metrics: playtestEvidence.metrics,
    fix: "维护 tests/e2e/cocos-mobile-smoke.spec.ts 的客户路径，并用 npm run customer:playtest 生成 Playwright HTML/trace 证据。",
  }),
  finding({
    id: "prototype-fallback-gated",
    severity: "P1",
    failed: mainEntrypoint.hasPrototypeFallback && !mainEntrypoint.prototypeFallbackGated,
    requirement: "高保真原型只能通过显式 e2e/prototype 参数进入，不能成为客户默认入口。",
    evidence: mainEntrypoint.evidence,
    metrics: mainEntrypoint.metrics,
    fix: "把 MobilePrototypeApp 挂载包在显式参数判断内，并确保默认分支仍挂载 M0ForgeRuntimePanel。",
  }),
  finding({
    id: "customer-visible-prototype-copy",
    severity: "P1",
    failed: prototypeCopyLeaks.length > 0,
    requirement: "客户默认 M0 runtime 源码不能出现原型、评审、录屏、页面清单等内部交付文字。",
    evidence: prototypeCopyLeaks.slice(0, 16),
    metrics: {
      customerRuntimePrototypeCopyLeakCount: prototypeCopyLeaks.length,
    },
    fix: "只检查 Main.ts、M0 runtime 和默认客户 screen；MobilePrototypeApp 与 mobilePrototypeData 属于显式 prototype/e2e 回归路径，单独记为原型债务。",
  }),
  finding({
    id: "parity-screen-runtime",
    severity: "P1",
    failed: !customerRuntimeScreens.ok,
    requirement: "客户默认路径里的关键玩法页必须由 feature spec、GameRuntime effect 和 Playwright 状态断言驱动，不能靠 buildParityScreen 充数。",
    evidence: customerRuntimeScreens.evidence,
    metrics: customerRuntimeScreens.metrics,
    fix: "补齐 FEATURE_PAGE_SPECS、M0ForgeRuntimePanel 注册顺序和客户 Playwright 动作契约，确保装备、背包、副本、商城走真实 runtime screen。",
  }),
  finding({
    id: "navigation-counted-as-implementation",
    severity: "P1",
    failed:
      !playtestEvidence.metrics.hasRuntimeHitAreaTouch ||
      !playtestEvidence.metrics.hasStateChangeAssertions,
    requirement: "按钮实现不能只按页面跳转算完成，客户路径里的关键按钮必须由运行时命中区点击，并产生可验证状态变化。",
    evidence: [
      `hasRuntimeHitAreaTouch=${playtestEvidence.metrics.hasRuntimeHitAreaTouch}`,
      `hasNoCustomerDesignPointTaps=${playtestEvidence.metrics.hasNoCustomerDesignPointTaps}`,
      `hasStateChangeAssertions=${playtestEvidence.metrics.hasStateChangeAssertions}`,
      `coveredCustomerStepCount=${playtestEvidence.metrics.coveredCustomerStepCount}/${playtestEvidence.metrics.requiredCustomerStepCount}`,
      ...lineMatches("tests/e2e/cocos-mobile-smoke.spec.ts", sources.mobileE2e, [
        "tapCustomerButton(page",
        "stateChanges",
        "must change screen, selection, or runtime state",
      ]).slice(0, 8),
    ],
    metrics: {
      hasRuntimeHitAreaTouch: playtestEvidence.metrics.hasRuntimeHitAreaTouch,
      hasNoCustomerDesignPointTaps: playtestEvidence.metrics.hasNoCustomerDesignPointTaps,
      hasStateChangeAssertions: playtestEvidence.metrics.hasStateChangeAssertions,
    },
    fix: "客户 E2E 禁用固定坐标脚本，继续用 __qijiMobileRuntime.actionHitAreas 按当前可见按钮文字触屏点击并校验状态变化。",
  }),
  finding({
    id: "existing-gate-rewards-prototype",
    severity: "INFO",
    failed: false,
    requirement: "UI parity gate 可以继续服务原型一致性，但客户就绪以 customer:playtest 为准。",
    evidence: lineMatches("tools/check-client-ui.ts", sources.clientUiCheck, [
      "Main mounts isolated mobile prototype app",
      "prototype scope panels are implemented",
    ]),
    fix: "保留 UI parity gate，不再把原型入口条件计入客户版本阻断项。",
  }),
  finding({
    id: "runtime-screen-coverage-is-prototype-coverage",
    severity: "INFO",
    failed: false,
    requirement: "页面数量覆盖不能等价于功能完成度；原型页、parity 包装页和按钮审计比例只作为债务背景，不作为客户默认 runtime 的通过条件。",
    evidence: [
      `mobilePrototypeScreenTupleCount=${mobileScreenTuples.length}`,
      `parityScreenFileCount=${parityScreens.length}`,
      `playerNavigationButtonCount=${buttonAudit?.summary?.playerNavigationButtonCount ?? "unknown"}`,
      `playerControlButtonCount=${buttonAudit?.summary?.playerControlButtonCount ?? "unknown"}`,
      ...lineMatches("client/assets/script/game/mobile/mobilePrototypeData.ts", sources.mobileData, [
        "MOBILE_PROTOTYPE_SCREENS",
      ]).slice(0, 3),
    ],
    metrics: prototypeDebt,
    fix: "继续把原型债务放入 prototypeDebt；客户能否交付由默认入口、真实点击、状态变化、构建同步共同判定。",
  }),
];

const failedFindings = findings.filter((item) => item.status === "fail");
const p0Failures = failedFindings.filter((item) => item.severity === "P0");
const p1Failures = failedFindings.filter((item) => item.severity === "P1");
const actionabilityMatrix = buildActionabilityMatrix();
const status = failedFindings.length > 0 ? "blocked" : "ready";

const report = {
  generatedAt: new Date().toISOString(),
  status,
  verdict:
    status === "blocked"
      ? `当前用户端不能作为客户可体验游戏版本交付；${failedFindings.length} 项真人体验门禁未通过。`
      : "当前用户端未发现自动化阻断项，但仍需人工试玩确认体验质量。",
  gate: {
    command: "npm run customer:playtest",
    policy: "任何 P0/P1 失败项都以非 0 退出，不能把原型文案、页面跳转或静态数据算作可交付玩法。",
    playwrightReport: "tmp/playwright-report/index.html",
    playwrightResults: "tmp/playwright-results",
    readinessReports: [toRepoPath(jsonReportPath), toRepoPath(mdReportPath)],
  },
  playtestEvidence,
  actionabilityMatrix,
  summary: {
    p0FailureCount: p0Failures.length,
    p1FailureCount: p1Failures.length,
    failedFindingCount: failedFindings.length,
    actionabilityFailCount: actionabilityMatrix.filter((item) => item.status === "fail").length,
    playtestCoveredStepCount: playtestEvidence.metrics.coveredCustomerStepCount,
    playtestRequiredStepCount: playtestEvidence.metrics.requiredCustomerStepCount,
    defaultCustomerRuntime: mainEntrypoint.defaultCustomerRuntime,
    prototypeFallbackGated: mainEntrypoint.prototypeFallbackGated,
    buildOutputCustomerRuntime: buildEntrypoints.ok,
    buildOutputCurrentCount: buildEntrypoints.metrics.currentBuildOutputCount,
    buildOutputCheckedCount: buildEntrypoints.metrics.checkedBuildOutputCount,
    runtimeCoreMarkerCount: runtimeCore.metrics.runtimeCoreMarkerCount,
    runtimeEffectCaseCount: runtimeCore.metrics.runtimeEffectCaseCount,
    customerRuntimeScreenContractCount: customerRuntimeScreens.metrics.customerRuntimeScreenContractCount,
    customerRuntimeScreenContractPassCount: customerRuntimeScreens.metrics.customerRuntimeScreenContractPassCount,
    mobilePrototypeScreenTupleCount: mobileScreenTuples.length,
    screenFileCount: screenFiles.length,
    parityScreenFileCount: parityScreens.length,
    parityScreenRatio: ratio(parityScreens.length, screenFiles.length),
    prototypeCopyLeakCount: prototypeCopyLeaks.length,
    prototypeArchitectureNeedleCount: prototypeArchitectureNeedles.length,
    playerNavigationButtonCount: buttonAudit?.summary?.playerNavigationButtonCount ?? null,
    playerControlButtonCount: buttonAudit?.summary?.playerControlButtonCount ?? null,
    runtimeImplementedNavigationCount: buttonAudit?.summary?.runtimeImplementedNavigationCount ?? null,
    runtimeImplementedControlCount: buttonAudit?.summary?.runtimeImplementedControlCount ?? null,
  },
  findings,
  prototypeDebt,
  prototypeArchitectureNeedles: prototypeArchitectureNeedles.slice(0, 50),
};

fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(jsonReportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
fs.writeFileSync(mdReportPath, renderMarkdown(report), "utf8");

console.log(
  JSON.stringify(
    {
      status: report.status,
      verdict: report.verdict,
      summary: report.summary,
      reports: [toRepoPath(jsonReportPath), toRepoPath(mdReportPath)],
    },
    null,
    2,
  ),
);

if (report.status !== "ready") process.exit(1);

function finding({ id, severity, failed, requirement, evidence, metrics = {}, fix }) {
  return {
    id,
    severity,
    status: failed ? "fail" : "pass",
    requirement,
    evidence: evidence.filter(Boolean),
    metrics,
    fix,
  };
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

function readJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function readOptional(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
}

function extractMobileScreenTuples(source) {
  const stringPattern = '"(?:\\\\.|[^"\\\\])*"';
  const tupleRegex = new RegExp(
    `^\\s*\\[(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*(${stringPattern}),\\s*\\[([^\\]]*)\\],\\s*\\[([^\\]]*)\\]\\],?`,
    "gm",
  );
  return Array.from(source.matchAll(tupleRegex)).map((match) => ({
    key: JSON.parse(match[1]),
    id: JSON.parse(match[2]),
    title: JSON.parse(match[3]),
  }));
}

function findCustomerFacingPrototypeLeaks() {
  const leakTerms = [
    "Prototype Scope",
    "完整页面清单",
    "页面清单",
    "100+ 原型页面",
    "100+页面核对",
    "用于评审",
    "评审",
    "录屏原型",
    "P0阶段作为15-30秒可录屏原型",
    "原型矩阵",
    "原型节点",
  ];
  const scanTargets = [
    ["client/assets/script/Main.ts", sources.main],
    ["client/assets/script/game/forge/M0ForgeRuntimePanel.ts", sources.runtimePanel],
    ["client/assets/script/game/forge/M0ForgeRuntimeState.ts", sources.runtimeState],
    ["client/assets/script/game/screens/_shared/coreScreens.ts", sources.coreScreens],
    ["client/assets/script/game/screens/_shared/featurePageSpecs.ts", sources.featurePageSpecs],
    [
      "client/assets/script/game/screens/_shared/runtimeFlowSpecs.ts",
      readOptional(path.join(paths.screensDir, "_shared", "runtimeFlowSpecs.ts")),
    ],
  ];
  return scanTargets.flatMap(([repoPath, source]) => lineMatches(repoPath, source, leakTerms));
}

function findPrototypeArchitectureNeedles() {
  const terms = ["MobilePrototypeApp", "mobilePrototypeData", "buildParityScreen", "parityScreen"];
  const targets = [
    ["client/assets/script/Main.ts", sources.main],
    ["tools/check-client-ui.ts", sources.clientUiCheck],
    ["client/assets/script/game/mobile/MobilePrototypeApp.ts", sources.mobileApp],
    ...screenFiles.map((filePath) => [toRepoPath(filePath), fs.readFileSync(filePath, "utf8")]),
  ];
  return targets.flatMap(([repoPath, source]) => lineMatches(repoPath, source, terms));
}

function inspectMainEntrypoint(source) {
  const hasCustomerRuntimeImport = source.includes("./game/forge/M0ForgeRuntimePanel");
  const hasCustomerRuntimeMount = source.includes("this.node.addComponent(M0ForgeRuntimePanel)");
  const hasPrototypeFallback = source.includes("this.node.addComponent(MobilePrototypeApp)");
  const hasExplicitPrototypeGate =
    source.includes("shouldUseMobilePrototypeApp()") &&
    source.includes('search.includes("e2e=1")') &&
    source.includes('search.includes("prototype=1")');
  const prototypeFallbackGated =
    !hasPrototypeFallback ||
    /if\s*\(\s*shouldUseMobilePrototypeApp\(\)\s*\)\s*\{[\s\S]*?this\.node\.addComponent\(MobilePrototypeApp\);[\s\S]*?return;[\s\S]*?\}\s*this\.node\.addComponent\(M0ForgeRuntimePanel\);/.test(
      source,
    );
  const defaultCustomerRuntime =
    hasCustomerRuntimeImport &&
    hasCustomerRuntimeMount &&
    hasExplicitPrototypeGate &&
    prototypeFallbackGated;

  return {
    defaultCustomerRuntime,
    hasPrototypeFallback,
    prototypeFallbackGated,
    metrics: {
      hasCustomerRuntimeImport,
      hasCustomerRuntimeMount,
      hasPrototypeFallback,
      hasExplicitPrototypeGate,
      prototypeFallbackGated,
    },
    evidence: lineMatches("client/assets/script/Main.ts", source, [
      "M0ForgeRuntimePanel",
      "MobilePrototypeApp",
      "shouldUseMobilePrototypeApp",
      "e2e=1",
      "prototype=1",
    ]),
  };
}

function inspectBuildEntrypoints() {
  const outputs = [
    ["web-desktop-debug", paths.webBuildMain, sources.webBuildMain],
    ["wechatgame-debug", paths.wechatBuildMain, sources.wechatBuildMain],
  ];
  const results = outputs.map(([name, filePath, source]) => {
    const moduleSource = extractMainModule(source);
    const exists = Boolean(source);
    const hasMainModule = Boolean(moduleSource);
    const hasCustomerRuntimeReference = moduleSource.includes("M0ForgeRuntimePanel");
    const hasCustomerRuntimeMount = moduleSource.includes("addComponent(M0ForgeRuntimePanel)");
    const hasPrototypeFallback = moduleSource.includes("addComponent(MobilePrototypeApp)");
    const hasExplicitPrototypeGate =
      moduleSource.includes("shouldUseMobilePrototypeApp") &&
      moduleSource.includes("e2e=1") &&
      moduleSource.includes("prototype=1");
    const prototypeFallbackGated =
      /if\s*\(\s*shouldUseMobilePrototypeApp\(\)\s*\)\s*\{[\s\S]*?addComponent\(MobilePrototypeApp\)[\s\S]*?return;?[\s\S]*?\}[\s\S]*?addComponent\(M0ForgeRuntimePanel\)/.test(
        moduleSource,
      );
    const hasPlayableHomeEntry = hasPlayableDefaultHomeEntry(source);
    const hasStalePrototypeHomeEntry = hasPrototypeDefaultHomeEntry(source);
    const hasCustomerRuntimeDiagnostics =
      source.includes("customerE2e=1") &&
      source.includes("activeScreenNode") &&
      source.includes("visibleRuntimeActionCount");
    const ok =
      exists &&
      hasMainModule &&
      hasCustomerRuntimeReference &&
      hasCustomerRuntimeMount &&
      hasPrototypeFallback &&
      hasExplicitPrototypeGate &&
      prototypeFallbackGated &&
      hasPlayableHomeEntry &&
      hasCustomerRuntimeDiagnostics &&
      !hasStalePrototypeHomeEntry;

    return {
      name,
      filePath,
      ok,
      exists,
      hasMainModule,
      hasCustomerRuntimeReference,
      hasCustomerRuntimeMount,
      hasPrototypeFallback,
      hasExplicitPrototypeGate,
      prototypeFallbackGated,
      hasPlayableHomeEntry,
      hasStalePrototypeHomeEntry,
      hasCustomerRuntimeDiagnostics,
      evidence: [
        `${toRepoPath(filePath)} ${exists ? "exists" : "missing"}`,
        ...lineMatches(toRepoPath(filePath), moduleSource, [
          "System.register",
          "M0ForgeRuntimePanel",
          "MobilePrototypeApp",
          "shouldUseMobilePrototypeApp",
          "e2e=1",
          "prototype=1",
          "addComponent",
        ]).slice(0, 10),
        ...lineMatches(toRepoPath(filePath), source, [
          'buildFeatureButton(host, entryPanel, -172, 42, "铁匠订单"',
          'buildFeatureButton(host, entryPanel, -172, 42, "页面清单"',
          '"铁匠订单", "可交付委托", "smith"',
          '"页面清单", "100+页面核对", "pageCatalog"',
          "customerE2e=1",
          "activeScreenNode",
          "visibleRuntimeActionCount",
        ]).slice(0, 8),
        ...(!ok
          ? [
              `${name}: hasMainModule=${hasMainModule}, hasCustomerRuntimeMount=${hasCustomerRuntimeMount}, hasExplicitPrototypeGate=${hasExplicitPrototypeGate}, prototypeFallbackGated=${prototypeFallbackGated}, hasPlayableHomeEntry=${hasPlayableHomeEntry}, hasCustomerRuntimeDiagnostics=${hasCustomerRuntimeDiagnostics}, hasStalePrototypeHomeEntry=${hasStalePrototypeHomeEntry}`,
            ]
          : []),
      ],
    };
  });
  const ok = results.every((result) => result.ok);

  return {
    ok,
    metrics: {
      checkedBuildOutputCount: results.length,
      currentBuildOutputCount: results.filter((result) => result.ok).length,
      missingBuildOutputCount: results.filter((result) => !result.exists).length,
      staleBuildOutputCount: results.filter((result) => result.exists && !result.ok).length,
      playableHomeEntryCount: results.filter((result) => result.hasPlayableHomeEntry).length,
      customerRuntimeDiagnosticsCount: results.filter(
        (result) => result.hasCustomerRuntimeDiagnostics,
      ).length,
      stalePrototypeHomeEntryCount: results.filter((result) => result.hasStalePrototypeHomeEntry)
        .length,
    },
    evidence: results.flatMap((result) => result.evidence),
  };
}

function hasPlayableDefaultHomeEntry(source) {
  return /buildFeatureButton\(host,\s*entryPanel,\s*-172,\s*42,\s*"铁匠订单",\s*"可交付委托",\s*"smith"/.test(
    source,
  );
}

function hasPrototypeDefaultHomeEntry(source) {
  return /buildFeatureButton\(host,\s*entryPanel,\s*-172,\s*42,\s*"页面清单",\s*"100\+页面核对",\s*"pageCatalog"/.test(
    source,
  );
}

function extractMainModule(source) {
  if (!source) return "";
  const marker = 'System.register("chunks:///_virtual/Main.ts"';
  const start = source.indexOf(marker);
  if (start < 0) return "";
  const next = source.indexOf('\nSystem.register("chunks:///_virtual/', start + marker.length);
  return source.slice(start, next > start ? next : undefined);
}

function inspectM0RuntimeCore(panelSource, stateSource) {
  const panelMarkers = [
    "new GameRuntime()",
    'this.registerScreen("main"',
    'this.registerScreen("forge"',
    'this.registerScreen("result"',
    "this.goMain()",
    "private goForge()",
    "private goResult()",
    "this.rt.applyEffect",
    "recordStates(this.rt.diagnosticsState())",
  ];
  const stateMarkers = [
    "export class GameRuntime",
    "diagnosticsState()",
    "applyEffect(effect: string)",
    'case "dungeon.start"',
    'case "refine.result"',
    'case "shop.pay"',
  ];
  const missingPanelMarkers = panelMarkers.filter((marker) => !panelSource.includes(marker));
  const missingStateMarkers = stateMarkers.filter((marker) => !stateSource.includes(marker));
  const runtimeEffectCaseCount = Array.from(stateSource.matchAll(/case "[^"]+": return this\./g)).length;
  const runtimeCoreMarkerCount = panelMarkers.length + stateMarkers.length - missingPanelMarkers.length - missingStateMarkers.length;
  const ok =
    missingPanelMarkers.length === 0 &&
    missingStateMarkers.length === 0 &&
    runtimeEffectCaseCount >= 20;

  return {
    ok,
    metrics: {
      runtimeCoreMarkerCount,
      runtimeEffectCaseCount,
      missingPanelMarkerCount: missingPanelMarkers.length,
      missingStateMarkerCount: missingStateMarkers.length,
    },
    evidence: [
      ...lineMatches("client/assets/script/game/forge/M0ForgeRuntimePanel.ts", panelSource, [
        "new GameRuntime()",
        'this.registerScreen("main"',
        'this.registerScreen("forge"',
        'this.registerScreen("result"',
        "this.goMain()",
        "private goForge()",
        "private goResult()",
        "this.rt.applyEffect",
        "recordStates(this.rt.diagnosticsState())",
      ]).slice(0, 12),
      ...lineMatches("client/assets/script/game/forge/M0ForgeRuntimeState.ts", stateSource, [
        "export class GameRuntime",
        "diagnosticsState()",
        "applyEffect(effect: string)",
        'case "dungeon.start"',
        'case "refine.result"',
        'case "shop.pay"',
      ]).slice(0, 12),
      ...missingPanelMarkers.map((marker) => `missing panel marker: ${marker}`),
      ...missingStateMarkers.map((marker) => `missing state marker: ${marker}`),
    ],
  };
}

function inspectCustomerRuntimeScreens(panelSource, featureSpecsSource, specSource) {
  const contracts = [
    { key: "equipment", label: "推荐替换", effect: "equipment.recommend", step: "apply equipment recommendation" },
    { key: "inventory", label: "使用", effect: "inventory.useOil", step: "use blessing oil from inventory" },
    { key: "dungeon", label: "进入副本", effect: "dungeon.start", step: "start dungeon and grant rewards" },
    { key: "shop", label: "模拟支付", effect: "shop.pay", step: "simulate customer payment delivery" },
  ];
  const hasFeatureRegistration =
    panelSource.includes("this.createFeaturePages().forEach") &&
    panelSource.includes("this.registerScreen(spec.key, buildFeaturePage(this, canvas, spec))");
  const hasAliasBeforeParity =
    panelSource.indexOf("this.registerPrototypeAliases()") > 0 &&
    panelSource.indexOf("this.registerPrototypeAliases()") < panelSource.indexOf("this.registerPrototypeParityScreens(canvas)");
  const checks = contracts.map((contract) => {
    const hasSpecKey = featureSpecsSource.includes(`key: "${contract.key}"`);
    const hasSpecLabel = featureSpecsSource.includes(`text: "${contract.label}"`);
    const hasSpecEffect = featureSpecsSource.includes(`effect: "${contract.effect}"`);
    const hasPlaytestStep = specSource.includes(contract.step);
    const hasPlaytestButton = specSource.includes(`tapCustomerButton(page, "${contract.label}")`);
    const ok =
      hasFeatureRegistration &&
      hasAliasBeforeParity &&
      hasSpecKey &&
      hasSpecLabel &&
      hasSpecEffect &&
      hasPlaytestStep &&
      hasPlaytestButton;
    return { ...contract, ok, hasSpecKey, hasSpecLabel, hasSpecEffect, hasPlaytestStep, hasPlaytestButton };
  });
  const ok = checks.every((check) => check.ok);

  return {
    ok,
    metrics: {
      customerRuntimeScreenContractCount: checks.length,
      customerRuntimeScreenContractPassCount: checks.filter((check) => check.ok).length,
      hasFeatureRegistration,
      hasAliasBeforeParity,
    },
    evidence: [
      `hasFeatureRegistration=${hasFeatureRegistration}`,
      `hasAliasBeforeParity=${hasAliasBeforeParity}`,
      ...checks.map(
        (check) =>
          `${check.key}: ok=${check.ok}, label=${check.hasSpecLabel}, effect=${check.hasSpecEffect}, playtestStep=${check.hasPlaytestStep}, runtimeButtonTap=${check.hasPlaytestButton}`,
      ),
      ...lineMatches("client/assets/script/game/screens/_shared/featurePageSpecs.ts", featureSpecsSource, [
        "推荐替换",
        "inventory.useOil",
        "进入副本",
        "shop.pay",
      ]).slice(0, 10),
    ],
  };
}

function inspectPlaywrightPlaytest(specSource, configSource) {
  const customerTestBlock = testBlock(
    specSource,
    'test("Cocos web build defaults to a playable M0 customer runtime"',
  );
  const requiredCustomerSteps = [
    "enter forge from home",
    "choose recommended forge blessing",
    "confirm forge choice",
    "return to home from forge result",
    "open equipment feature",
    "apply equipment recommendation",
    "open inventory feature",
    "use blessing oil from inventory",
    "open dungeon feature",
    "start dungeon and grant rewards",
    "open shop feature",
    "simulate customer payment delivery",
  ];
  const requiredCustomerButtonLabels = [
    "进入熔炉",
    "选择推荐路线",
    "确认选择",
    "返回大厅",
    "装备",
    "推荐替换",
    "背包",
    "使用",
    "副本",
    "进入副本",
    "商城",
    "模拟支付",
  ];
  const coveredCustomerSteps = requiredCustomerSteps.filter((label) => specSource.includes(label));
  const coveredCustomerButtonLabels = requiredCustomerButtonLabels.filter((label) =>
    customerTestBlock.includes(`tapCustomerButton(page, "${label}")`),
  );
  const hasSpec = Boolean(specSource);
  const hasMobileProject = configSource.includes('devices["Pixel 7"]') && configSource.includes("mobile-chromium");
  const hasCustomerPath = specSource.includes("/index.html?customerE2e=1");
  const hasRuntimeHitAreaTouch =
    specSource.includes("actionHitAreas") &&
    specSource.includes("findRuntimeAction") &&
    specSource.includes("tapCustomerButton(page");
  const hasNoCustomerDesignPointTaps = !customerTestBlock.includes("tapDesignPoint(");
  const hasRealCanvasTouch =
    specSource.includes("page.touchscreen.tap") && hasRuntimeHitAreaTouch && hasNoCustomerDesignPointTaps;
  const hasStateChangeAssertions =
    specSource.includes("stateChanges") && specSource.includes(".not.toBe(before.state[key])");
  const hasScreenshotDeltaAssertions =
    specSource.includes("screenshotDelta") && specSource.includes("must visibly change the rendered canvas");
  const hasPrototypeScopeGuard =
    specSource.includes("customer runtime must not expose prototype scope") &&
    specSource.includes("prototypeScope).toBeUndefined()");
  const hasPassScreenshotAttachment = specSource.includes('testInfo.attach("mobile-customer-m0-runtime"');
  const ok =
    hasSpec &&
    hasMobileProject &&
    hasCustomerPath &&
    hasRealCanvasTouch &&
    hasStateChangeAssertions &&
    hasScreenshotDeltaAssertions &&
    hasPrototypeScopeGuard &&
    hasPassScreenshotAttachment &&
    coveredCustomerSteps.length === requiredCustomerSteps.length &&
    coveredCustomerButtonLabels.length === requiredCustomerButtonLabels.length;

  return {
    ok,
    command: "npm run customer:playtest",
    spec: "tests/e2e/cocos-mobile-smoke.spec.ts",
    config: "playwright.config.ts",
    device: hasMobileProject ? "mobile-chromium / Pixel 7 / 393x852" : "missing mobile project",
    artifacts: ["tmp/playwright-report/index.html", "tmp/playwright-results"],
    requiredCustomerSteps,
    coveredCustomerSteps,
    metrics: {
      requiredCustomerStepCount: requiredCustomerSteps.length,
      coveredCustomerStepCount: coveredCustomerSteps.length,
      missingCustomerStepCount: requiredCustomerSteps.length - coveredCustomerSteps.length,
      requiredCustomerButtonLabelCount: requiredCustomerButtonLabels.length,
      coveredCustomerButtonLabelCount: coveredCustomerButtonLabels.length,
      missingCustomerButtonLabelCount:
        requiredCustomerButtonLabels.length - coveredCustomerButtonLabels.length,
      hasMobileProject,
      hasCustomerPath,
      hasRealCanvasTouch,
      hasRuntimeHitAreaTouch,
      hasNoCustomerDesignPointTaps,
      hasStateChangeAssertions,
      hasScreenshotDeltaAssertions,
      hasPrototypeScopeGuard,
      hasPassScreenshotAttachment,
    },
    evidence: [
      "npm run customer:playtest runs Playwright mobile canvas flow before static readiness",
      ...lineMatches("tests/e2e/cocos-mobile-smoke.spec.ts", specSource, [
        "Cocos web build defaults to a playable M0 customer runtime",
        "/index.html?customerE2e=1",
        "page.touchscreen.tap",
        "tapCustomerButton(page",
        "findRuntimeAction",
        "stateChanges",
        "must visibly change the rendered canvas",
        'testInfo.attach("mobile-customer-m0-runtime"',
      ]).slice(0, 12),
      ...lineMatches("playwright.config.ts", configSource, [
        "mobile-chromium",
        'devices["Pixel 7"]',
        "tmp/playwright-report",
        "tmp/playwright-results",
      ]),
      ...requiredCustomerSteps
        .filter((label) => !coveredCustomerSteps.includes(label))
        .map((label) => `missing customer step: ${label}`),
      ...requiredCustomerButtonLabels
        .filter((label) => !coveredCustomerButtonLabels.includes(label))
        .map((label) => `missing customer runtime button tap: ${label}`),
    ],
  };
}

function testBlock(source, startNeedle) {
  const start = source.indexOf(startNeedle);
  if (start < 0) return "";
  const next = source.indexOf("\ntest(", start + startNeedle.length);
  const helperStart = source.indexOf("\nasync function", start + startNeedle.length);
  const endCandidates = [next, helperStart].filter((index) => index > start);
  const end = endCandidates.length ? Math.min(...endCandidates) : source.length;
  return source.slice(start, end);
}

function buildActionabilityMatrix() {
  const navigationCount = Number(buttonAudit?.summary?.playerNavigationButtonCount ?? 0);
  const controlCount = Number(buttonAudit?.summary?.playerControlButtonCount ?? 0);
  return [
    {
      area: "默认启动进入客户 runtime",
      status: mainEntrypoint.defaultCustomerRuntime && buildEntrypoints.ok ? "pass" : "fail",
      evidence: `sourceDefault=${mainEntrypoint.defaultCustomerRuntime}, buildDefault=${buildEntrypoints.ok}`,
    },
    {
      area: "移动端真实点击主循环",
      status: playtestEvidence.ok ? "pass" : "fail",
      evidence: `${playtestEvidence.command}; steps=${playtestEvidence.metrics.coveredCustomerStepCount}/${playtestEvidence.metrics.requiredCustomerStepCount}`,
    },
    {
      area: "熔炉选择与结算",
      status: hasCoveredPlaytestSteps([
        "enter forge from home",
        "choose recommended forge blessing",
        "confirm forge choice",
      ])
        ? "pass"
        : "fail",
      evidence: "Playwright verifies screen, selectedId, actions, screenshot delta",
    },
    {
      area: "装备/背包/副本/商城状态变化",
      status: hasCoveredPlaytestSteps([
        "apply equipment recommendation",
        "use blessing oil from inventory",
        "start dungeon and grant rewards",
        "simulate customer payment delivery",
      ])
        ? "pass"
        : "fail",
      evidence: "Playwright verifies runtime state mutations and visible canvas deltas",
    },
    {
      area: "原型/评审文案隔离",
      status: prototypeCopyLeaks.length === 0 ? "pass" : "fail",
      evidence: `customerRuntimePrototypeCopyLeakCount=${prototypeCopyLeaks.length}`,
    },
    {
      area: "原型包装页不能算玩法实现",
      status: customerRuntimeScreens.ok ? "pass" : "fail",
      evidence: `customerRuntimeScreenContracts=${customerRuntimeScreens.metrics.customerRuntimeScreenContractPassCount}/${customerRuntimeScreens.metrics.customerRuntimeScreenContractCount}, prototypeDebtParityFiles=${parityScreens.length}`,
    },
    {
      area: "按钮不是只做页面跳转",
      status:
        playtestEvidence.metrics.hasRuntimeHitAreaTouch &&
        playtestEvidence.metrics.hasStateChangeAssertions
          ? "pass"
          : "fail",
      evidence: `runtimeHitAreaTouch=${playtestEvidence.metrics.hasRuntimeHitAreaTouch}, stateAssertions=${playtestEvidence.metrics.hasStateChangeAssertions}, prototypeDebtNavigation=${navigationCount}, prototypeDebtControl=${controlCount}`,
    },
    {
      area: "页面覆盖不等于客户可玩",
      status: playtestEvidence.ok ? "pass" : "fail",
      evidence: `customerPlaytest=${playtestEvidence.ok}, prototypeScreenTupleCount=${mobileScreenTuples.length}, parityScreenRatio=${ratio(parityScreens.length, screenFiles.length)}`,
    },
  ];
}

function hasCoveredPlaytestSteps(labels) {
  return labels.every((label) => playtestEvidence.coveredCustomerSteps.includes(label));
}

function lineMatches(repoPath, source, needles) {
  if (!source) return [];
  const loweredNeedles = needles.map((needle) => needle.toLowerCase());
  return source
    .split(/\r?\n/)
    .flatMap((line, index) => {
      const loweredLine = line.toLowerCase();
      const matched = loweredNeedles.some((needle) => loweredLine.includes(needle));
      return matched ? [`${repoPath}:${index + 1} ${line.trim()}`] : [];
    });
}

function ratio(part, total) {
  if (!total) return 0;
  return Number((part / total).toFixed(3));
}

function toRepoPath(filePath) {
  return path.relative(root, filePath).replaceAll(path.sep, "/");
}

function mdCell(value) {
  return String(value ?? "")
    .replace(/\r?\n/g, "<br>")
    .replace(/\|/g, "\\|");
}

function renderMarkdown(reportData) {
  const lines = [
    "# 用户端真人体验功能核查",
    "",
    `生成时间: ${reportData.generatedAt}`,
    "",
    `## 判定`,
    "",
    `**${reportData.status.toUpperCase()}** - ${reportData.verdict}`,
    "",
    "这份报告检查的是客户打开后是否像一款可体验的游戏，而不是页面数量、原型还原度或按钮跳转覆盖率。",
    "",
    "## 门禁命令",
    "",
    `- 一键真人体验核查: \`${reportData.gate.command}\``,
    `- Playwright 报告: \`${reportData.gate.playwrightReport}\``,
    `- Playwright 结果目录: \`${reportData.gate.playwrightResults}\``,
    `- 退出策略: ${reportData.gate.policy}`,
    "",
    "## 真人交互证据",
    "",
    `- Playwright spec: \`${reportData.playtestEvidence.spec}\``,
    `- Playwright config: \`${reportData.playtestEvidence.config}\``,
    `- 设备/浏览器: ${reportData.playtestEvidence.device}`,
    `- 覆盖步骤: ${reportData.playtestEvidence.metrics.coveredCustomerStepCount}/${reportData.playtestEvidence.metrics.requiredCustomerStepCount}`,
    `- 真实 canvas 点击: ${reportData.playtestEvidence.metrics.hasRealCanvasTouch ? "yes" : "no"}`,
    `- 运行时按钮命中区点击: ${reportData.playtestEvidence.metrics.hasRuntimeHitAreaTouch ? "yes" : "no"}`,
    `- 客户路径固定坐标点击: ${reportData.playtestEvidence.metrics.hasNoCustomerDesignPointTaps ? "no" : "yes"}`,
    `- 状态变化断言: ${reportData.playtestEvidence.metrics.hasStateChangeAssertions ? "yes" : "no"}`,
    `- 画面差异断言: ${reportData.playtestEvidence.metrics.hasScreenshotDeltaAssertions ? "yes" : "no"}`,
    `- 通过截图附件: ${reportData.playtestEvidence.metrics.hasPassScreenshotAttachment ? "yes" : "no"}`,
    "",
    "## 可操作性矩阵",
    "",
    "| 体验面 | 判定 | 自动化/静态证据 |",
    "| --- | --- | --- |",
    ...reportData.actionabilityMatrix.map(
      (item) => `| ${item.area} | ${item.status.toUpperCase()} | ${mdCell(item.evidence)} |`,
    ),
    "",
    "## 摘要",
    "",
    "| 指标 | 数值 |",
    "| --- | ---: |",
    `| P0 阻断项 | ${reportData.summary.p0FailureCount} |`,
    `| P1 阻断项 | ${reportData.summary.p1FailureCount} |`,
    `| 失败项总数 | ${reportData.summary.failedFindingCount} |`,
    `| 可操作性失败项 | ${reportData.summary.actionabilityFailCount} |`,
    `| 真人交互覆盖步骤 | ${reportData.summary.playtestCoveredStepCount}/${reportData.summary.playtestRequiredStepCount} |`,
    `| 默认入口为 M0 主循环 | ${reportData.summary.defaultCustomerRuntime ? "yes" : "no"} |`,
    `| 原型入口显式参数隔离 | ${reportData.summary.prototypeFallbackGated ? "yes" : "no"} |`,
    `| 构建产物为 M0 默认入口 | ${reportData.summary.buildOutputCustomerRuntime ? "yes" : "no"} |`,
    `| 已同步构建产物 | ${reportData.summary.buildOutputCurrentCount}/${reportData.summary.buildOutputCheckedCount} |`,
    `| runtime 核心标记 | ${reportData.summary.runtimeCoreMarkerCount} |`,
    `| runtime 状态效果 case | ${reportData.summary.runtimeEffectCaseCount} |`,
    `| 客户玩法页契约 | ${reportData.summary.customerRuntimeScreenContractPassCount}/${reportData.summary.customerRuntimeScreenContractCount} |`,
    `| mobilePrototypeData 页面元组 | ${reportData.summary.mobilePrototypeScreenTupleCount} |`,
    `| screens TS 文件 | ${reportData.summary.screenFileCount} |`,
    `| buildParityScreen 包装页 | ${reportData.summary.parityScreenFileCount} |`,
    `| 原型包装页占比 | ${(reportData.summary.parityScreenRatio * 100).toFixed(1)}% |`,
    `| 客户可见原型/评审文案命中 | ${reportData.summary.prototypeCopyLeakCount} |`,
    `| 玩家导航按钮 | ${reportData.summary.playerNavigationButtonCount ?? "unknown"} |`,
    `| 玩家控制按钮 | ${reportData.summary.playerControlButtonCount ?? "unknown"} |`,
    `| 已实现导航按钮 | ${reportData.summary.runtimeImplementedNavigationCount ?? "unknown"} |`,
    `| 已实现控制按钮 | ${reportData.summary.runtimeImplementedControlCount ?? "unknown"} |`,
    "",
    "## 原型债务背景",
    "",
    "以下指标说明原型回归和历史 parity 包装页仍然存在；它们不再冒充客户玩法，也不在默认 M0 runtime 路径上直接判定失败。",
    "",
    "| 指标 | 数值 |",
    "| --- | ---: |",
    `| 原型页面元组 | ${reportData.prototypeDebt.mobilePrototypeScreenTupleCount} |`,
    `| parity screen 文件 | ${reportData.prototypeDebt.parityScreenFileCount}/${reportData.prototypeDebt.screenFileCount} |`,
    `| parity screen 占比 | ${(reportData.prototypeDebt.parityScreenRatio * 100).toFixed(1)}% |`,
    `| 原型架构引用 | ${reportData.prototypeDebt.prototypeArchitectureNeedleCount} |`,
    `| 原型按钮审计-导航 | ${reportData.prototypeDebt.playerNavigationButtonCount ?? "unknown"} |`,
    `| 原型按钮审计-控制 | ${reportData.prototypeDebt.playerControlButtonCount ?? "unknown"} |`,
    "",
    "## 阻断与风险",
    "",
  ];

  for (const item of reportData.findings) {
    lines.push(`### ${item.severity} ${item.id} - ${item.status.toUpperCase()}`);
    lines.push("");
    lines.push(`- 要求: ${item.requirement}`);
    lines.push(`- 修复方向: ${item.fix}`);
    const metricEntries = Object.entries(item.metrics ?? {});
    if (metricEntries.length > 0) {
      lines.push(`- 指标: ${metricEntries.map(([key, value]) => `${key}=${value}`).join(", ")}`);
    }
    if (item.evidence.length > 0) {
      lines.push("- 证据:");
      for (const evidence of item.evidence.slice(0, 12)) {
        lines.push(`  - ${evidence}`);
      }
      if (item.evidence.length > 12) {
        lines.push(`  - ... ${item.evidence.length - 12} more`);
      }
    }
    lines.push("");
  }

  lines.push("## 真人体验验收口径");
  lines.push("");
  lines.push("- 玩家首次打开能走完登录、实名/游客、新手引导，并进入核心玩法，不出现内部原型说明。");
  lines.push("- 至少一条核心循环能连续玩 3-5 分钟：进入熔炉/副本、选择策略、战斗推进、掉落、装备替换、背包变化、返回继续。");
  lines.push("- 关键按钮必须有状态变化、失败反馈和可重复验证结果，不能只跳到另一个说明页。");
  lines.push("- 商城、支付、社交、邮件、仓库、交易等暂不可交付的功能必须隐藏、降级或明确做成真实沙箱流程。");
  lines.push("- UI parity、按钮覆盖、视觉差异检查可以继续保留，但只能证明原型一致性，不能代表客户可交付。");
  lines.push("");

  return `${lines.join("\n")}\n`;
}
