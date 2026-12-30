import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

process.env.JWT_SECRET = randomUUID();
process.env.NODE_ENV = 'test';
process.env.RATE_LIMIT_DISABLED = '1';
delete process.env.IDLE_TEST_USERS;
const { createApp } = await import('../../apps/server/src/http/app.js');
const { initDb, closeDb } = await import('../../apps/server/src/db/index.js');

test('从空账号经 HTTP 购买限时加速、招募三角色、通关45关、整理背包、离线结算并击败全部15名首领', async t => {
  // 只移动时钟。背包、战力、进度、招募、额度和奖励全部来自正式游戏接口。
  let clock = Date.parse('2026-12-01T01:00:00+08:00');
  t.mock.method(Date, 'now', () => clock);
  initDb(':memory:');
  const server = createApp({ io: {} }).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    closeDb();
  });
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const headers = { 'Content-Type': 'application/json' };
  async function post(path, data) {
    const response = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(data) });
    const result = await response.json();
    assert.equal(response.status, 200, path + ' ' + data.type + ' ' + result.error);
    return result;
  }
  const user = await post('auth/guest', { name: '远征终点' });
  headers.authorization = 'Bearer ' + user.token;
  let s;
  async function send(type, params) {
    const result = await post('idle', { type, ...params });
    s = result.s;
    assert.equal(s.gameSpeed, s.boost?.multiplier ?? 1);
    assert.ok(s.bagUsed <= 120);
    assert.equal(new Set(s.bag.map(item => item.id)).size, s.bag.length);
    for (const field of ['gold','dia','boundDia','gem','stone','food','kills','power']) {
      assert.ok(Number.isSafeInteger(s[field]) && s[field] >= 0, field);
    }
    return result;
  }
  await send('create', { job: '剑士' });
  await send('equip',{id:s.bag[0].id});
  assert.equal(s.gameSpeed, 1);
  async function boost() {
    const offer = s.boostOffers.find(o => o.multiplier === 20);
    const { dia, boundDia } = s;
    await send('boost', { ...offer, requestId: randomUUID() });
    assert.equal(s.gameSpeed, 20);
    assert.equal(s.boost.remainingMs, 3600000);
    assert.equal(s.dia, dia - 240);
    assert.equal(s.boundDia, boundDia);
  }
  await boost();
  const startingIds = s.bag.map(i => i.id);
  const jobs = ['剑士', '魔法师', '弓箭手'];
  let sold = 0;
  async function recycle() {
    const chosen = s.bag.find(i => i.catalogId && !i.bound && i.lv <= 4);
    assert.ok(chosen);
    const quality = chosen.quality;
    const currency = quality === 'orange' ? 'dia' : 'gold';
    const items = s.bag.filter(i => !i.bound && i.lv <= 4 && i.quality === quality).slice(0, 24);
    const quote = items.reduce((sum, i) => sum + i.sell[currency], 0);
    const before = s;
    const sale = { ids: items.map(i => i.id), quality, quote, requestId: randomUUID() };
    await send('salvage', sale);
    await send('salvage', sale);
    assert.equal(s[currency], before[currency] + quote);
    assert.equal(s.bag.length, before.bag.length - items.length);
    sold += items.length;
  }
  for (let map = 0; map < 45; map++) {
    await send('map', { map });
    assert.equal(s.map, map);
    for (let tick = 0; s.progress < s.stage.goal; tick++) {
      assert.ok(tick < 100, '无法通过第 ' + (map + 1) + ' 关');
      if (!s.boost && s.dia >= 240) await boost();
      clock += 25000;
      await send('sync');
      assert.equal(s.pending, null);
      while (s.heroes.length < 3 && s.kills >= s.unlockAt[s.heroes.length]) {
        await send('recruit', { job: jobs[s.heroes.length] });
      }
      while (s.bag.length > 48) await recycle();
    }
    assert.equal(s.unlocked, Math.min(44, map + 1));
  }
  assert.deepEqual(s.heroes.map(h => h.job), jobs);
  assert.ok(sold > 0);
  assert.deepEqual(s.bag.slice(0, 4).map(i => i.id), startingIds);
  clock += 13 * 3600000;
  await send('sync');
  const batch = s.pending;
  assert.equal(batch.ms, 12 * 3600000);
  assert.equal(batch.items.length, 24);
  const { world } = await send('claim', { id: batch.id });
  assert.equal(s.pending, null);
  assert.equal(s.gameSpeed, 1);
  assert.ok(s.heroes.every(h => h.lv > 1));
  // 只用已入账的钻石再次购买，余额不足则继续常速离线升级。
  const goal = world.bosses.at(-1).power;
  for (let run = 0; s.power < goal; run++) {
    assert.ok(run < 30, '离线培养未达到末章首领战力');
    while (s.bag.length > 48) await recycle();
    const accelerated = s.dia >= 240;
    if (accelerated) await boost();
    clock += 12 * 3600000;
    await send('sync');
    assert.equal(s.pending.boostMs, accelerated ? 3600000 : 0);
    await send('claim', { id: s.pending.id });
    assert.equal(s.gameSpeed, 1);
  }
  for (let boss = 0; boss < 15; boss++) {
    const prior = s.bag.length;
    const { win, world, drops } = await send('fight', { boss, team: [] });
    assert.equal(win, true);
    assert.equal(s.bag.length, prior + 1);
    assert.equal(drops[0].item.region, boss);
    assert.equal(world.players.find(p => p.id === world.me).runs[boss], 2);
  }
});
