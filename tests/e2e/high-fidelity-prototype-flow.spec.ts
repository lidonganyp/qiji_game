import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

declare global {
  interface Window {
    __highFidelityPrototype: {
      screens: Record<string, unknown>;
    };
  }
}

const prototypeUrl = pathToFileURL(path.resolve("docs/prototypes/high-fidelity/index.html")).toString();

const flows: Array<[string, string[]]> = [
  ["启动登录创建角色", ["launch", "login", "compliance", "createRole", "guide", "forge"]],
  ["熔炉闭环", ["home", "forge", "choice", "forge", "loot", "equipment"]],
  ["装备替换分享", ["loot", "equipment", "equipDetail", "share", "social"]],
  ["淬炼", ["equipment", "refine", "equipment"]],
  ["继承", ["equipment", "equipDetail", "inherit", "equipment"]],
  ["背包邮件兜底", ["home", "bag", "mail", "social"]],
  ["分解", ["equipment", "bag", "decompose", "bag"]],
  ["技能", ["equipment", "skill"]],
  ["转生", ["equipment", "rebirth"]],
  ["元素试炼", ["equipment", "element", "dungeonRun", "loot"]],
  ["地图NPC", ["home", "map", "smith", "equipment"]],
  ["日常离线", ["home", "daily", "boss", "dungeon"]],
  ["社交举报", ["home", "social", "settings", "compliance"]],
  ["好友", ["home", "social", "friends", "social"]],
  ["好友私聊", ["home", "social", "friends", "privateChat", "friends"]],
  ["行会魔渊", ["home", "social", "guild", "dungeonRun", "loot"]],
  ["魔潮继续试炼", ["home", "dungeon", "tide", "tideSkillChoice", "tide"]],
  ["交易购买", ["home", "social", "trade", "tradeItemDetail", "tradeConfirm", "tradeHistory"]],
  ["交易寄售", ["home", "social", "trade", "tradeListItem", "tradePriceReference", "tradeListingConfirm", "tradeListingSuccess", "tradeMyListings"]],
  ["商城权益支付", ["home", "shop", "vip", "payment", "home"]],
  ["称号时装", ["home", "shop", "vip", "titleSelect", "outfitWardrobe", "vip"]],
  ["仓库存取", ["equipment", "warehouse", "bag"]],
  ["后台工单GM", ["adminLogin", "admin", "adminCs", "adminGm", "admin"]],
  ["运营闭环", ["adminLogin", "admin", "adminActivity", "admin", "adminEconomy", "trade"]],
  ["举报审计", ["adminLogin", "admin", "adminReport", "adminAudit", "adminConfig"]],
];

const mobileViewports = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

const layoutRegressionScreens = [
  "forgeWeakNetwork",
  "forgeTempLoot",
  "forgeBuildHistory",
  "forgeSharePreview",
  "loot",
  "equipment",
  "share",
  "warehouse",
];

async function go(page: Page, screen: string) {
  await page.evaluate((target) => {
    window.location.hash = target;
  }, screen);
  await expect(page).toHaveURL(new RegExp(`#${screen}$`));
  await expect(page.locator("#phoneScreen .screen")).toBeVisible();
}

test.describe("high fidelity prototype interactions", () => {
  test.beforeEach(async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    await page.goto(prototypeUrl);
    expect(consoleErrors).toEqual([]);
  });

  test("all registered pages are reachable through the phone runtime", async ({ page }) => {
    const screenKeys = await page.evaluate(() => Object.keys(window.__highFidelityPrototype.screens));
    expect(screenKeys.length).toBeGreaterThan(100);

    for (const target of screenKeys) {
      await go(page, target);
    }
  });

  test("prototype keeps only the phone screen outside generated mobile content", async ({ page }) => {
    await expect(page.locator("#phoneScreen")).toBeVisible();
    await expect(page.locator(".prototype-header, .quick-strip, .inspector, #matrixNav, #screenCounter")).toHaveCount(0);
    await expect(page.locator("body > .app-shell > #phoneScreen")).toHaveCount(1);
  });

  for (const [name, steps] of flows) {
    test(`flow: ${name}`, async ({ page }) => {
      await go(page, steps[0]);
      for (const next of steps.slice(1)) {
        await page.locator(`#phoneScreen [data-screen="${next}"]`).first().click();
        await expect(page).toHaveURL(new RegExp(`#${next}$`));
        await expect(page.locator("#phoneScreen .screen")).toBeVisible();
      }
    });
  }

  test("reported secondary pages use distinct business layouts", async ({ page }) => {
    const samples: Array<[string, string]> = [
      ["maintenance", ".notice-panel.maintenance"],
      ["versionUpdate", ".notice-panel.versionUpdate"],
      ["realNameForm", ".form-grid.realNameForm"],
      ["minorLimit", ".notice-panel.minorLimit"],
      ["nameCheck", ".form-grid.nameCheck"],
      ["guideReward", ".reward-grid.guideReward"],
      ["forgeEntryCheck", ".form-grid.forgeEntryCheck"],
      ["forgeWeakNetwork", ".forge-console.forgeWeakNetwork"],
      ["forgeRunResult", ".reward-grid.forgeRunResult"],
      ["privateChat", ".chat-thread.private-chat"],
      ["tradeMyListings", ".market-board.tradeMyListings"],
      ["outfitWardrobe", ".compare-grid.outfitWardrobe"],
      ["adminAuditDetail", ".admin-workbench.adminAuditDetail"],
    ];

    for (const [screen, marker] of samples) {
      await go(page, screen);
      await expect(page.locator(marker)).toBeVisible();
    }
  });

  test("mobile prototype screens avoid horizontal text overflow and scroll vertically when needed", async ({ page }) => {
    for (const viewport of mobileViewports) {
      await page.setViewportSize(viewport);

      for (const screen of layoutRegressionScreens) {
        await go(page, screen);

        const layout = await page.locator("#phoneScreen").evaluate((phone) => {
          const phoneElement = phone as HTMLElement;
          const horizontallySafe = phoneElement.scrollWidth <= phoneElement.clientWidth + 1;
          const overflowing = Array.from(phoneElement.querySelectorAll<HTMLElement>("*")).filter((element) => {
            const style = window.getComputedStyle(element);
            if (style.display === "none" || style.display === "inline") return false;
            if (element.offsetWidth === 0 || element.offsetHeight === 0) return false;
            return element.scrollWidth > element.clientWidth + 1;
          });
          const content = phoneElement.querySelector<HTMLElement>(".content");
          let scrollWorks = true;
          if (content && content.scrollHeight > content.clientHeight + 1) {
            content.scrollTop = content.scrollHeight;
            scrollWorks = content.scrollTop > 0;
          }

          return {
            horizontallySafe,
            overflowing: overflowing.map((element) => ({
              className: element.className.toString(),
              text: element.textContent?.trim().slice(0, 48) ?? "",
              clientWidth: element.clientWidth,
              scrollWidth: element.scrollWidth,
            })),
            scrollWorks,
          };
        });

        expect(layout.horizontallySafe, `${screen} overflows phone at ${viewport.width}x${viewport.height}`).toBe(true);
        expect(layout.overflowing, `${screen} has overflowing text at ${viewport.width}x${viewport.height}`).toEqual([]);
        expect(layout.scrollWorks, `${screen} cannot scroll vertically at ${viewport.width}x${viewport.height}`).toBe(true);
      }
    }
  });
});
