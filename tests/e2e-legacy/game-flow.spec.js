// @ts-check
/**
 * 真实流程 e2e：用例断言状态与接口结果，而不是只截图。
 * 覆盖：游客试玩、账号注册与存档同步、掉落/装备契约、商店消耗品、排行榜不造假、
 *       新系统（每日/成就/伙伴/转生/聊天）、熔炉 30 层封顶与阶段 BOSS、背包上限。
 */
const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const API_PORT = 3210;
const ROOT = path.join(__dirname, '..', '..');

let apiProc = null;
let apiTmpDir = null;

/** 启动一个独立的测试 API 服务（临时数据库），避免污染开发库 */
async function startApiServer() {
  apiTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qiji-e2e-'));
  apiProc = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(API_PORT),
      DB_PATH: path.join(apiTmpDir, 'e2e.db'),
      JWT_SECRET: 'e2e-secret',
    },
    stdio: 'ignore',
  });
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${API_PORT}/api/leaderboard`);
      if (r.status === 401 || r.ok) return;
    } catch (e) { /* 还没起来 */ }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('测试 API 服务未启动');
}

test.beforeAll(async () => {
  await startApiServer();
});

test.afterAll(async () => {
  if (apiProc) apiProc.kill();
  if (apiTmpDir) {
    try { fs.rmSync(apiTmpDir, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }
  }
});

/** 把页面的 /api 请求转发到测试 API 服务，并屏蔽 socket.io */
async function useApiProxy(page) {
  await page.route('**/socket.io/**', route => route.abort());
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const target = `http://127.0.0.1:${API_PORT}${url.pathname}${url.search}`;
    const headers = { ...req.headers() };
    delete headers.host;
    const init = { method: req.method(), headers };
    if (!['GET', 'HEAD'].includes(req.method())) init.body = req.postDataBuffer() || undefined;
    try {
      const resp = await fetch(target, init);
      const buf = Buffer.from(await resp.arrayBuffer());
      const outHeaders = {};
      resp.headers.forEach((v, k) => {
        if (k.toLowerCase() !== 'content-encoding') outHeaders[k] = v;
      });
      await route.fulfill({ status: resp.status, headers: outHeaders, body: buf });
    } catch (e) {
      await route.fulfill({ status: 502, body: JSON.stringify({ error: 'proxy failed' }) });
    }
  });
}

/** 打开页面并等待游戏初始化完成 */
async function boot(page) {
  await page.goto('/');
  await page.waitForFunction(
    () => window.game && window.game.scene && window.game.scene.getCurrentName() !== '',
    null,
    { timeout: 30000 }
  );
  await page.waitForTimeout(700);
}

async function sceneName(page) {
  return page.evaluate(() => window.game.scene.getCurrentName());
}

async function waitScene(page, name, timeout = 20000) {
  await page.waitForFunction(
    (n) => window.game.scene && window.game.scene.getCurrentName() === n,
    name,
    { timeout }
  );
  await page.waitForTimeout(400);
}

/** 跳转场景：SceneManager 在过渡动画期间会静默忽略 goto，所以这里重试直到生效 */
async function gotoScene(page, name, params = {}) {
  for (let i = 0; i < 25; i++) {
    const cur = await page.evaluate(() => window.game.scene.getCurrentName());
    if (cur === name) {
      await page.waitForTimeout(300);
      return;
    }
    await page.evaluate(([n, p]) => { window.game.scene.goto(n, p); }, [name, params]);
    await page.waitForTimeout(300);
  }
  await waitScene(page, name);
}

/**
 * 在当前场景里找到文本完全匹配、可见且在舞台内的 Text，取其包围盒中心点击。
 * 这样用例不依赖具体坐标，布局调整后仍然有效。
 * 场景常有淡入动画，这里重试若干次再判定失败。
 */
