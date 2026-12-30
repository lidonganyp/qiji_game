const { randomUUID } = require('node:crypto');
const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  partner: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
    try {
      await use(await context.newPage());
    } finally {
      await context.close();
    }
  },
});

const button = (root, name) => root.getByRole('button', { name, exact: true });
const dialog = (page, name) => page.getByRole('dialog', { name, exact: true });
const unique = prefix => prefix + randomUUID().slice(0, 8);
const member = (page, name) => page.locator('.soc-person').filter({ hasText: name });
const balance = (page, unit) => page.locator('.wallet').getByLabel(new RegExp('^' + unit + ' [0-9]+$'));
const amount = async locator => Number((await locator.innerText()).replaceAll(',', ''));
const offer = (page, item) => page.getByRole('article').filter({ hasText: item });

async function start(page, job) {
  const name = unique(job);
  await page.bringToFront();
  await page.goto('/idle.html');
  await button(page, job).click();
  await page.getByLabel('角色名').fill(name);
  await button(page, '以' + job + '启程').click();
  await expect(page.locator('.profile')).toContainText(name);
  return name;
}

// 切回另一个玩家时主动重读存档，不依赖后台标签页的轮询。
async function resume(page, name) {
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('.profile')).toContainText(name);
}

async function list(page, item, unit, price) {
  await button(page.locator('.shop .tabs'), '出售装备').click();
  await button(offer(page, item), '定价上架').click();
  const form = dialog(page, '上架装备');
  await form.getByRole('combobox').selectOption({ label: unit });
  await form.getByRole('textbox').fill(String(price));
  await button(form, '确认上架').click();
  await expect(button(offer(page, item), '撤回')).toBeEnabled();
  await expect(offer(page, item).getByLabel(unit + ' ' + price, { exact: true })).toBeVisible();
}

test('交易市场 · 撤回不扣费，成交双方收支相符，买入装备穿戴后永久绑定', async ({ page, partner }) => {
  const item = '星辉之翼 +5';
  const seller = await start(page, '弓箭手');
  const original = await amount(balance(page, '钻石'));
  const originalGold = await amount(balance(page, '金币'));
  await button(page, '市场').click();
  await list(page, item, '金币', 1200);
  await button(offer(page, item), '撤回').click();
  await expect(page.getByText('还没有上架装备')).toBeVisible();
  await expect(balance(page, '钻石')).toHaveText(String(original));
  expect(await amount(balance(page, '金币'))).toBeGreaterThanOrEqual(originalGold);

  const price = 73;
  await list(page, item, '钻石', price);
  const buyer = await start(partner, '魔法师');
  const funds = await amount(balance(partner, '钻石'));
  const bound = await amount(balance(partner, '绑定钻石'));
  // 先回收买家自带的同名翅膀，之后背包里的这件必须来自交易。
  await button(partner, '背包').click();
  await button(partner, item).click();
  const gold = await amount(balance(partner, '金币'));
  await button(partner, '系统回收').click();
  const recycle = dialog(partner, '系统回收');
  const quote = await amount(recycle.getByLabel(/^金币 /));
  expect(quote).toBeGreaterThan(0);
  await button(recycle, '取消').click();
  await expect(button(partner, item)).toBeVisible();
  await button(partner, '系统回收').click();
  await button(recycle, '确认回收').click();
  await expect(recycle).toBeHidden();
  await expect(button(partner, item)).toHaveCount(0);
  // 在线击杀也会发金币。
  expect(await amount(balance(partner, '金币'))).toBeGreaterThanOrEqual(gold + quote);
  await button(partner, '返回 · 背包').click();
  await button(partner, '市场').click();
  await button(offer(partner, item), '购买').click();
  const checkout = dialog(partner, '确认购买');
  await expect(checkout).toContainText(seller);
  await expect(checkout.getByLabel('钻石 ' + price, { exact: true })).toBeVisible();
  await button(checkout, '确认购买').click();
  await expect(checkout).toBeHidden();
  await expect(offer(partner, item)).toHaveCount(0);
  await expect(balance(partner, '钻石')).toHaveText(String(funds - price));
  await expect(balance(partner, '绑定钻石')).toHaveText(String(bound));

  await resume(page, seller);
  await expect(balance(page, '钻石')).toHaveText(String(original + price));
  await button(page, '市场').click();
  await button(page, '我的上架').click();
  await expect(page.getByText('还没有上架装备')).toBeVisible();
  await button(page, '返回 · 交易市场').click();
  await button(page, '背包').click();
  await expect(page.locator('.inspect h3')).toBeVisible();
  await expect(button(page, item)).toHaveCount(0);

  await resume(partner, buyer);
  await button(partner, '背包').click();
  await button(partner, '可交易').click();
  await button(partner, item).click();
  await expect(button(partner, '上架市场')).toBeEnabled();
  await button(partner, '穿戴').click();
  await expect(button(partner,item)).toHaveCount(0);
  await button(partner,'返回 · 背包').click();
  await button(partner,'角色').click();
  await button(partner.locator('.slots'), item).click();
  await button(dialog(partner, '装备详情'), '卸下').click();
  await expect(button(partner, '选择翅膀')).toBeVisible();
  await resume(partner, buyer);
  await button(partner, '背包').click();
  await button(partner, item).click();
  await expect(button(partner, '已绑定')).toBeDisabled();
  await button(partner, '可交易').click();
  await expect(button(partner, item)).toHaveCount(0);
});

