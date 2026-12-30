const { expect } = require('@playwright/test');

/** 走完「游客登录 → 选职业 → 进入地图」 */
async function bootToWorld(page, { classId = 'sword', name = '' } = {}) {
  await page.goto('/');
  const startBtn = page.locator('[data-testid="auth-start"]');
  await expect(startBtn).toBeVisible({ timeout: 30000 });
  if (name) await page.locator('[data-testid="auth-name"]').fill(name);
  await startBtn.click();

  const classCard = page.locator(`[data-testid="class-${classId}"]`);
  await expect(classCard).toBeVisible({ timeout: 20000 });
  await classCard.click();

  await page.waitForFunction(() => window.__qiji?.getSnapshot?.()?.ready === true, null, { timeout: 25000 });
  await expect(page.locator('[data-testid="hud-level"]')).toBeVisible();
}

function snapshot(page) {
  return page.evaluate(() => window.__qiji.getSnapshot());
}

function stats(page) {
  return page.evaluate(() => window.__qiji.session.stats);
}

function damageLog(page) {
  return page.evaluate(() => window.__qiji.getDamageLog());
}

/** 走到最近怪物身边（服务端攻击距离 120，走到 110 内）并锁定 */
async function approachNearestMonster(page, untouched = false) {
  const ok = await page.evaluate((fresh) => {
    const w = window.__qiji.world;
    // 串行用例共用一张地图，上一名玩家可能已经打伤了离出生点最近的怪物。
    const distance = entry => Math.hypot(entry.sprite.x-w.selfSprite.x,entry.sprite.y-w.selfSprite.y);
    const m = fresh ? [...w.entities.values()]
      .filter(e => e.data.kind === 'monster' && e.sprite && e.data.hp > 0 && e.data.hp === e.data.maxHp)
      .sort((a,b) => distance(a)-distance(b))[0] : w.nearestMonster(4000);
    if (!m) return false;
    window.__qijiTarget = m.data.id;
    w.moveTo(m.sprite.x, m.sprite.y);
    return true;
  }, untouched);
  if (!ok) return false;
  await page.waitForFunction(() => {
    const w = window.__qiji.world;
    const m = w.entities.get(window.__qijiTarget);
    if (!m || !m.sprite) return false;
    return Math.hypot(m.sprite.x - w.selfSprite.x, m.sprite.y - w.selfSprite.y) <= 110;
  }, null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => {
    const w = window.__qiji.world;
    w.setTarget(window.__qijiTarget);
    w.lastAttackSent = 0;
  });
  return true;
}

/** 等待一条新的"自己造成"的 combat:damage，并返回该事件 */
async function waitForOwnDamage(page, timeout = 20000) {
  const before = await page.evaluate(() => {
    const w = window.__qiji.world;
    return window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId).length;
  });
  await page.waitForFunction((n) => {
    const w = window.__qiji.world;
    return window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId).length > n;
  }, before, { timeout });
  return page.evaluate(() => {
    const w = window.__qiji.world;
    const list = window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId);
    return list[list.length - 1];
  });
}

/** 击杀一只怪：靠近 → 锁定 → 等待 combat:death */
async function killOneMonster(page, untouched = false) {
  const before = await page.evaluate(() => window.__qiji.net.eventsOf('combat:death').length);
  expect(await approachNearestMonster(page, untouched), '没有可用的目标怪物').toBe(true);
  try {
    await page.waitForFunction((n) => {
      return window.__qiji.net.eventsOf('combat:death').slice(n).some(e =>
        e.targetId === window.__qijiTarget && e.killerId === window.__qiji.world.selfId);
    }, before, { timeout: 40000 });
  } catch (err) {
    const diag = await page.evaluate(() => {
      const w = window.__qiji.world;
      const target = w.entities.get(window.__qijiTarget);
      return {
        selfId: w.selfId,
        targetId: w.targetId,
        target: target ? { x: Math.round(target.sprite.x), y: Math.round(target.sprite.y), hp: target.data.hp } : null,
        self: { x: Math.round(w.selfSprite.x), y: Math.round(w.selfSprite.y) },
        hp: window.__qiji.session.stats?.hp,
        path: w.path?.length,
        hits: window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId).length,
        deaths: window.__qiji.net.eventsOf('combat:death').length,
        loot: window.__qiji.net.eventsOf('loot:spawn').length,
        entities: w.entities.size,
      };
    });
    throw new Error(`击杀超时：${JSON.stringify(diag)}（原错误 ${err.message}）`, { cause: err });
  }
}

/** 击杀直到出现掉落，返回 GroundItem */
async function killUntilLoot(page, maxKills = 6) {
  for (let i = 0; i < maxKills; i++) {
    const lootCount = await page.evaluate(() => window.__qiji.net.eventsOf('loot:spawn').length);
    if (lootCount > 0) break;
    await killOneMonster(page, true);
    await page.waitForTimeout(300);
  }
  const loot = await page.evaluate(() => {
    const list = window.__qiji.net.eventsOf('loot:spawn');
    return list[list.length - 1] || null;
  });
  expect(loot, '连续击杀后仍未掉落装备').toBeTruthy();
  expect(loot.ownerId, '满血怪物的掉落应归首击账号').toBe(await page.evaluate(() => window.__qiji.session.userId));
  return loot;
}

// 本地精灵每帧移动，但位置约 100ms 上报一次。等待服务端也确认走近，
// 避免先发出拾取请求时服务端仍按上一帧的位置判断距离。
async function waitForPickupRange(page, target) {
  await page.waitForFunction(({ x, y }) => {
    const { world, net } = window.__qiji;
    const server = net.eventsOf('world:move').at(-1)?.entities.find(e => e.id === world.selfId);
    const close = p => p && Math.hypot(p.x - x, p.y - y) <= 50;
    return close(world.selfSprite) && close(server);
  }, target, { timeout: 20000 });
}

/** 走到掉落点并拾取 */
async function walkToAndPickup(page, lootId) {
  const target = await page.evaluate((id) => {
    const w = window.__qiji.world;
    const list = window.__qiji.net.eventsOf('loot:spawn');
    const g = list.find(item => item.id === id);
    if (!g) return null;
    w.moveTo(g.x, g.y);
    return { x: g.x, y: g.y };
  }, lootId);
  expect(target, '找不到掉落物').toBeTruthy();
  await waitForPickupRange(page, target);
  const ack = await page.evaluate(async (id) => window.__qiji.net.request('loot:pickup', { id }), lootId);
  return ack;
}

/** 记录控制台错误（过滤网络噪音） */
function collectErrors(page) {
  const errors = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/favicon|WebSocket|socket\.io|Failed to load resource/i.test(t)) return;
    errors.push(t);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

module.exports = {
  bootToWorld, snapshot, stats, damageLog, approachNearestMonster,
  waitForOwnDamage, killOneMonster, killUntilLoot, waitForPickupRange, walkToAndPickup, collectErrors,
};
