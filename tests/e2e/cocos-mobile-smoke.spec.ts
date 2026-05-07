import { expect, test, type Page } from "@playwright/test";
import { PNG } from "pngjs";

interface RuntimeDiagnostics {
  screen?: string;
  selectedId?: string;
  actions?: string[];
  actionHitAreas?: RuntimeActionHitArea[];
  art?: Record<string, { status: "pending" | "loaded" | "failed"; error?: string }>;
  prototypeScope?: { id: string; title: string; priority: string; summary: string };
  flow?: string[];
  states?: string[];
  state?: Record<string, RuntimeDiagnosticValue>;
}

type RuntimeDiagnosticValue = string | number | boolean | undefined;

interface CustomerRuntimeSnapshot {
  screen: string;
  selectedId: string;
  actions: string[];
  state: Record<string, RuntimeDiagnosticValue>;
}

interface RuntimeActionHitArea {
  id: string;
  label: string;
  kind: string;
  area: string;
  screen: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fixed?: boolean;
  target?: string;
}

interface RuntimeActionCriteria {
  id?: string;
  label?: string;
  target?: string;
  kind?: string;
  area?: string;
}

test("Cocos web build loads the high-fidelity mobile prototype runtime", async ({ page }, testInfo) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto("/index.html?e2e=1", { waitUntil: "domcontentloaded" });
  const canvas = page.locator("#GameCanvas");
  await expect(canvas).toBeVisible();

  const canvasStats = await canvas.evaluate((node) => {
    const element = node as HTMLCanvasElement;
    const rect = element.getBoundingClientRect();
    return {
      cssWidth: rect.width,
      cssHeight: rect.height,
      attrWidth: element.width,
      attrHeight: element.height,
    };
  });
  expect(canvasStats.cssWidth).toBeGreaterThan(0);
  expect(canvasStats.cssHeight).toBeGreaterThan(0);
  expect(canvasStats.attrWidth).toBeGreaterThan(0);
  expect(canvasStats.attrHeight).toBeGreaterThan(0);

  await expect.poll(() => runtimeScreen(page), { timeout: 20_000 }).toBe("launch");

  const firstScreenshot = await page.screenshot({ fullPage: true });
  expect(await countVariedPixels(firstScreenshot)).toBeGreaterThan(1_000);

  const launchRuntime = await runtimeDiagnostics(page);
  expect(launchRuntime.prototypeScope).toMatchObject({
    id: "UI-001",
    title: "启动加载",
    priority: "P0",
  });
  expect(launchRuntime.flow?.length).toBeGreaterThanOrEqual(5);
  expect(launchRuntime.states?.length).toBeGreaterThanOrEqual(5);
  expect(launchRuntime.actionHitAreas?.some((action) => action.target === "login")).toBe(true);
  expect(launchRuntime.state).toMatchObject({
    activeState: "加载中",
    adminScreenCount: 0,
    currentNav: "home",
    playerScreenCount: 110,
    tokenBg: "#11100d",
    tokenGold: "#f0c76d",
  });
  expect(runtimeNumericValue(launchRuntime, "visibleRuntimeActionCount")).toBeGreaterThan(0);

  const initialState = await runtimeState(page, "activeState");
  const nextStateAction = launchRuntime.actionHitAreas?.find(
    (action) => action.kind === "control" && action.area === "state" && action.label !== initialState,
  );
  expect(nextStateAction, "launch exposes tappable state controls").toBeTruthy();
  await tapRuntimeAction(page, { id: nextStateAction!.id });
  await expect.poll(() => runtimeState(page, "activeState")).not.toBe(initialState);
  expect(await runtimeSelectedState(page)).toBe(await runtimeState(page, "activeState"));

  for (const step of [
    { criteria: { target: "login", area: "primary" }, expected: "login" },
    { criteria: { target: "compliance", area: "primary" }, expected: "compliance" },
    { criteria: { target: "createRole", area: "primary" }, expected: "createRole" },
    { criteria: { target: "guide", label: "创建" }, expected: "guide" },
    { criteria: { target: "forge", area: "primary" }, expected: "forge" },
    { criteria: { target: "choice", area: "primary" }, expected: "choice" },
    { criteria: { target: "forge", area: "primary" }, expected: "forge" },
    { criteria: { target: "loot", label: "退出结算" }, expected: "loot" },
    { criteria: { target: "share", label: "分享" }, expected: "share" },
    { criteria: { target: "home", area: "topBar" }, expected: "home" },
  ] satisfies Array<{ criteria: RuntimeActionCriteria; expected: string }>) {
    await tapRuntimeAction(page, step.criteria);
    await expect.poll(() => runtimeScreen(page)).toBe(step.expected);
  }

  await expectRuntimeScroll(page);

  for (const screen of ["equipment", "bag", "skill", "map", "dungeon", "social", "shop"]) {
    await tapRuntimeAction(page, { target: screen, area: "bottomNav" });
    await expect.poll(() => runtimeScreen(page)).toBe(screen);
    await expect.poll(() => runtimeState(page, "currentNav")).toBe(screen);
    const runtime = await runtimeDiagnostics(page);
    expect(runtime.prototypeScope?.id).toMatch(/^(UI|PX)-/);
    expect(runtime.flow?.length).toBeGreaterThanOrEqual(5);
    expect(runtime.states?.length).toBeGreaterThanOrEqual(5);
    await expectRuntimeScroll(page);
  }

  await expect
    .poll(async () => failedOrPendingArt(page), { timeout: 20_000 })
    .toEqual([]);

  const secondScreenshot = await page.screenshot({ fullPage: true });
  expect(await screenshotDelta(firstScreenshot, secondScreenshot)).toBeGreaterThan(500);
  expect(consoleErrors.filter((line) => !line.includes("favicon"))).toEqual([]);

  await testInfo.attach("mobile-cocos-smoke", {
    body: secondScreenshot,
    contentType: "image/png",
  });
});

