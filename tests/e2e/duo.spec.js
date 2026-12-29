const { test, expect } = require('@playwright/test');
const { bootToWorld, snapshot, approachNearestMonster, killUntilLoot } = require('./helpers');

test.describe.configure({ mode: 'serial' });

/** 双人：同图互见移动与攻击、伤害数字隔离、掉落归属保护 */
test.describe('切片：双人联机', () => {
  test('9. 两个玩家互相看到移动与攻击', async ({ browser }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await bootToWorld(pageA, { name: '甲侠' });
    await bootToWorld(pageB, { name: '乙侠' });

    const idA = (await snapshot(pageA)).selfId;
    const idB = (await snapshot(pageB)).selfId;

    await pageA.waitForFunction((id) => {
      return window.__qiji.getSnapshot().entities.some(e => e.id === id);
    }, idB, { timeout: 15000 });
    await pageB.waitForFunction((id) => {
      return window.__qiji.getSnapshot().entities.some(e => e.id === id);
    }, idA, { timeout: 15000 });

    // A 移动，B 看到位置变化
    const beforeY = await pageB.evaluate((id) => {
      const e = window.__qiji.getSnapshot().entities.find(x => x.id === id);
      return e ? e.y : null;
    }, idA);
    await pageA.keyboard.down('s');
    await pageA.waitForTimeout(800);
    await pageA.keyboard.up('s');
    await pageB.waitForFunction(({ id, y }) => {
      const e = window.__qiji.getSnapshot().entities.find(x => x.id === id);
      return e && Math.abs(e.y - y) > 20;
    }, { id: idA, y: beforeY }, { timeout: 8000 });

    // A 攻击：B 收到 combat:damage 广播
    // 先挂远端动作记录器，验证 B 能看到 A 的攻击动画（issue #1）
    await pageB.evaluate(() => {
      window.__remoteAttacks = [];
      window.__qiji.world.net.on('combat:action', (p) => {
        const entry = window.__qiji.world.entities.get(p.sourceId);
        window.__remoteAttacks.push({ sourceId: p.sourceId, dir: p.dir, anim: entry?.animKey || null });
      });
    });
    await approachNearestMonster(pageA);
    await pageB.waitForFunction((id) => {
      return window.__qiji.net.eventsOf('combat:damage').some(e => e.sourceId === id);
    }, idA, { timeout: 20000 });

    const remoteAttacks = await pageB.evaluate(() => window.__remoteAttacks);
    const action = remoteAttacks.find(e => e.sourceId === idA);
    expect(action, 'B 未收到 A 的 combat:action').toBeTruthy();
    expect(action.anim || '', 'B 的 A 角色未播放攻击动画').toContain('/attack');

    // 攻击动作结束后回到 idle/walk，不会卡在 attack 帧
    await pageB.waitForTimeout(800);
    const animAfter = await pageB.evaluate((id) => window.__qiji.world.entities.get(id)?.animKey || '', idA);
    expect(animAfter).not.toContain('/attack');

    // A 的伤害数字不出现在 B 的界面上（B 自己被打的数字允许存在）
    const bDamage = await pageB.evaluate(() => window.__qiji.getSnapshot().damage);
    const aDamage = await pageA.evaluate(() => window.__qiji.getSnapshot().damage);
    expect(aDamage.filter(d => d.sourceId === idA).length).toBeGreaterThan(0);
    expect(bDamage.filter(d => d.sourceId === idA).length).toBe(0);

    await ctxA.close();
    await ctxB.close();
  });

  test('10. 掉落归属首击玩家，非归属者拾取被拒', async ({ browser }) => {
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await bootToWorld(pageA, { name: '首击者' });
    const loot = await killUntilLoot(pageA);

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await bootToWorld(pageB, { name: '路人' });

    // B 走到掉落物旁（掉落物由 room:join 快照同步）
    const target = await pageB.evaluate((id) => {
      const sprite = window.__qiji.world.lootSprites.get(id);
      if (!sprite) return null;
      window.__qiji.world.moveTo(sprite.x, sprite.y);
      return { x: sprite.x, y: sprite.y };
    }, loot.id);
    expect(target, 'B 未同步到掉落物').toBeTruthy();
    await pageB.waitForFunction(({ x, y }) => {
      const w = window.__qiji.world;
      return Math.hypot(w.selfSprite.x - x, w.selfSprite.y - y) <= 50;
    }, target, { timeout: 20000 });

    const denied = await pageB.evaluate(async (id) => window.__qiji.net.request('loot:pickup', { id }), loot.id);
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('protected');

    // 首击者走到掉落点后可以拾取
    await pageA.evaluate((id) => {
      const g = window.__qiji.net.eventsOf('loot:spawn').find(x => x.id === id);
      if (g) window.__qiji.world.moveTo(g.x, g.y);
    }, loot.id);
    await pageA.waitForFunction((id) => {
      const w = window.__qiji.world;
      const g = window.__qiji.net.eventsOf('loot:spawn').find(x => x.id === id);
      return g && Math.hypot(w.selfSprite.x - g.x, w.selfSprite.y - g.y) <= 50;
    }, loot.id, { timeout: 20000 });
    const allowed = await pageA.evaluate(async (id) => window.__qiji.net.request('loot:pickup', { id }), loot.id);
    const ownerInfo = await pageA.evaluate((id) => {
      const g = window.__qiji.net.eventsOf('loot:spawn').find(x => x.id === id);
      return { selfId: window.__qiji.world.selfId, ownerId: g?.ownerId, protectUntil: g?.protectUntil, now: Date.now() };
    }, loot.id);
    expect(allowed.ok, `${JSON.stringify(allowed)} ${JSON.stringify(ownerInfo)}`).toBe(true);

    await ctxA.close();
    await ctxB.close();
  });

  test('11. A 关闭页面后 B 看到的在线人数降为 1（不含断线宽限玩家）', async ({ browser }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await bootToWorld(pageA, { name: '离线者' });
    await bootToWorld(pageB, { name: '留守者' });

    const online = () => pageB.evaluate(() => Number(document.querySelector('[data-testid="online-count"]').textContent));
    await expect.poll(online, { timeout: 10000 }).toBe(2);

    await ctxA.close();

    await expect.poll(online, { timeout: 15000 }).toBe(1);
    await ctxB.close();
  });
});
