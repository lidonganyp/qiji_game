const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');

const button = (root, name) => root.getByRole('button', { name, exact: true });
const regions = [
  ['暮松林', 'forest', '赤晶狼王', 'wolfboss'],
  ['寒霜圣殿', 'ice', '寒霜古龙', 'boss'],
  ['熔岩遗迹', 'lava', '熔狱魔君', 'fireboss'],
  ['翡翠树庭', 'grove', '翡翠花后', 'lord4'],
  ['幽烛地牢', 'crypt', '幽链典狱长', 'lord5'],
  ['沉星海都', 'reef', '深潮巨鲸', 'lord6'],
  ['落金沙海', 'dunes', '黄沙法老', 'lord7'],
  ['云端神域', 'sky', '天门圣使', 'lord8'],
  ['赤月要塞', 'citadel', '赤月大公', 'lord9'],
  ['齿轮港湾', 'harbor', '雷舰之主', 'lord10'],
  ['紫晶深窟', 'geode', '晶骸女皇', 'lord11'],
  ['千灯古城', 'lantern', '焚灯巨鬼', 'lord12'],
  ['雾隐龙泽', 'marsh', '玄泽龙君', 'lord13'],
  ['永夜王庭', 'nocturne', '永夜棋王', 'lord14'],
  ['星陨天穹', 'cosmos', '蚀星巨兽', 'lord15'],
];

async function start(page) {
  const name = '远征' + randomUUID().slice(0, 8);
  await page.goto('/idle.html');
  await button(page, '剑士').click();
  await page.getByLabel('角色名').fill(name);
  await button(page, '以剑士启程').click();
  await expect(page.locator('.profile')).toContainText(name);
}

// 从可见界面提取浏览器最终解析的图片，包括渐变下的背景图。路径正确但文件损坏也要失败。
async function images(locator, count = 1) {
  await expect(locator).toHaveCount(count);
  const result = await locator.evaluateAll(async nodes => {
    const sources = new Set();
    const frames = nodes.map(node => {
      const style = getComputedStyle(node);
      const src = style.backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
      const bounds = node.getBoundingClientRect();
      if (!src || !bounds.width || !bounds.height || style.visibility !== 'visible') {
        throw new Error('未显示图片 ' + node.className);
      }
      sources.add(src);
      const position = [style.backgroundPositionX, style.backgroundPositionY];
      const id = Number(node.dataset.catalog);
      const name = node.closest('button')?.getAttribute('aria-label');
      return { file: new URL(src).pathname, id, name, position, size: style.backgroundSize };
    });
    // 一行图标共用同一张图集，只解码一次。
    for (const src of sources) {
      const img = new Image();
      img.src = src;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('图片无有效尺寸 ' + src);
    }
    return frames;
  });
  expect(result).toHaveLength(count);
  return result;
}

async function art(locator, name) {
  const [image] = await images(locator);
  expect(image.file).toBe('/idle/' + name + '.webp');
}

async function chapter(page, offset) {
  await button(page, (offset + 1) + ' – ' + (offset + 3) + ' 章').click();
  const cards = page.locator('.regions').getByRole('article');
  await expect(cards).toHaveCount(3);
  await expect(cards.getByRole('heading')).toHaveText(regions.slice(offset, offset + 3)
    .map(([name], i) => (offset + i + 1) + ' · ' + name));
  return cards;
}

test('背包 · 回收切换品质必须显式选择，重新打开后恢复蓝装', async ({ page }) => {
  await start(page);
  await button(page, '背包').click();
  const open = button(page, '批量回收');
  const panel = page.getByRole('dialog', { name: '批量回收' });
  await open.click();
  for (const quality of ['蓝装', '紫装', '橙装']) {
    await button(panel, quality).click();
    await expect(panel.locator('.tabs .on')).toHaveText(quality);
    await expect(button(panel, '确认回收' + quality)).toBeVisible();
  }
  await button(panel, '取消').click();
  await open.click();
  await expect(panel.locator('.tabs .on')).toHaveText('蓝装');
});