test("Cocos web build defaults to a playable M0 customer runtime", async ({ page }, testInfo) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto("/index.html?customerE2e=1", { waitUntil: "domcontentloaded" });
  const canvas = page.locator("#GameCanvas");
  await expect(canvas).toBeVisible();

  await expect.poll(() => runtimeScreen(page), { timeout: 20_000 }).toBe("main");
  const mainRuntime = await runtimeDiagnostics(page);
  expect(mainRuntime.prototypeScope, "customer runtime must not expose prototype scope").toBeUndefined();
  expect(mainRuntime.state).toMatchObject({
    "equipment.power": 1280,
    "equipment.recommendApplied": false,
    "shop.orderStatus": "none",
  });
  expect(runtimeNumericValue(mainRuntime, "inventory.blessingOil")).toBeGreaterThan(0);

  const mainScreenshot = await page.screenshot({ fullPage: true });
  expect(await countVariedPixels(mainScreenshot)).toBeGreaterThan(1_000);

  await tapCustomerStep(page, "enter forge from home", () => tapDesignPoint(page, 0, 74), {
    screen: "forge",
    selectedId: "",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "choose recommended forge blessing", () => tapDesignPoint(page, -175, -240), {
    selectedId: "forge_choice_thunder_001",
    minScreenshotDelta: 50,
  });
  await tapCustomerStep(page, "confirm forge choice", () => tapDesignPoint(page, 175, -240), {
    screen: "result",
    minScreenshotDelta: 500,
  });
  const resultRuntime = await runtimeDiagnostics(page);
  expect(resultRuntime.actions).toEqual(
    expect.arrayContaining([
      "screen:main",
      "forge:enter",
      "screen:forge",
      "select:forge_choice_thunder_001",
      "forge:confirm",
      "screen:result",
    ]),
  );
  expect(resultRuntime.prototypeScope).toBeUndefined();
  expect(runtimeNumericValue(resultRuntime, "equipment.power")).toBeGreaterThan(0);

  await tapCustomerStep(page, "return to home from forge result", () => tapDesignPoint(page, 175, -148), {
    screen: "main",
    selectedId: "",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "open equipment feature", () => tapDesignPoint(page, -309, -590), {
    screen: "equipment",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "apply equipment recommendation", () => tapDesignPoint(page, 178, -308), {
    stateChanges: ["equipment.recommendApplied", "equipment.armorEquipped", "equipment.power"],
    minScreenshotDelta: 40,
  });
  await expect.poll(() => runtimeNumberState(page, "equipment.power")).toBeGreaterThan(1280);

  await tapCustomerStep(page, "return home from equipment", () => tapDesignPoint(page, 0, -590), {
    screen: "main",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "open inventory feature", () => tapDesignPoint(page, -206, -590), {
    screen: "bag",
    minScreenshotDelta: 500,
  });
  const oilBefore = await runtimeNumberState(page, "inventory.blessingOil");
  await tapCustomerStep(page, "use blessing oil from inventory", () => tapDesignPoint(page, 244, 250), {
    stateChanges: ["inventory.blessingOil"],
    minScreenshotDelta: 40,
  });
  await expect.poll(() => runtimeNumberState(page, "inventory.blessingOil")).toBe(oilBefore - 1);

  await tapCustomerStep(page, "return home from inventory", () => tapDesignPoint(page, 0, -590), {
    screen: "main",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "open dungeon feature", () => tapDesignPoint(page, 103, -590), {
    screen: "dungeon",
    minScreenshotDelta: 500,
  });
  const dungeonTicketsBefore = await runtimeNumberState(page, "dungeon.tickets");
  await tapCustomerStep(page, "start dungeon and grant rewards", () => tapDesignPoint(page, 178, -308), {
    stateChanges: ["dungeon.tickets", "dungeon.runs", "dungeon.active", "shop.lingshi"],
    minScreenshotDelta: 40,
  });
  await expect.poll(() => runtimeNumberState(page, "dungeon.tickets")).toBe(dungeonTicketsBefore - 1);
  await expect.poll(() => runtimeNumberState(page, "dungeon.runs")).toBeGreaterThan(0);

  await tapCustomerStep(page, "return home from dungeon", () => tapDesignPoint(page, 0, -590), {
    screen: "main",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "open shop feature", () => tapDesignPoint(page, 309, -590), {
    screen: "shop",
    minScreenshotDelta: 500,
  });
  await tapCustomerStep(page, "simulate customer payment delivery", () => tapDesignPoint(page, 178, -308), {
    stateChanges: ["shop.orderStatus", "shop.paymentLedger", "shop.lingshi"],
    minScreenshotDelta: 40,
  });
  await expect.poll(() => runtimeState(page, "shop.orderStatus")).toBe("delivered");
  await expect.poll(() => runtimeNumberState(page, "shop.paymentLedger")).toBeGreaterThan(0);

  await expect
    .poll(async () => failedOrPendingArt(page), { timeout: 20_000 })
    .toEqual([]);

  const finalScreenshot = await page.screenshot({ fullPage: true });
  expect(await screenshotDelta(mainScreenshot, finalScreenshot)).toBeGreaterThan(500);
  expect(consoleErrors.filter((line) => !line.includes("favicon"))).toEqual([]);

  await testInfo.attach("mobile-customer-m0-runtime", {
    body: finalScreenshot,
    contentType: "image/png",
  });
});

async function tapCustomerStep(
  page: Page,
  label: string,
  tap: () => Promise<void>,
  expected: {
    screen?: string;
    selectedId?: string;
    stateChanges?: string[];
    minScreenshotDelta?: number;
  } = {},
): Promise<CustomerRuntimeSnapshot> {
  const before = await customerSnapshot(page);
  const beforeScreenshot = await page.screenshot({ fullPage: true });

  await tap();

  if (expected.screen) {
    await expect.poll(() => runtimeScreen(page), { message: label }).toBe(expected.screen);
  }
  if (expected.selectedId !== undefined) {
    await expect.poll(() => runtimeSelectedState(page), { message: label }).toBe(expected.selectedId);
  }
  for (const key of expected.stateChanges ?? []) {
    await expect
      .poll(async () => (await customerSnapshot(page)).state[key], { message: `${label}: ${key}` })
      .not.toBe(before.state[key]);
  }

  await page.waitForTimeout(160);
  const after = await customerSnapshot(page);
  const changed =
    after.screen !== before.screen ||
    after.selectedId !== before.selectedId ||
    stableState(after.state) !== stableState(before.state);
  expect(changed, `${label} must change screen, selection, or runtime state`).toBe(true);

  const delta = await screenshotDelta(beforeScreenshot, await page.screenshot({ fullPage: true }));
  expect(delta, `${label} must visibly change the rendered canvas`).toBeGreaterThan(
    expected.minScreenshotDelta ?? 30,
  );
  return after;
}

async function tapRuntimeAction(page: Page, criteria: RuntimeActionCriteria): Promise<void> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const runtime = await runtimeDiagnostics(page);
    const action = findRuntimeAction(runtime, criteria);
    expect(action, `runtime action not found: ${JSON.stringify(criteria)}`).toBeTruthy();

    const point = await actionPoint(page, action!);
    if (point.inCanvas) {
      await page.touchscreen.tap(point.x, point.y);
      return;
    }

    await page.locator("#GameCanvas").hover();
    await page.mouse.wheel(0, point.aboveCanvas ? -900 : 900);
    await page.waitForTimeout(180);
  }

  const runtime = await runtimeDiagnostics(page);
  throw new Error(`runtime action remained offscreen: ${JSON.stringify(criteria)} on ${runtime.screen}`);
}

async function tapDesignPoint(page: Page, designX: number, designY: number): Promise<void> {
  const point = await page.locator("#GameCanvas").evaluate(
    (node, payload) => {
      const rect = (node as HTMLCanvasElement).getBoundingClientRect();
      const scale = rect.width / 720;
      return {
        x: rect.left + rect.width / 2 + payload.designX * scale,
        y: rect.top + rect.height / 2 - payload.designY * scale,
      };
    },
    { designX, designY },
  );
  await page.touchscreen.tap(point.x, point.y);
}

function findRuntimeAction(
  runtime: RuntimeDiagnostics,
  criteria: RuntimeActionCriteria,
): RuntimeActionHitArea | undefined {
  return (runtime.actionHitAreas ?? []).find((action) => {
    if (criteria.id && action.id !== criteria.id) return false;
    if (criteria.label && action.label !== criteria.label) return false;
    if (criteria.target && action.target !== criteria.target) return false;
    if (criteria.kind && action.kind !== criteria.kind) return false;
    if (criteria.area && action.area !== criteria.area) return false;
    return action.screen === runtime.screen;
  });
}

async function actionPoint(
  page: Page,
  action: RuntimeActionHitArea,
): Promise<{ x: number; y: number; inCanvas: boolean; aboveCanvas: boolean }> {
  const runtime = await runtimeDiagnostics(page);
  const scrollOffset = runtimeNumericValue(runtime, "scrollOffsetY");
  return page.locator("#GameCanvas").evaluate(
    (node, payload) => {
      const rect = (node as HTMLCanvasElement).getBoundingClientRect();
      const scale = rect.width / 720;
      const visibleDesignY = payload.fixed ? payload.y : payload.y + payload.scrollOffset;
      const x = rect.left + rect.width / 2 + payload.x * scale;
      const y = rect.top + rect.height / 2 - visibleDesignY * scale;
      return {
        x,
        y,
        inCanvas: x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
        aboveCanvas: y < rect.top,
      };
    },
    { x: action.x, y: action.y, fixed: !!action.fixed, scrollOffset },
  );
}

function runtimeNumericValue(runtime: RuntimeDiagnostics, key: string): number {
  const value = runtime.state?.[key];
  return typeof value === "number" ? value : Number.NaN;
}

async function scrollRuntimeDown(page: Page): Promise<void> {
  await page.locator("#GameCanvas").hover();
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(250);
  if ((await runtimeNumberState(page, "scrollOffsetY")) > 0) return;
  await page.mouse.wheel(0, -900);
}

async function expectRuntimeScroll(page: Page): Promise<void> {
  expect(await runtimeNumberState(page, "scrollMaxY")).toBeGreaterThan(100);
  await scrollRuntimeDown(page);
  await expect.poll(() => runtimeNumberState(page, "scrollOffsetY")).toBeGreaterThan(100);
}

async function runtimeDiagnostics(page: Page): Promise<RuntimeDiagnostics> {
  return page.evaluate(
    () => (globalThis as { __qijiMobileRuntime?: RuntimeDiagnostics }).__qijiMobileRuntime ?? {},
  );
}

async function customerSnapshot(page: Page): Promise<CustomerRuntimeSnapshot> {
  const runtime = await runtimeDiagnostics(page);
  return {
    screen: runtime.screen ?? "missing",
    selectedId: runtime.selectedId ?? "",
    actions: runtime.actions ?? [],
    state: runtime.state ?? {},
  };
}

function stableState(state: Record<string, RuntimeDiagnosticValue>): string {
  return JSON.stringify(
    Object.fromEntries(Object.entries(state).sort(([left], [right]) => left.localeCompare(right))),
  );
}

async function runtimeScreen(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      (globalThis as { __qijiMobileRuntime?: RuntimeDiagnostics }).__qijiMobileRuntime?.screen ??
      "missing",
  );
}

async function runtimeSelectedState(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      (globalThis as { __qijiMobileRuntime?: RuntimeDiagnostics }).__qijiMobileRuntime
        ?.selectedId ?? "missing",
  );
}

async function runtimeState(page: Page, key: string): Promise<RuntimeDiagnosticValue | "missing"> {
  return page.evaluate(
    (stateKey: string) => {
      const state = (globalThis as { __qijiMobileRuntime?: RuntimeDiagnostics }).__qijiMobileRuntime
        ?.state;
      return state && stateKey in state ? state[stateKey] : "missing";
    },
    key,
  );
}

async function runtimeNumberState(page: Page, key: string): Promise<number> {
  const value = await runtimeState(page, key);
  return typeof value === "number" ? value : Number.NaN;
}

async function failedOrPendingArt(page: Page): Promise<string[]> {
  const art = await page.evaluate(
    () => (globalThis as { __qijiMobileRuntime?: RuntimeDiagnostics }).__qijiMobileRuntime?.art ?? {},
  );
  return Object.entries(art)
    .filter(([, entry]) => entry.status !== "loaded")
    .map(([path, entry]) => `${path}:${entry.status}${entry.error ? `:${entry.error}` : ""}`);
}

async function countVariedPixels(input: Buffer): Promise<number> {
  const { data } = PNG.sync.read(input);
  let varied = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const isNearBlack = r < 8 && g < 8 && b < 8;
    const isNearWhite = r > 247 && g > 247 && b > 247;
    if (!isNearBlack && !isNearWhite) varied += 1;
  }
  return varied;
}

async function screenshotDelta(before: Buffer, after: Buffer): Promise<number> {
  const a = PNG.sync.read(before);
  const b = PNG.sync.read(after);
  const length = Math.min(a.data.length, b.data.length);
  let changed = 0;
  for (let i = 0; i < length; i += 4) {
    const dr = Math.abs(a.data[i] - b.data[i]);
    const dg = Math.abs(a.data[i + 1] - b.data[i + 1]);
    const db = Math.abs(a.data[i + 2] - b.data[i + 2]);
    if (dr + dg + db > 40) changed += 1;
  }
  return changed;
}
