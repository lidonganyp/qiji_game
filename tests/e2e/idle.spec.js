const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');

const button = (root, name) => root.getByRole('button', { name, exact: true });
const person = (page, name) => page.locator('.soc-person').filter({ hasText: name });

async function start(page, job) {
  const name = job + randomUUID().slice(0, 8);
  await page.goto('/idle.html');
  await button(page, job).click();
  await page.getByLabel('角色名').fill(name);
  await button(page, '以' + job + '启程').click();
  await expect(page.locator('.profile')).toContainText(name);
  await expect(page.locator('.map')).toContainText('暮松林');
  return name;
}

// 换到另一位玩家时从服务端重新读取，避免后台标签页暂停轮询。
async function wearStarter(page) {
  await button(page,'背包').click();
  await button(page,'穿戴').click();
  await expect(page.locator('.grid .gridbtn')).toHaveCount(3);
  await button(page,'返回 · 背包').click();
}

async function resume(page, name) {
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('.profile')).toContainText(name);
}

test.describe('横屏挂机 · 触屏换装', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

  test('新角色空装，触屏穿戴不弹窗不跳转，卸下保留绑定', async ({ page }) => {
    await start(page, '弓箭手');
    await button(page,'角色').tap();
    const parts=page.locator('.mannequin .part');
    await expect(parts).toHaveCount(0);
    await expect(page.locator('.slots .slot')).toHaveCount(7);
    await button(page,'更换装备').tap();
    for (const item of ['星辉长弓 +9','星辉之翼 +5','星辉圣铠 +6']) {
      const cell=button(page,item);
      await expect(cell.locator('.stronger')).toHaveCount(1);
      await cell.tap();
      await button(page,'穿戴').tap();
      await expect(cell).toHaveCount(0);
      await expect(page.locator('.locker')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    await expect(button(page,'森语长弓 +6').locator('.stronger')).toHaveCount(0);
    await button(page,'返回 · 背包').tap();
    await expect(parts).toHaveCount(3);
    await button(page,'星辉之翼 +5').tap();
    await button(page,'卸下').tap();
    await expect(parts).toHaveCount(2);
    await button(page,'选择翅膀').tap();
    await expect(page.locator('.inspect .summary')).toContainText('永久绑定');
    await expect(button(page,'已绑定')).toBeDisabled();
    await button(page,'穿戴').tap();
    await expect(page.locator('.grid')).toContainText('暂无装备');
    await button(page,'返回 · 背包').tap();
    await expect(parts).toHaveCount(3);
  });
});

test.describe('横屏挂机 · 16:9', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('强化按实际结果显示等级，追加和宝石刷新后保留', async ({ page }) => {
    const name = await start(page, '魔法师');
    await wearStarter(page);
    await button(page, '强化').click();
    const weapon = page.locator('.forge-stage h2');
    await expect(weapon).toHaveText('星辉法杖 +9');
    await button(page, '强化至 +10').click();
    // +9 冲 +10 可能失败，失败时保留 +9。后面的校验沿用实际结算。
    const status = page.getByRole('status');
    await expect(status).toHaveText(/强化成功 · 星辉法杖 \+10|强化失败 · 保持 \+9/);
    const level = (await status.innerText()).includes('成功') ? 10 : 9;
    await expect(weapon).toHaveText('星辉法杖 +' + level);

    await button(page, '追加').click();
    await button(page, '追加至 +1').click();
    await expect(button(page, '追加至 +2')).toBeEnabled();
    await button(page, '镶嵌').click();
    await button(page, '镶嵌至 +1').click();
    await expect(button(page, '镶嵌至 +2')).toBeEnabled();
    const power = await page.locator('.upgrade .stat').filter({ hasText: '装备战力' }).locator('b').innerText();

    await resume(page, name);
    const glimmer=page.locator('.fighter .enchant.slot-0');
    await expect(glimmer).toHaveCount(1);
    await expect(page.locator('.fighter .weapon-light')).toBeVisible();
    await button(page, '设置').click();
    await button(page, '关闭动态光效').click();
    await button(page, '返回游戏').click();
    await expect(glimmer).toBeHidden();
    await expect(page.locator('.fighter .weapon-light')).toBeHidden();
    await expect(page.locator('.fighter .party-sheet')).toHaveCSS('animation-name','strike');
    await button(page,'角色').click();
    await expect(page.locator('.part[data-part="武器"]')).toHaveAttribute('data-add','1');
    await button(page,'星辉法杖 +'+level).click();
    const info = page.getByRole('dialog',{name:'装备详情'});
    await expect(info.locator('h3')).toHaveText('星辉法杖 +' + level);
    await expect(info.locator('.compare')).toContainText('追加 +1 · 宝石 1 级');
    await expect(info.locator('.stat').filter({ hasText: '装备战力' }).locator('b')).toHaveText(power);
  });

  test('好友同意邀请后挑战首领，两人各扣一次并收到各自的装备', async ({ page, browser, baseURL }) => {
    const other = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
    try {
      const ally = await other.newPage();
      const allyName = await start(ally, '魔法师');
      await button(ally, '背包').click();
      await expect(ally.locator('.inspect h3')).toHaveText('星辉法杖 +9');
      const cells = await ally.locator('.locker .gridbtn').all();
      const initial = await Promise.all(cells.map(cell => cell.getAttribute('aria-label')));

      const leaderName = await start(page, '剑士');
      await button(page, '社交').click();
      await button(page, '玩家').click();
      await button(person(page, allyName), '加好友').click();
      await expect(button(person(page, allyName), '已申请')).toBeDisabled();
      await resume(ally, allyName);
      await ally.getByRole('button', { name: /^社交/ }).click();
      await button(person(ally, leaderName), '同意').click();
      await expect(ally.locator('.soc-hall .footnote')).toContainText('好友 1 人');

      await resume(page, leaderName);
      await page.getByRole('button', { name: /^挑战首领/ }).click();
      await expect(page.locator('.soc-dragon h1')).toHaveText('赤晶狼王');
      await button(person(page, allyName), '邀请').click();
      await expect(person(page, allyName)).toContainText('等待同意');
      await expect(page.locator('.soc-dragon b')).toHaveText('3 / 3');
      await resume(ally, allyName);
      await ally.getByRole('button', { name: /^挑战首领/ }).click();
      await button(person(ally, leaderName), '同意').click();
      await expect(person(ally, leaderName)).toContainText('已入队');
      await expect(ally.locator('.soc-dragon b')).toHaveText('3 / 3');

      await resume(page, leaderName);
      await page.getByRole('button', { name: /^挑战首领/ }).click();
      await expect(person(page, allyName)).toContainText('已加入');
      await button(page, '组队挑战').click();
      const drops = page.getByRole('dialog', { name: '讨伐成功' }).locator('.soc-drops > div');
      await expect(drops).toHaveCount(2);
      await expect(page.locator('.soc-dragon b')).toHaveText('2 / 3');
      async function rewardFor(name) {
        const card = drops.filter({ hasText: name });
        const item = await card.locator(':scope > b').innerText();
        const level = await card.locator('.tile b').innerText();
        return item + ' ' + level;
      }
      const mine = await rewardFor(leaderName);
      const theirs = await rewardFor(allyName);
      await button(page, '查看我的掉落').click();
      await expect(page.locator('.inspect h3')).toHaveText(mine);

      // 两人允许抽到相同装备，队员也可能已有一件同名同等级的备用武器。
      await resume(ally, allyName);
      await ally.getByRole('button', { name: /^挑战首领/ }).click();
      await expect(ally.locator('.soc-dragon b')).toHaveText('2 / 3');
      await button(ally, '返回 · 首领挑战').click();
      await button(ally, '背包').click();
      await expect(button(ally, theirs)).toHaveCount(initial.filter(label => label === theirs).length + 1);
    } finally {
      await other.close();
    }
  });
});