test('远征地图 · 五页预览 15 张场景与 45 个怪物，未开关卡仍能查图鉴', async ({ page }) => {
  await start(page);
  await button(page,'背包').click();
  await button(page,'穿戴').click();
  await expect(page.locator('.grid .gridbtn')).toHaveCount(3);
  await button(page,'返回 · 背包').click();
  await page.getByRole('button', { name: /切换地图/ }).click();
  await expect(page.locator('.chart-pages')).toContainText('/ 45 关');
  for (let offset = 0; offset < 15; offset += 3) {
    const cards = await chapter(page, offset);
    for (let i = 0; i < 3; i++) {
      const card = cards.nth(i);
      await art(card.locator('.place'), regions[offset + i][1]);
      await expect(button(card, '装备图鉴')).toBeEnabled();
      const zones = card.locator('.zone');
      await expect(zones).toHaveCount(3);
      if (offset + i === 0) {
        await expect(zones.first()).toBeEnabled();
        await expect(zones.first()).toContainText('当前');
      } else {
        for (const zone of await zones.all()) await expect(zone).toBeDisabled();
      }
      const sprites = await images(zones.locator('.monsters'), 3);
      for (const [j, sprite] of sprites.entries()) {
        expect(sprite.file).toBe('/idle/' + (offset ? 'pack' + offset / 3 : 'mobs') + '.webp');
        expect(sprite.size).toBe('300% 300%');
        expect(sprite.position).toEqual([j * 50 + '%', i * 50 + '%']);
      }
    }
  }
});

test('装备图鉴 · 逐章切换六阶，核对全部 1170 个装备图标及选中详情', async ({ page }) => {
  await start(page);
  await button(page,'背包').click();
  await button(page,'穿戴').click();
  await expect(page.locator('.grid .gridbtn')).toHaveCount(3);
  await button(page,'返回 · 背包').click();
  await page.getByRole('button', { name: /切换地图/ }).click();
  const suffixes = ['圣剑', '圣铠', '之翼', '战盔', '护手', '战靴', '指环', '吊坠', '长弓', '法杖', '巨剑', '战铠','腿甲'];
  const tierNames = ['初铸', '精制', '铭文', '秘锻', '圣铸', '神话'];
  const codex = page.locator('.codex');
  const grid = codex.locator('.catalog-grid');
  const tiers = codex.locator('.tier-rail').getByRole('button');
  const detail = page.locator('.catalog-detail h2');
  for (let offset = 0; offset < 15; offset += 3) {
    const cards = await chapter(page, offset);
    for (let i = 0; i < 3; i++) {
      const region = offset + i;
      await button(cards.nth(i), '装备图鉴').click();
      await expect(codex.locator('.chapter-title h2')).toHaveText('第 ' + (region + 1) + ' 章 · ' + regions[region][0]);
      await expect(tiers).toHaveText(tierNames);
      for (let tier = 0; tier < 6; tier++) {
        await button(codex, tierNames[tier]).click();
        const entries = grid.getByRole('button');
        await expect(entries).toHaveCount(13);
        const icons = await images(entries.locator('.catalog-icon'), 13);
        const first = (region * 6 + tier) * 12 + 1;
        expect(icons.map(x => x.id)).toEqual(suffixes.map((_, n) => n === 12 ? 1081+region*6+tier : first + n));
        expect(icons.map(x => x.name.slice(-2))).toEqual(suffixes);
        expect([...new Set(icons.map(x => x.file))]).toEqual(['/assets/gear/set-' + (region + 1) + '.svg']);
        expect([...new Set(icons.map(x => x.size))]).toEqual(['1300% 600%']);
        // 浏览器会舍入百分比小数位，比较百分比到小数点后两位即可定位每格。
        const positions = icons.map(x => x.position.map(v => Number(v.slice(0, -1)).toFixed(2) + v.at(-1)));
        expect(positions).toEqual(suffixes.map((_, n) => [(n * 100 / 12).toFixed(2) + '%', (tier * 20).toFixed(2) + '%']));
        // 每页选不同部位，并比对详情和网格的装备编号。
        const slot = (region * 6 + tier) % 13;
        await entries.nth(slot).click();
        await expect(detail).toHaveText(icons[slot].name);
        await expect(page.locator('.catalog-detail .catalog-icon')).toHaveAttribute('data-catalog', String(icons[slot].id));
        await expect(page.locator('.catalog-detail')).toContainText('编号 ' + String(icons[slot].id).padStart(4, '0'));
      }
      await button(page, '返回 · 装备图鉴').click();
    }
  }
});

