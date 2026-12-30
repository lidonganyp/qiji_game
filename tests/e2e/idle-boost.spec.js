const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');

const button = (root, name) => root.getByRole('button', { name, exact: true });
const dialog = (page, name) => page.getByRole('dialog', { name, exact: true });
const balance = (page, unit) => page.locator('.wallet').getByLabel(new RegExp('^' + unit + ' [0-9]+$'));
const amount = async locator => Number((await locator.innerText()).replaceAll(',', ''));
const tiers = [[2, 20], [5, 60], [10, 120], [20, 240]];

for (const [width, height, hasTouch] of [[1280, 720, false], [844, 390, true]]) {
  test.describe('挂机加速 · ' + width + '×' + height, () => {
    test.use({ viewport: { width, height }, hasTouch });

    test('常速开局，四档报价，取消不扣款，购买 20 倍后刷新仍计时，不同倍率可叠加', async ({ page }) => {
      const press = locator => hasTouch ? locator.tap() : locator.click();
      const name = '星速' + randomUUID().slice(0, 8);
      const home = button(page, '挂机加速');
      const offers = dialog(page, '挂机加速');
      const confirm = dialog(page, '确认购买');
      const diamonds = balance(page, '钻石');
      const bound = balance(page, '绑定钻石');
      const timer = home.locator('.boost-time');
      const seconds = async () => (await timer.innerText()).split(':').reduce((sum, v) => sum * 60 + Number(v), 0);

      await page.goto('/idle.html');
      await page.getByLabel('角色名').fill(name);
      await press(button(page, '以剑士启程'));
      await expect(page.locator('.profile')).toContainText(name);
      const initial = await amount(diamonds);
      const locked = await amount(bound);
      await expect(home).toHaveText('挂机加速');
      await expect(home).toBeInViewport({ ratio: 0.99 });
      await expect(timer).toHaveCount(0);
      await press(home);
      await expect(offers).toContainText('流通钻石余额');
      await expect(offers).toContainText('每 25 件新掉落');
      await expect(offers).toContainText('不同档位倍率相加');
      for (const [multiplier, price] of tiers) {
        const tier = button(offers, multiplier + ' 倍加速');
        await expect(tier).toBeEnabled();
        await expect(tier).toBeInViewport({ ratio: 0.99 });
        await expect(tier).toContainText('60 分钟');
        await expect(tier.getByLabel('钻石 ' + price, { exact: true })).toHaveText(String(price));
      }

      await press(button(offers, '5 倍加速'));
      await expect(confirm).toContainText('5 倍挂机加速');
      await press(button(confirm, '重新选择'));
      await press(button(offers, '返回游戏'));
      await page.reload();
      await expect(home).toHaveText('挂机加速');
      await expect(diamonds).toHaveText(String(initial));
      await expect(bound).toHaveText(String(locked));

      await press(button(page, '挂机收益'));
      const income = dialog(page, '挂机收益');
      await expect(income).toContainText('常速');
      await press(button(income, '挂机加速'));
      await press(button(offers, '20 倍加速'));
      await expect(confirm).toContainText('20 倍挂机加速');
      await expect(confirm).toContainText('60 分钟');
      await expect(confirm).toContainText('一次扣除 240 流通钻石');
      const pay = button(confirm, '确认购买');
      await expect(pay).toBeInViewport({ ratio: 0.99 });
      await press(pay);
      await expect(confirm).toBeHidden();
      await expect(diamonds).toHaveText(String(initial - 240));
      await expect(bound).toHaveText(String(locked));
      await expect(home).toContainText('20 倍加速');
      await expect(timer).toHaveText(/^(01:00:00|00:59:\d{2})$/);
      const started = await seconds();
      await expect.poll(seconds).toBeLessThan(started);
      const left = await seconds();

      await page.reload();
      await expect(page.locator('.profile')).toContainText(name);
      await expect(home).toContainText('20 倍加速');
      await expect(timer).toHaveText(/^00:59:\d{2}$/);
      expect(await seconds()).toBeLessThanOrEqual(left);
      // 加速后新掉落的橙装可能自动回收为钻石。
      expect(await amount(diamonds)).toBeGreaterThanOrEqual(initial - 240);
      await expect(bound).toHaveText(String(locked));
      await press(home);
      await expect(offers).toContainText('20 倍加速 · 剩余');
      await expect(button(offers,'20 倍加速')).toBeDisabled();
      await press(button(offers,'10 倍加速'));
      await expect(confirm).toContainText('叠加后 30 倍');
      await press(pay);
      await expect(home).toContainText('30 倍加速');
      await page.reload();
      await expect(home).toContainText('30 倍加速');
      await press(home);
      await expect(offers.locator('.boost-choice .boost-time')).toHaveCount(2);
    });
  });
}