test('副本消耗日额度，刷新后保留收益，发起试炼不影响首领次数', async ({ page }) => {
  const name = await start(page, '剑士');
  await wearStarter(page);
  await button(page, '副本试炼').click();
  await expect(page.locator('.trial')).toContainText('3 / 3 次');
  await button(page, '开始试炼').click();
  const won = page.getByRole('dialog', { name: '试炼通过' });
  await expect(won).toContainText('4,000');
  await expect(won).toContainText('宝石 +2');
  await button(won, '查看掉落').click();
  await expect(page.locator('.inspect h3')).toBeVisible();
  await resume(page, name);
  await button(page, '副本试炼').click();
  await expect(page.locator('.trial')).toContainText('2 / 3 次');
  await button(page, '返回 · 副本试炼').click();
  await page.getByRole('button', { name: /^挑战首领/ }).click();
  await expect(page.locator('.soc-dragon b')).toHaveText('3 / 3');
});

test('背包扩容两种货币、道具库存、幸运追加与重登',async({page})=>{
  const name=await start(page,'剑士');
  await button(page,'背包').click();
  const bag=page.locator('.locker');
  for(const [label,size] of [['100,000 金币',140],['50 钻石',160]]){
    await button(page,'扩容').click();
    await button(page,label).click();
    await expect(bag).toContainText('/ '+size);
  }
  await expect(page.locator('.wallet')).toContainText('310');
  await button(page,'道具').click();
  const panel=page.getByRole('dialog',{name:'我的道具'});
  await expect(panel).toContainText('幸运宝石 × 5');
  await button(panel,'去强化').click();
  await button(page,'追加').click();
  for(let n=1;n<=4;n++)await button(page,'追加至 +'+n).click();
  await expect(page.locator('.upgrade .tip')).toContainText('成功率 90%');
  await page.locator('[data-action=toggleItem]').click();
  await expect(page.locator('.upgrade .tip')).toContainText('成功率 100%');
  await button(page,'追加至 +5').click();
  await expect(button(page,'追加至 +6')).toBeEnabled();
  await resume(page,name);
  await button(page,'背包').click();
  await expect(bag).toContainText('/ 160');
  await button(page,'道具').click();
  await expect(panel).toContainText('幸运宝石 × 4');
});
