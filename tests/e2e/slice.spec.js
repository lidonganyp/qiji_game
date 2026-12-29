const { test, expect } = require('@playwright/test');
const {
  bootToWorld, snapshot, stats, approachNearestMonster,
  killUntilLoot, walkToAndPickup, collectErrors,
} = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('切片：登录 / 移动 / 战斗 / 资产 / 存档', () => {
  test('1. 游客登录 → 选职业 → 进入地图（≤30 秒）', async ({ page }) => {
    const started = Date.now();
    const errors = collectErrors(page);
    await bootToWorld(page, { classId: 'sword' });
    const elapsed = Date.now() - started;
    expect(elapsed, `登录耗时 ${elapsed}ms`).toBeLessThan(30000);

    const snap = await snapshot(page);
    expect(snap.ready).toBe(true);
    expect(snap.self).toBeTruthy();
    expect(snap.entities.filter(e => e.kind === 'monster').length).toBeGreaterThan(0);

    const hud = await stats(page);
    expect(hud.level).toBe(1);
    expect(hud.maxHp).toBeGreaterThan(0);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('2. WASD 移动：位置变化并由服务端确认', async ({ page }) => {
    await bootToWorld(page);
    const before = await snapshot(page);
    await page.keyboard.down('w');
    await page.waitForTimeout(700);
    await page.keyboard.up('w');
    await page.waitForTimeout(400);
    const after = await snapshot(page);
    expect(after.self.y).toBeLessThan(before.self.y);
    // 服务端广播里自己的位置应与客户端一致（容差 24px）
    const serverSelf = await page.evaluate((id) => {
      const batches = window.__qiji.net.eventsOf('world:move');
      const last = batches[batches.length - 1];
      return last?.entities?.find(e => e.id === id) || null;
    }, after.selfId);
    expect(serverSelf).toBeTruthy();
    expect(Math.abs(serverSelf.y - after.self.y)).toBeLessThanOrEqual(24);
  });

  test('3. 点击地面移动，点击障碍自动绕行且不会进入碰撞格', async ({ page }) => {
    await bootToWorld(page);
    const canvas = page.locator('canvas');
    const box = await canvas.boundingBox();
    const start = await snapshot(page);
    // 点击玩家右侧约 180px 处（屏幕坐标 ≈ 世界坐标，相机居中时）
    await page.mouse.click(box.x + box.width / 2 + 180, box.y + box.height / 2);
    await page.waitForTimeout(1800);
    const moved = await snapshot(page);
    expect(Math.hypot(moved.self.x - start.self.x, moved.self.y - start.self.y)).toBeGreaterThan(30);

    // 终点必须可行走
    const walkable = await page.evaluate(() => {
      const w = window.__qiji.world;
      return w.isWalkable(w.selfSprite.x, w.selfSprite.y);
    });
    expect(walkable).toBe(true);

    // 直接点击一块碰撞格：应绕行且不卡在障碍里
    const blockedTarget = await page.evaluate(() => {
      const w = window.__qiji.world;
      for (const key of w.blockedTilesSample || []) {
        const [tx, ty] = key.split(',').map(Number);
        return { x: tx * w.map.tileWidth + 16, y: ty * w.map.tileHeight + 16 };
      }
      return null;
    });
    if (blockedTarget) {
      await page.evaluate(({ x, y }) => window.__qiji.world.moveTo(x, y), blockedTarget);
      await page.waitForTimeout(1500);
      const after = await page.evaluate(() => {
        const w = window.__qiji.world;
        return { walkable: w.isWalkable(w.selfSprite.x, w.selfSprite.y) };
      });
      expect(after.walkable).toBe(true);
    }
  });

  test('4. 伤害飘字 === 服务端 combat:damage.amount（连续 20 次：自己造成 + 自己受到）', async ({ page }) => {
    test.setTimeout(150000);
    await bootToWorld(page);
    const displayed = () => page.evaluate(() => {
      const w = window.__qiji.world;
      return window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId || e.targetId === w.selfId).length;
    });

    const deadline = Date.now() + 90000;
    while (Date.now() < deadline && (await displayed()) < 20) {
      await approachNearestMonster(page);
      await page.waitForTimeout(900);
    }

    const check = await page.evaluate(() => {
      const w = window.__qiji.world;
      const visible = window.__qiji.getDamageLog().filter(e => e.sourceId === w.selfId || e.targetId === w.selfId);
      const client = window.__qiji.getSnapshot().damage;
      const n = Math.min(visible.length, client.length, 20);
      const pairs = [];
      for (let i = 0; i < n; i++) {
        const srv = visible[visible.length - n + i];
        const cli = client[client.length - n + i];
        pairs.push({
          srvAmount: srv.amount,
          cliAmount: cli.amount,
          critMatch: srv.crit === cli.crit,
          targetMatch: srv.targetId === cli.targetId,
        });
      }
      return { totalServer: visible.length, totalClient: client.length, pairs };
    });

    expect(check.totalServer, '可见伤害事件不足 20 次').toBeGreaterThanOrEqual(20);
    expect(check.totalClient).toBeGreaterThanOrEqual(20);
    expect(check.pairs.length).toBe(20);
    check.pairs.forEach((p, i) => {
      expect(p.cliAmount, `第 ${i + 1} 次飘字与服务端不一致`).toBe(p.srvAmount);
      expect(p.critMatch).toBe(true);
      expect(p.targetMatch).toBe(true);
    });
  });

  test('5. 击杀 → 掉落 → 拾取 → 背包 +1', async ({ page }) => {
    await bootToWorld(page);
    const loot = await killUntilLoot(page);
    const before = await snapshot(page);
    const ack = await walkToAndPickup(page, loot.id);
    expect(ack.ok, JSON.stringify(ack)).toBe(true);
    expect(ack.item.id).toBe(loot.item.id);
    await page.waitForTimeout(300);
    const after = await snapshot(page);
    expect(after.self.inventory.length).toBe(before.self.inventory.length + 1);
    const hudCount = await page.locator('[data-testid="inv-count"]').textContent();
    expect(Number(hudCount)).toBe(after.self.inventory.length);
  });

  test('6. 穿戴装备：属性面板与服务端 player:stats 一致', async ({ page }) => {
    await bootToWorld(page);
    const loot = await killUntilLoot(page);
    const ack = await walkToAndPickup(page, loot.id);
    expect(ack.ok).toBe(true);

    const beforePower = (await stats(page)).power;
    const itemId = ack.item.id;
    const equipAck = await page.evaluate(async (id) => window.__qiji.net.request('equip:set', { itemId: id }), itemId);
    expect(equipAck.ok, JSON.stringify(equipAck)).toBe(true);

    await page.waitForFunction(() => window.__qiji.net.eventsOf('player:stats').length > 0, null, { timeout: 10000 });
    const serverStats = await page.evaluate(() => {
      const list = window.__qiji.net.eventsOf('player:stats');
      return list[list.length - 1];
    });
    const hudStats = await page.evaluate(() => window.__qiji.hud.stats);
    expect(hudStats.stats.atk).toBe(serverStats.stats.atk);
    expect(hudStats.stats.maxHp).toBe(serverStats.stats.maxHp);
    expect(hudStats.power).toBe(serverStats.power);
    expect(serverStats.power).toBeGreaterThan(beforePower);

    // 角色面板打开后展示已穿戴装备（按掉落物品实际槽位断言）
    await page.keyboard.press('c');
    await expect(page.locator('[data-testid="panel-character"]')).toHaveClass(/open/);
    const slotText = await page.locator(`[data-testid="equip-slot-${ack.item.slot}"]`).textContent();
    expect(slotText).toContain(ack.item.name);
  });

  test('7. 服务端自动存档：刷新后等级/金币/背包一致', async ({ page }) => {
    await bootToWorld(page);
    const saveAckBefore = await page.evaluate(() => window.__qiji.net.eventsOf('save:ack').length);
    const loot = await killUntilLoot(page);
    await walkToAndPickup(page, loot.id);
    const before = await snapshot(page);
    const beforeStats = await stats(page);

    // 等一次"本次操作之后"的服务端自动存档（测试配置 3s 一次）
    await page.waitForFunction((n) => window.__qiji.net.eventsOf('save:ack').length > n, saveAckBefore, { timeout: 20000 });
    await page.reload();
    await page.waitForFunction(() => window.__qiji?.getSnapshot?.().ready === true, null, { timeout: 30000 });
    await page.waitForTimeout(500);

    const after = await snapshot(page);
    const afterStats = await stats(page);
    expect(afterStats.level).toBe(beforeStats.level);
    expect(afterStats.gold).toBe(beforeStats.gold);
    expect(after.self.inventory.length).toBe(before.self.inventory.length);
    expect(after.self.inventory.map(i => i.id).sort()).toEqual(before.self.inventory.map(i => i.id).sort());
    expect(after.self.x).toBeGreaterThan(0);
    expect(after.self.y).toBeGreaterThan(0);
  });

  test('8. 真实断开 WebSocket 5 秒后重连，位置不漂移且进度保持', async ({ page }) => {
    await bootToWorld(page);
    const before = await snapshot(page);
    const beforeStats = await stats(page);

    // 真实断开传输层（非 context.setOffline 假断网）：下一次自动重连延迟 5s
    await page.evaluate(() => {
      const socket = window.__qiji.net.socket;
      socket.io.reconnectionDelay(5000);
      socket.io.reconnectionDelayMax(5000);
      socket.io.engine.transport.close();
    });
    await page.waitForFunction(() => window.__qiji.net.socket.connected === false, null, { timeout: 10000 });

    // 断线期间继续请求寻路：旧实现在本地继续移动并缓存 move:input，重连后造成漂移
    await page.evaluate(() => {
      const w = window.__qiji.world;
      w.moveTo(w.selfSprite.x + 600, w.selfSprite.y);
    });
    await page.waitForTimeout(5200);

    await page.waitForFunction(() => window.__qiji.net.socket.connected === true, null, { timeout: 30000 });
    await page.waitForFunction(() => window.__qiji.getSnapshot().ready === true, null, { timeout: 20000 });
    await page.waitForTimeout(1000);

    const after = await snapshot(page);
    const afterStats = await stats(page);
    expect(afterStats.level).toBe(beforeStats.level);
    expect(after.self.inventory.length).toBe(before.self.inventory.length);
    // 客户端位置以 room:join 快照为准，不应因断线期间的本地寻路/缓存输入而漂移
    expect(Math.hypot(after.self.x - before.self.x, after.self.y - before.self.y)).toBeLessThan(120);
    // 服务端广播位置与客户端一致（无未纠正的漂移）
    const serverSelf = await page.evaluate((id) => {
      const batches = window.__qiji.net.eventsOf('world:move');
      const last = batches[batches.length - 1];
      return last?.entities?.find(e => e.id === id) || null;
    }, after.selfId);
    expect(serverSelf, '未收到重连后的位置广播').toBeTruthy();
    expect(Math.hypot(serverSelf.x - after.self.x, serverSelf.y - after.self.y)).toBeLessThan(30);
  });

  test('9. 断线超过宽限期后重开：回到出生点并满血', async ({ page, context }) => {
    await bootToWorld(page);
    const spawn = await page.evaluate(() => window.__qiji.world.spawnPoint);
    await page.keyboard.down('d');
    await page.waitForTimeout(900);
    await page.keyboard.up('d');
    await page.waitForTimeout(500);
    const before = await snapshot(page);
    expect(Math.hypot(before.self.x - spawn.x, before.self.y - spawn.y)).toBeGreaterThan(40);
    const beforeStats = await stats(page);

    await page.close();
    // 测试环境宽限期 8s，等 9.5s 让服务端回收实体
    await new Promise(r => setTimeout(r, 9500));

    const reopened = await context.newPage();
    await reopened.goto('/');
    await reopened.waitForFunction(() => window.__qiji?.getSnapshot?.().ready === true, null, { timeout: 30000 });
    await reopened.waitForTimeout(500);
    const after = await snapshot(reopened);
    const afterStats = await stats(reopened);
    expect(Math.hypot(after.self.x - spawn.x, after.self.y - spawn.y)).toBeLessThan(60);
    expect(afterStats.hp).toBe(afterStats.maxHp);
    expect(afterStats.level).toBe(beforeStats.level);
    await reopened.close();
  });
});