test('首领 · 15 名首领均可预览，前三名可挑战，后续显示解锁限制', async ({ page }) => {
  await start(page);
  await button(page,'背包').click();
  await button(page,'穿戴').click();
  await expect(page.locator('.grid .gridbtn')).toHaveCount(3);
  await button(page,'返回 · 背包').click();
  await page.getByRole('button', { name: /^挑战首领/ }).click();
  const group = page.locator('.soc-bosses');
  const title = page.locator('.soc-dragon h1');
  const party = page.locator('.soc-party');
  for (let i = 0; i < regions.length; i++) {
    const [, , boss, image] = regions[i];
    if (i && i % 3 === 0) {
      await button(page, '下一组首领').click();
      await expect(title).toHaveText(boss);
    }
    await group.getByRole('button', { name: new RegExp('^' + boss) }).click();
    await expect(title).toHaveText(boss);
    await art(page.locator('.wall .artboard'), image);
    if (i < 3) {
      await expect(button(party, '单人挑战')).toBeEnabled();
      await expect(page.locator('.soc-dragon b')).toHaveText('3 / 3');
    } else {
      await expect(button(party, '尚未解锁')).toBeDisabled();
      await expect(party).toContainText('先解锁' + regions[i][0]);
    }
  }
  for (let i = 0; i < 4; i++) await button(page, '上一组首领').click();
  await expect(title).toHaveText('赤晶狼王');
  await button(party, '单人挑战').click();
  await button(page.getByRole('dialog', { name: '讨伐成功' }), '返回队伍').click();
  await expect(page.locator('.soc-dragon b')).toHaveText('2 / 3');
});

test('资源副本 · 四项独立发奖与扣次，刷新后保留，装备秘藏耗尽时禁止重复挑战', async ({ page }) => {
  await start(page);
  await button(page,'背包').click();
  await button(page,'穿戴').click();
  await expect(page.locator('.grid .gridbtn')).toHaveCount(3);
  await button(page,'返回 · 背包').click();
  await button(page, '角色').click();
  await button(page, '选择铠甲').click();
  await button(page, '星辉圣铠 +6').click();
  await button(page, '穿戴').click();
  await expect(button(page,'星辉圣铠 +6')).toHaveCount(0);
  await button(page,'返回 · 背包').click();
  await button(page, '前往挂机').click();
  await button(page, '副本试炼').click();
  const rooms = [
    ['金库护送', 'escort', 3, '金币 +20,000'],
    ['经验试炼', 'study', 3, '每人经验 +1,800'],
    ['材料深渊', 'mine', 2, '强化石 +10 · 宝石 +3 · 宠粮 +4 · 幸运宝石 +3 · 强化保护符 +1 · 升品石 +1'],
    ['装备秘藏', 'vault', 1, '装备 +3'],
  ];
  const choices = page.locator('.room-choices');
  const trial = page.locator('.trial');
  await expect(choices.getByRole('button')).toHaveCount(7);
  for (const [name, image, max, reward] of rooms) {
    await button(choices, name).click();
    await expect(trial).toContainText(name);
    await expect(trial).toContainText(max + ' / ' + max);
    await expect(trial.locator('.supply strong')).toHaveText(reward);
    await art(page.locator('.wall .artboard'), image);
    await button(trial, '发起挑战').click();
    const won = page.getByRole('dialog', { name: '挑战成功' });
    await expect(won).toContainText(reward);
    await expect(won.locator('.drops .tile')).toHaveCount(name === '装备秘藏' ? 3 : 0);
    if (name === '装备秘藏') {
      const prizes = await images(won.locator('.drops .catalog-icon'), 3);
      expect(prizes.every(x => ((x.id >= 1 && x.id <= 72)||(x.id>=1081 && x.id<=1086)) && x.file === '/assets/gear/set-1.svg')).toBe(true);
    }
    await button(won, '返回副本').click();
    await expect(trial).toContainText((max - 1) + ' / ' + max);
  }
  await page.reload();
  await button(page, '副本试炼').click();
  await expect(trial).toContainText('3 / 3 次');
  for (const [name, , max] of rooms) {
    await button(choices, name).click();
    await expect(trial).toContainText((max - 1) + ' / ' + max);
  }
  await expect(button(trial, '今日次数已用完')).toBeDisabled();
});