async function chat(page, channel, text) {
  const chatBox = page.locator('.soc-chat');
  await button(chatBox, channel).click();
  const input = chatBox.getByRole('textbox', { name: channel + '频道' });
  await input.fill(text);
  await button(chatBox, '发送').click();
  await expect(chatBox.getByText(text, { exact: true })).toBeVisible();
  await expect(input).toHaveValue('');
}

async function leave(page, guild) {
  await button(page, '退出').click();
  const confirm = dialog(page, '退出战盟');
  await expect(confirm).toContainText(guild);
  await button(confirm, '确认退出').click();
  await expect(button(page, '创建战盟')).toBeVisible();
}

test('战盟 · 分频道聊天，非好友协作讨伐，盟主退出后移交，末位成员退出后解散', async ({ page, partner }) => {
  const guild = unique('星盟');
  const greeting = unique('招募盟友');
  const reply = unique('已就位');
  const leader = await start(page, '剑士');
  await button(page, '社交').click();
  await button(page, '创建战盟').click();
  const form = dialog(page, '创建战盟');
  await form.getByLabel('战盟名称').fill(guild);
  await button(form, '确认创建').click();
  await expect(page.getByRole('heading', { name: guild + ' · 1 人' })).toBeVisible();
  await chat(page, '世界', greeting);

  const ally = await start(partner, '弓箭手');
  await button(partner, '社交').click();
  const channels = partner.locator('.soc-chat');
  await expect(channels.getByText(greeting)).toBeVisible();
  await button(channels, '战盟').click();
  await expect(channels.getByRole('textbox', { name: '战盟频道' })).toBeDisabled();
  await button(partner.locator('.soc-list .ally').filter({ hasText: guild }), '加入').click();
  await expect(partner.getByRole('heading', { name: guild + ' · 2 人' })).toBeVisible();
  await expect(member(partner, leader)).toContainText('盟主');
  await expect(partner.locator('.soc-hall .footnote')).toContainText('好友 0 人');
  await chat(partner, '战盟', reply);
  await expect(channels.getByText(greeting)).toHaveCount(0);

  await resume(page, leader);
  await button(page, '社交').click();
  await expect(member(page, ally)).toContainText('成员');
  await expect(page.getByText(reply)).toHaveCount(0);
  await button(page.locator('.soc-chat'), '战盟').click();
  await expect(page.getByText(reply)).toBeVisible();
  await button(page, '挑战首领').click();
  await expect(member(page, ally)).toContainText('战盟');
  await button(member(page, ally), '邀请').click();
  await expect(member(page, ally)).toContainText('等待同意');

  await resume(partner, ally);
  await partner.getByRole('button', { name: /^挑战首领/ }).click();
  await button(member(partner, leader), '同意').click();
  await expect(member(partner, leader)).toContainText('已入队');
  await resume(page, leader);
  await page.getByRole('button', { name: /^挑战首领/ }).click();
  await button(page, '组队挑战').click();
  const won = dialog(page, '讨伐成功');
  await expect(won.getByText(leader, { exact: true })).toBeVisible();
  await expect(won.getByText(ally, { exact: true })).toBeVisible();
  await button(won, '返回队伍').click();
  await expect(page.locator('.soc-dragon b')).toHaveText('2 / 3');
  await button(page, '返回 · 首领挑战').click();
  await button(page, '社交').click();
  await leave(page, guild);
  await button(page.locator('.soc-chat'), '战盟').click();
  await expect(page.getByRole('textbox', { name: '战盟频道' })).toBeDisabled();
  await expect(page.getByText(reply)).toHaveCount(0);

  await resume(partner, ally);
  await partner.getByRole('button', { name: /^挑战首领/ }).click();
  await expect(partner.locator('.soc-dragon b')).toHaveText('2 / 3');
  await expect(member(partner, leader)).toHaveCount(0);
  await button(partner, '返回 · 首领挑战').click();
  await button(partner, '社交').click();
  await expect(member(partner, ally)).toContainText('盟主');
  await leave(partner, guild);
  await resume(page, leader);
  await button(page, '社交').click();
  await expect(button(page, '创建战盟')).toBeVisible();
  await expect(page.getByText(guild, { exact: true })).toHaveCount(0);
});