async function clickText(page, text, wait = 400) {
  const findPos = () => page.evaluate((t) => {
    const scene = window.game.scene._current;
    if (!scene) return null;
    const hits = [];
    const walk = (node) => {
      if (!node) return;
      if (typeof node.text === 'string' && node.text === t) hits.push(node);
      const kids = node.children || [];
      for (const k of kids) walk(k);
    };
    walk(scene.container);
    for (const h of hits) {
      let visible = true;
      let n = h;
      while (n) {
        if (n.visible === false || n.destroyed) { visible = false; break; }
        n = n.parent;
      }
      if (!visible) continue;
      const b = h.getBounds();
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      if (cx >= 0 && cx <= 750 && cy >= 0 && cy <= 1334) return { x: cx, y: cy };
    }
    return null;
  }, text);

  let pos = null;
  for (let i = 0; i < 12; i++) {
    pos = await findPos();
    if (pos) break;
    await page.waitForTimeout(250);
  }
  expect(pos, `未找到可点击文本：${text}`).not.toBeNull();
  await page.locator('canvas').click({ position: { x: pos.x, y: pos.y } });
  await page.waitForTimeout(wait);
}

/** 收集 console.error（过滤掉与业务无关的噪音） */
function collectErrors(page) {
  const errors = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/favicon|socket\.io|WebSocket|Failed to load resource/i.test(t)) return;
    errors.push(t);
  });
  return errors;
}

/** 走一遍"游客试玩 → 建角 → 主城" */
async function bootGuest(page) {
  await boot(page);
  expect(await sceneName(page)).toBe('login');
  await clickText(page, '游客试玩');
  await waitScene(page, 'createChar');
  // 建角场景用 DOM 输入框收集昵称：先聚焦再回车提交
  await page.locator('input').first().click();
  await page.keyboard.press('Enter');
  await waitScene(page, 'main');
  expect(await page.evaluate(() => window.game.state.isGuest())).toBe(true);
}

/** 在熔炉打一场并等待击杀数增加 */
async function fightOnce(page) {
  const kills = await page.evaluate(() => window.game.state.get('totalKills'));
  await clickText(page, '挑战', 200);
  await page.waitForFunction(
    (k) => window.game.state.get('totalKills') > k,
    kills,
    { timeout: 60000 }
  );
}