// 在同一张收益弹窗里读取击杀数和宠粮，避免把喂养期间的挂机产出算进消耗。
async function foodSnapshot(page) {
  await button(page, '挂机收益').click();
  const report = dialog(page, '挂机收益');
  const kills = Number((await report.getByText(/已击杀/).innerText()).match(/已击杀\s*(\d+)/)[1]);
  const food = await amount(report.locator('.stat').filter({ hasText: '宠粮' }).locator('b'));
  await button(report, '关闭').click();
  return { kills, food };
}

test('宠物 · 喂养消耗宠粮，绑定钻石单独扣除，刷新保留等级与出战状态', async ({ page }) => {
  const name = await start(page, '剑士');
  const before = await foodSnapshot(page);
  const diamonds = await amount(balance(page, '钻石'));
  const bound = await amount(balance(page, '绑定钻石'));
  await button(page, '宠物').click();
  const fox = page.getByRole('article').filter({ hasText: '赤焰灵狐' });
  await button(fox, '出战').click();
  await expect(button(fox, '已出战')).toBeDisabled();
  await button(fox, '喂养 · 2 宠粮').click();
  await expect(fox.getByRole('heading')).toContainText('Lv.2');
  await expect(button(fox, '喂养 · 4 宠粮')).toBeEnabled();
  await button(fox, '喂养 · 20 绑定钻石').click();
  await expect(fox.getByRole('heading')).toContainText('Lv.3');
  await resume(page, name);
  const after = await foodSnapshot(page);
  const earned = Math.floor(after.kills / 5) - Math.floor(before.kills / 5);
  expect(after.food).toBe(before.food + earned - 2);
  await expect(balance(page, '绑定钻石')).toHaveText(String(bound - 20));
  await expect(balance(page, '钻石')).toHaveText(String(diamonds));
  await button(page, '宠物').click();
  await expect(fox.getByRole('heading')).toContainText('Lv.3');
  await expect(button(fox, '已出战')).toBeDisabled();
  await expect(button(page.getByRole('article').filter({ hasText: '星霜幼龙' }), '出战')).toBeEnabled();
});