test.describe.serial('游戏主流程', () => {
  test('游客试玩：建角 → 熔炉战斗 → 本地存档', async ({ page }) => {
    const errors = collectErrors(page);
    await bootGuest(page);

    await gotoScene(page, 'forge');
    await waitScene(page, 'forge');

    const before = await page.evaluate(() => ({
      gold: window.game.state.get('gold'),
      kills: window.game.state.get('totalKills'),
      exp: window.game.state.get('exp'),
      level: window.game.state.get('level'),
    }));

    await fightOnce(page);

    const after = await page.evaluate(() => ({
      gold: window.game.state.get('gold'),
      kills: window.game.state.get('totalKills'),
      level: window.game.state.get('level'),
      exp: window.game.state.get('exp'),
    }));
    expect(after.kills).toBe(before.kills + 1);
    expect(after.gold).toBeGreaterThan(before.gold);
    expect(after.level > before.level || after.exp !== before.exp).toBeTruthy();

    // 游客存档只写本地（自动存档每 10 秒一次，这里显式触发一次）
    const saved = await page.evaluate(() => window.game.save.save());
    expect(saved.ok).toBe(true);
    const guestSave = await page.evaluate(() => localStorage.getItem('xuantie_guest_save'));
    expect(guestSave).toBeTruthy();
    expect(JSON.parse(guestSave).totalKills).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('游客存档：刷新后可以继续试玩', async ({ page }) => {
    await bootGuest(page);
    await page.evaluate(() => {
      window.game.state.set('gold', 12345);
      window.game.state.set('totalKills', 7);
      return window.game.save.save();
    });
    await page.reload();
    await page.waitForFunction(
      () => window.game && window.game.scene && window.game.scene.getCurrentName() !== '',
      null,
      { timeout: 30000 }
    );
    await page.waitForTimeout(600);
    expect(await sceneName(page)).toBe('login');
    await clickText(page, '继续游客试玩');
    await waitScene(page, 'main');
    const s = await page.evaluate(() => ({
      gold: window.game.state.get('gold'),
      kills: window.game.state.get('totalKills'),
      guest: window.game.state.isGuest(),
    }));
    expect(s.guest).toBe(true);
    expect(s.gold).toBe(12345);
    expect(s.kills).toBe(7);
  });

  test('账号注册 → 建角 → 存档同步成功（/api/save 不返回 4xx）', async ({ page }) => {
    await useApiProxy(page);
    const saveErrors = [];
    page.on('response', (r) => {
      if (r.url().includes('/api/save') && r.status() >= 400) saveErrors.push(`${r.status()} ${r.url()}`);
    });

    await boot(page);
    const username = `e2e_${Date.now().toString(36)}`;
    const inputs = page.locator('input');
    await expect(inputs).toHaveCount(2);
    await inputs.nth(0).fill(username);
    await inputs.nth(1).fill('secret123');
    await clickText(page, '注册', 800);
    await waitScene(page, 'createChar', 30000);
    await page.locator('input').first().click();
    await page.keyboard.press('Enter');
    await waitScene(page, 'main');

    const token = await page.evaluate(() => localStorage.getItem('xuantie_token'));
    expect(token).toBeTruthy();

    await gotoScene(page, 'forge');
    await waitScene(page, 'forge');
    await fightOnce(page);

    const result = await page.evaluate(() => window.game.save.save());
    expect(result.ok).toBe(true);
    expect(saveErrors).toEqual([]);

    // 服务端确实存下了这次战斗
    const resp = await fetch(`http://127.0.0.1:${API_PORT}/api/load`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(resp.ok).toBeTruthy();
    const body = await resp.json();
    expect(body.saveData).toBeTruthy();
    expect(body.saveData.totalKills).toBeGreaterThan(0);
  });

  test('掉落界面：收入背包只入包一次，分解不再白拿', async ({ page }) => {
    await bootGuest(page);
    const item = {
      id: `e2e_item_${Date.now()}`,
      name: '测试紫装',
      slot: 'weapon',
      quality: 'purple',
      basePower: 190,
      power: 190,
      affixes: ['atk+20'],
      tier: 4,
      setName: null,
      refineLevel: 0,
      equipped: false,
    };
    const before = await page.evaluate(() => ({
      inv: window.game.state.get('inventory').length,
      stones: window.game.state.get('refineStones'),
    }));

    await gotoScene(page, 'loot', { item, from: 'forge' });
    await waitScene(page, 'loot');
    await clickText(page, '🎒 收入背包');

    const after = await page.evaluate((id) => ({
      inv: window.game.state.get('inventory').length,
      count: window.game.state.get('inventory').filter(e => e.id === id).length,
    }), item.id);
    expect(after.inv).toBe(before.inv + 1);
    expect(after.count).toBe(1);

    // 分解：背包减少、材料增加（不重复发放）
    const item2 = { ...item, id: `e2e_item2_${Date.now()}`, name: '测试蓝装', quality: 'blue', basePower: 95, power: 95, affixes: [] };
    // 先离开掉落场景，避免 SceneManager 因同名场景直接返回
    await gotoScene(page, 'main');
    await waitScene(page, 'main');
    await gotoScene(page, 'loot', { item: item2, from: 'forge' });
    await waitScene(page, 'loot');
    await clickText(page, '♻️ 分解');
    const after2 = await page.evaluate((id) => ({
      inv: window.game.state.get('inventory').length,
      count: window.game.state.get('inventory').filter(e => e.id === id).length,
      stones: window.game.state.get('refineStones'),
      shards: window.game.state.get('soulStoneShards'),
    }), item2.id);
    expect(after2.count).toBe(0);
    expect(after2.inv).toBe(after.inv);
    expect(after2.stones).toBeGreaterThan(before.stones);
    expect(after2.shards).toBeGreaterThan(0);
  });

  test('装备：同部位只保留一件已穿戴，equipment 不再只增不减', async ({ page }) => {
    await bootGuest(page);
    const res = await page.evaluate(() => {
      const st = window.game.state;
      const mk = (id, name, slot) => ({
        id, name, slot, quality: 'blue', basePower: 90, power: 90,
        affixes: ['atk+10'], tier: 3, setName: null, refineLevel: 0, equipped: false,
      });
      const a = mk('e2e_w1', '测试武器A', 'weapon');
      const b = mk('e2e_w2', '测试武器B', 'weapon');
      st.addToInventory(a);
      st.addToInventory(b);
      st.equipItem(a);
      st.equipItem(b);
      return {
        equipped: st.get('equipment').length,
        inv: st.get('inventory').length,
        slots: st.get('equipment').map(e => e.slot),
      };
    });
    expect(res.equipped).toBe(1);
    expect(res.slots).toEqual(['weapon']);
    expect(res.inv).toBe(2);
  });

  test('背包上限 200：满包后新掉落自动分解且不越界', async ({ page }) => {
    await bootGuest(page);
    const res = await page.evaluate(() => {
      const st = window.game.state;
      const mk = (i) => ({
        id: `fill_${i}`, name: `填充${i}`, slot: 'ring', quality: 'purple', basePower: 50, power: 50,
        affixes: [], tier: 4, setName: null, refineLevel: 0, equipped: false,
      });
      const cur = st.get('inventory').length;
      for (let i = cur; i < 200; i++) st.addToInventory(mk(i));
      const full = st.get('inventory').length;
      const r = st.addToInventory({
        id: 'overflow_item', name: '溢出紫装', slot: 'ring', quality: 'purple', basePower: 60, power: 60,
        affixes: [], tier: 4, setName: null, refineLevel: 0, equipped: false,
      });
      return { full, added: r.added, after: st.get('inventory').length };
    });
    expect(res.full).toBe(200);
    expect(res.added).toBe(false);
    expect(res.after).toBe(200);
  });

  test('商店：购买消耗品计入消耗品而不是背包', async ({ page }) => {
    await bootGuest(page);
    await page.evaluate(() => window.game.state.set('gold', 100000));
    await gotoScene(page, 'shop');
    await waitScene(page, 'shop');

    const before = await page.evaluate(() => ({
      inv: window.game.state.get('inventory').length,
      hp: window.game.state.get('consumables').shop_hp_potion || 0,
      gold: window.game.state.get('gold'),
    }));

    await clickText(page, '生命药水', 500);
    await clickText(page, '确认购买', 600);

    const after = await page.evaluate(() => ({
      inv: window.game.state.get('inventory').length,
      hp: window.game.state.get('consumables').shop_hp_potion || 0,
      gold: window.game.state.get('gold'),
      hasBadSlot: window.game.state.get('inventory').some(e => e.slot === 'consumable'),
    }));
    expect(after.hp).toBe(before.hp + 1);
    expect(after.inv).toBe(before.inv);
    expect(after.hasBadSlot).toBe(false);
    expect(after.gold).toBeLessThan(before.gold);
  });

  test('排行榜：接口失败时不伪造数据', async ({ page }) => {
    await bootGuest(page);
    await page.route('**/api/leaderboard**', route => route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'boom' }),
    }));
    await gotoScene(page, 'social');
    await waitScene(page, 'social');
    await page.waitForTimeout(1200);

    const texts = await page.evaluate(() => {
      const scene = window.game.scene._current;
      const out = [];
      const walk = (node) => {
        if (!node) return;
        if (typeof node.text === 'string' && node.text.length > 0) out.push(node.text);
        (node.children || []).forEach(walk);
      };
      walk(scene.container);
      return out;
    });
    expect(texts.some(t => t.includes('加载失败') || t.includes('暂无数据'))).toBeTruthy();
    // 不应出现随机生成的假玩家名
    expect(texts.some(t => /^(剑圣|法神|弓神|散仙|刀客)\d*$/.test(t))).toBeFalsy();
  });

  test('新系统场景可进入且不报错（每日/成就/伙伴/转生/聊天）', async ({ page }) => {
    const errors = collectErrors(page);
    await bootGuest(page);
    for (const name of ['daily', 'achievement', 'companion', 'rebirth', 'chat']) {
      await gotoScene(page, name);
      await waitScene(page, name);
      expect(await sceneName(page)).toBe(name);
    }
    expect(errors).toEqual([]);
  });

  test('每日任务：达成后可领取且不可重复领取', async ({ page }) => {
    await bootGuest(page);
    await page.evaluate(() => window.game.state.addDailyProgress('kills', 20));
    await gotoScene(page, 'daily');
    await waitScene(page, 'daily');

    const before = await page.evaluate(() => window.game.state.get('gold'));
    await clickText(page, '领取', 600);
    const after = await page.evaluate(() => ({
      gold: window.game.state.get('gold'),
      claimed: window.game.state.getDailyQuests().find(q => q.id === 'daily_kill').claimed,
    }));
    expect(after.claimed).toBe(true);
    expect(after.gold).toBeGreaterThan(before);

    // 重复领取应被拒绝
    const again = await page.evaluate(() => window.game.state.claimDailyQuest('daily_kill'));
    expect(again.ok).toBe(false);
  });

  test('转生：满足条件可渡劫并分配属性点', async ({ page }) => {
    await bootGuest(page);
    const setup = await page.evaluate(() => {
      const st = window.game.state;
      const slots = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];
      st.set('maxUnlockedLayer', 30);
      st.set('stageBossCleared', 30);
      st.set('tribulationPills', 3);
      st.set('rebirth', 0);
      slots.forEach((slot, i) => {
        st.addToInventory({
          id: `rb_${i}`, name: `测试${slot}`, slot, quality: 'purple', basePower: 180, power: 180,
          affixes: [], tier: 4, setName: null, refineLevel: 10, equipped: false,
        });
      });
      st.get('inventory').forEach(item => st.equipItem(item));
      return { can: st.canRebirth(), pills: st.get('tribulationPills') };
    });
    expect(setup.can.ok).toBe(true);

    await gotoScene(page, 'rebirth');
    await waitScene(page, 'rebirth');
    // 固定随机数让渡劫成功（成功率 95%）
    await page.evaluate(() => { window.__rand = Math.random; Math.random = () => 0.01; });
    await clickText(page, '渡劫', 800);
    await page.evaluate(() => { Math.random = window.__rand; });

    const after = await page.evaluate(() => ({
      rebirth: window.game.state.get('rebirth'),
      points: window.game.state.get('rebirthPointsTotal'),
      pills: window.game.state.get('tribulationPills'),
      level: window.game.state.get('level'),
      mount: window.game.state.hasMount('mount_unicorn'),
    }));
    expect(after.rebirth).toBe(1);
    expect(after.points).toBe(100);
    expect(after.pills).toBe(setup.pills - 3);
    expect(after.level).toBe(1);
    expect(after.mount).toBe(true);

    await clickText(page, '+1', 400);
    const used = await page.evaluate(() => window.game.state.getRebirthInfo().pointsUsed);
    expect(used).toBe(1);
  });

  test('熔炉：30 层封顶且第 30 层为阶段 BOSS', async ({ page }) => {
    await bootGuest(page);
    await page.evaluate(() => {
      const st = window.game.state;
      st.set('maxUnlockedLayer', 30);
      st.set('forgeLayer', 30);
      // 给足属性，保证能打过 BOSS（只验证层数与 BOSS 判定，不验证数值）
      st.set('level', 60);
      st.update({ attrs: { str: 400, int: 400, agi: 200, vit: 300, spi: 100 }, baseMaxHp: 30000 });
      st.recalcPower();
      st.set('hp', st.get('maxHp'));
    });
    await gotoScene(page, 'forge');
    await waitScene(page, 'forge');

    const monster = await page.evaluate(() => {
      const m = window.game.scene._current._monster;
      return { isBoss: m.isBoss, layer: m.layer, name: m.name };
    });
    expect(monster.isBoss).toBe(true);
    expect(monster.layer).toBe(30);

    await fightOnce(page);
    const after = await page.evaluate(() => ({
      layer: window.game.state.get('forgeLayer'),
      max: window.game.state.get('maxUnlockedLayer'),
      cleared: window.game.state.get('stageBossCleared'),
    }));
    expect(after.layer).toBe(30);
    expect(after.max).toBe(30);
    expect(after.cleared).toBe(30);
  });
});