test('阵容 · 挂机达标后原地招募，同屏协战与换主角后装备归属正确', async ({ page }) => {
  const name = await start(page, '剑士');
  const field = page.locator('.battlefield');
  const allies = field.getByRole('group', { name: '协战阵容' });
  await button(page,'背包').click();
  await button(page,'星辉圣剑 +9').click();
  await button(page,'穿戴').click();
  await expect(button(page,'星辉圣剑 +9')).toHaveCount(0);
  await button(page,'返回 · 背包').click();
  await expect(field.locator('.fighter .party-sheet')).toBeVisible();
  await expect(allies).toHaveCount(0);
  await button(page, '角色').click();
  await button(page, '我的阵容 1/3').click();
  const roster = dialog(page, '我的阵容');
  await expect(button(roster, '击杀 12 只后招募')).toBeDisabled();
  // 等服务端真实击杀推进，阵容弹窗应直接更新为可招募。
  await expect(button(roster, '招募新角色')).toBeEnabled({ timeout: 70000 });
  await button(roster, '招募新角色').click();
  await button(dialog(page, '选择新角色'), '魔法师').click();
  const first = roster.locator('.ally').filter({ hasText: '1 · 剑士' });
  const second = roster.locator('.ally').filter({ hasText: '2 · 魔法师' });
  await expect(button(first, '已展示')).toBeDisabled();
  await button(second, '设为主角').click();
  await expect(page.locator('.hero-name')).toContainText('魔法师');
  await expect(button(page, '选择武器')).toBeVisible();
  await button(page, '选择铠甲').click();
  await button(page, '星辉圣铠 +6').click();
  await button(page, '穿戴').click();
  await expect(button(page,'星辉圣铠 +6')).toHaveCount(0);
  await button(page,'返回 · 背包').click();
  const slots = page.locator('.slots');
  await expect(button(slots, '星辉圣铠 +6')).toBeVisible();
  await resume(page, name);
  await expect(button(page, '阵容 2/3')).toBeVisible();
  await expect(field.locator('.fighter .empty-sheet')).toBeVisible();
  await expect(allies.getByRole('img')).toHaveCount(1);
  const knight = allies.getByRole('img', { name: /角色 1 · 剑士 持械/ });
  await expect(knight).toBeVisible();
  await expect(knight.locator('.ally-pose')).toHaveCSS('background-image', /\/idle\/party\.webp/);
  await expect(knight.locator('.ally-guard')).toHaveCount(0);
  await expect(allies.locator('.allies-power')).toHaveText(/^协战战力 \+[1-9][\d,]*$/);
  await button(page, '角色').click();
  await expect(page.locator('.hero-name')).toContainText('魔法师');
  await expect(button(slots, '星辉圣铠 +6')).toBeVisible();
  await button(page, '我的阵容 2/3').click();
  await expect(button(second, '已展示')).toBeDisabled();
  await button(first, '设为主角').click();
  await expect(page.locator('.hero-name')).toContainText('剑士');
  await expect(button(slots, '星辉圣剑 +9')).toBeVisible();
  await expect(button(slots, '选择铠甲')).toBeVisible();
  await button(page, '更换装备').click();
  await expect(button(page,'星辉圣铠 +6')).toHaveCount(0);
  await expect(button(page,'星辉圣剑 +9')).toHaveCount(0);
  await button(page, '返回 · 背包').click();
  await button(page, '前往挂机').click();
  await expect(field.locator('.fighter .party-sheet')).toBeVisible();
  await expect(allies.getByRole('img')).toHaveCount(1);
  const mage = allies.getByRole('img', { name: /角色 2 · 魔法师 徒手 有铠甲/ });
  await expect(mage.locator('.ally-pose')).toHaveCSS('background-image', /\/idle\/unarmed\.webp/);
  await expect(mage.locator('.ally-guard')).toBeVisible();
  await expect(allies).toHaveCount(1);
  // 只计入后排角色的实际战力。一起读取当前帧，避免升级轮询夹在两次读取之间。
  const [personal, subtotal] = await allies.evaluate(group => [
    group.querySelector('[role="img"]').getAttribute('aria-label').split('战力 ')[1],
    group.querySelector('.allies-power b').textContent,
  ]);
  expect(subtotal).toBe('+' + personal);
});
