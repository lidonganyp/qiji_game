import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

process.env.JWT_SECRET = randomUUID();
process.env.RATE_LIMIT_DISABLED = '1';
process.env.NODE_ENV = 'test';
const { createApp } = await import('../../apps/server/src/http/app.js');
const { initDb, closeDb, getDb } = await import('../../apps/server/src/db/index.js');
const { BAG_MAX, drop } = await import('../../apps/server/src/game/idle.js');

const hour = 3_600_000;
const player = (r, id) => r.world.players.find(p => p.id === id);
const bossRuns = (...counts) => Array.from({ length: 15 }, (_, id) => counts[id] ?? 3);
const state = id => JSON.parse(getDb().prepare('SELECT state FROM idle_accounts WHERE user_id=?').get(id).state);

// 仅用于准备高阶地图、特定阵容或满包的前置条件，随后操作全部通过 HTTP 验证。
function seed(id, configure) {
  const s = state(id);
  configure(s);
  getDb().prepare('UPDATE idle_accounts SET state=? WHERE user_id=?').run(JSON.stringify(s), id);
}

// 从真实 HTTP 路由进出，独立临时库，绝不初始化本地游戏存档。
async function fixture(t) {
  delete process.env.IDLE_TEST_USERS;
  process.env.NODE_ENV = 'test';
  let now = Date.parse('2026-01-02T12:00:00+08:00');
  t.mock.method(Date, 'now', () => now);
  const file = join(tmpdir(), 'qiji-idle-' + randomUUID() + '.db');
  initDb(file);
  const server = createApp({ io: {} }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    closeDb();
    for (const suffix of ['', '-wal', '-shm']) rmSync(file + suffix, { force: true });
  });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  async function post(path, payload, token, status = 200) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.authorization = 'Bearer ' + token;
    const res = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(payload) });
    const data = await res.json();
    if (status) assert.equal(res.status, status, data.error || path);
    return data;
  }
  function api({ userId: id, token }) {
    const send = (type, data = {}, status) => post('idle', { type, ...data }, token, status);
    return { id, send, sync: () => send('sync'), fail: (type, data) => send(type, data, 400) };
  }
  async function guest(name, job = '剑士') {
    const client = api(await post('auth/guest', { name }));
    if (job) {
      const {s}=await client.send('create', { job });
      assert.equal(s.bagUsed,4);
      await client.send('equip',{id:s.bag[0].id});
    }
    return client;
  }
  return {
    api, guest, post, elapse(ms) { now += ms; }, restart() { closeDb(); initDb(file); },
  };
}

test('鉴权、旧档隔离、离线冻结、失败操作、重启和两个设备同时领取', async t => {
  const f = await fixture(t);
  await f.post('idle', { type: 'sync' }, undefined, 401);
  const account = { username: 'traveler', password: 'longEnough' };
  const user = f.api(await f.post('register', account));
  getDb().prepare('INSERT INTO game_saves(user_id,save_data) VALUES(?,?)').run(user.id, '{"legacy":true}');
  assert.equal((await user.sync()).s, null);
  await user.fail('create', { job: '其他' });
  const original = await user.send('create', { job: '魔法师', requestId: 'creation' });
  const retry = await user.send('create', { requestId: 'creation', job: '魔法师' });
  assert.deepEqual(retry.s, original.s);
  await user.fail('create', { job: '剑士' });
  await user.fail('chat', { requestId: 'creation', text: 'x', channel: 'world' });

  f.elapse(16 * hour);
  await user.fail('map', { map: 999 });
  const batch = state(user.id).pending;
  assert.equal(batch.elapsed, 16 * hour);
  assert.equal(batch.ms, 12 * hour);
  const pending = (await user.sync()).s.pending;
  assert.equal(pending.id, batch.id);
  f.elapse(3 * hour);
  f.restart();
  const second = f.api(await f.post('login', account));
  assert.deepEqual((await second.sync()).s.pending, pending);
  const attempts = await Promise.all([user, second].map(c => c.send('claim', { id: batch.id }, 0)));
  assert.equal(attempts.filter(x => !x.error).length, 1);
  const { s } = await second.sync();
  assert.equal(s.gold, original.s.gold + batch.gold);
  assert.equal(s.bag.length, original.s.bag.length + batch.items.length);
  assert.deepEqual(s.bag.slice(original.s.bag.length).map(i => i.id), batch.items.map(i => i.id));
  assert.equal(s.pending, null);
  f.elapse(2 * hour);
  assert.equal((await user.sync()).s.pending.elapsed, 2 * hour);
  assert.equal(getDb().prepare('SELECT save_data FROM game_saves WHERE user_id=?').get(user.id).save_data,
    '{"legacy":true}');
});

test('双向好友、战盟继任与私密频道，装备展示只读，竞技按账号总战力', async t => {
  const { guest } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河', '弓箭手'), c = await guest('夜鸦');
  await a.fail('chat', { channel: 'dm', text: '问好', to: b.id });
  await a.fail('friendAdd', { id: a.id });
  await a.send('friendAdd', { id: b.id });
  assert.deepEqual((await b.sync()).world.incoming, [a.id]);
  await a.fail('friendAccept', { id: b.id });
  await b.send('friendReject', { id: a.id });
  assert.deepEqual((await a.sync()).world.outgoing, []);
  await b.send('friendAdd', { id: a.id });
  await a.send('friendAccept', { id: b.id });
  assert.deepEqual((await b.sync()).world.friends, [a.id]);
  await a.send('chat', { channel: 'dm', text: '私信', to: b.id });
  await a.send('chat', { channel: 'world', text: '世界' });
  await a.fail('chat', { channel: 'world', text: '文'.repeat(121) });
  await a.fail('guildCreate', { name: ' ' });
  const group = (await a.send('guildCreate', { name: '流光' })).world.guilds[0];
  await c.fail('guildCreate', { name: '流光' });
  await b.send('guildJoin', { id: group.id });
  await b.send('chat', { channel: 'guild', text: '盟内' });
  assert.deepEqual((await a.sync()).world.chat.map(m => m.text), ['私信', '世界', '盟内']);
  assert.deepEqual((await c.sync()).world.chat.map(m => m.text), ['世界']);
  await c.fail('chat', { channel: 'guild', text: '冒名' });
  await c.send('guildJoin', { id: group.id });
  assert.equal((await a.send('guildLeave')).world.guilds[0].leader, b.id);
  await b.send('guildLeave');
  assert.deepEqual((await c.send('guildLeave')).world.guilds, []);

  const wings = (await a.sync()).s.bag.find(i => i.slot === '翅膀');
  await a.send('equip', { id: wings.id });
  const seen = player(await b.sync(), a.id);
  assert.ok(seen.equipment.some(i => i.id === wings.id && i.power > 0));
  assert.equal(seen.bag, undefined);
  await b.fail('upgrade', { id: wings.id });
  const duel = await a.send('arena', { id: b.id });
  assert.equal(duel.win, true);
  assert.equal(player(duel, a.id).wins, 1);
  assert.equal((await b.send('arena', { id: a.id })).win, false);
  await a.send('friendRemove', { id: b.id });
  assert.deepEqual((await b.sync()).world.friends, []);
  await b.fail('invite', { id: a.id, boss: 0 });
});

test('单刷和助战共用每日次数，三人独立掉落，重复请求与最后一次并发邀请', async t => {
  const f = await fixture(t);
  const a = await f.guest('暮刃'), b = await f.guest('星河', '弓箭手'), c = await f.guest('长风', '魔法师');
  await a.fail('invite', { id: c.id, boss: 0 });
  await a.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: a.id });
  const guild = (await a.send('guildCreate', { name: '星河' })).world.guilds[0].id;
  await c.send('guildJoin', { id: guild });
  const invite = async (leader, ally, boss = 0) => {
    const r = await leader.send('invite', { id: ally.id, boss });
    return { id: r.world.invites.find(i => i.to === ally.id && i.boss === boss).id };
  };
  const pending = await invite(a, b);
  await a.fail('accept', pending);
  const solo = await a.send('fight', { boss: 0 });
  assert.equal(solo.drops.length, 1);
  assert.deepEqual(player(solo, b.id).runs, bossRuns(3, 3, 3));
  await b.fail('accept', pending);
  await b.send('fight', { boss: 0 });
  await b.send('fight', { boss: 0 });
  await c.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: c.id });
  const left = await invite(a, b), right = await invite(c, b);
  const rival = await Promise.all([left, right].map(o => b.send('accept', o, 0)));
  assert.equal(rival.filter(r => r.error).length, 1);
  await b.fail('fight', { boss: 0 });
  if (rival[0].error) {
    await b.send('reject', right);
    await b.send('accept', left);
  }
  await c.send('accept', await invite(a, c));
  const roster = (await a.sync()).world.players;
  const before = [a, b, c].map(p => state(p.id));
  const request = { boss: 0, requestId: 'same-battle' };
  const [r, retried] = await Promise.all([a.send('fight', request), a.send('fight', request)]);
  assert.equal(r.win, true);
  assert.equal(r.power, roster.reduce((sum, p) => sum + p.power, 0));
  assert.deepEqual(retried.drops, r.drops);
  assert.equal(new Set(r.drops.map(d => d.item.id)).size, 3);
  for (const [idx, p] of [a, b, c].entries()) {
    const s = state(p.id);
    assert.equal(s.bag.length, before[idx].bag.length + 1);
    assert.equal(s.bag.at(-1).id, r.drops[idx].item.id);
    assert.equal(s.gold, before[idx].gold + r.rewards.gold);
    assert.equal(s.bag.at(-1).set, '森语');
  }
  assert.deepEqual(player(r, a.id).runs, bossRuns(1, 3, 3));
  assert.deepEqual(player(r, b.id).runs, bossRuns(0, 3, 3));
  assert.deepEqual(player(r, c.id).runs, bossRuns(2, 3, 3));
  assert.match((await b.sync()).world.notice.text, /助战/);
  await b.fail('fight', { boss: 0 });
  await a.fail('invite', { boss: 0, id: b.id });
  const failed = await b.send('fight', { boss: 2 });
  assert.equal(failed.win, false);
  assert.deepEqual(player(failed, b.id).runs, bossRuns(0, 3, 3));
  const expired = await invite(a, b, 1);
  f.elapse(11 * 60_000);
  await b.fail('accept', expired);
  f.elapse(12 * hour);
  assert.deepEqual(player(await b.sync(), b.id).runs, bossRuns(3, 3, 3));
});

test('十五区首领独立扣次，掉落与各区第三关一致，不受挂机地图影响', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('逐星');
  seed(a.id, s => {
    s.unlocked = 44;
    s.heroes[0].lv = 10000;
  });
  const { world, s } = await a.sync();
  assert.equal(world.bosses.length, 15);
  assert.equal(world.bosses.at(-1).name, '蚀星巨兽');
  assert.deepEqual(world.bosses.slice(0, 3).map(b => b.power), [9000, 38000, 99000]);
  assert.equal(player({ world }, a.id).unlocked, 44);
  const runs = bossRuns();
  for (const [i, boss] of world.bosses.entries()) {
    assert.equal(boss.id, i);
    assert.equal(boss.map, i * 3 + 2);
    assert.equal(boss.unlock, i < 3 ? 0 : i * 3);
    if (i >= 3) assert.equal(boss.power, s.stages[i * 3 + 1].need);
    const r = await a.send('fight', { boss: i, team: [] });
    assert.equal(r.win, true);
    assert.equal(r.s.map, 0);
    const item = r.drops[0].item;
    assert.equal(item.region, i);
    assert.equal(item.set, s.stages[boss.map].set);
    assert.equal(r.s.bag.at(-1).id, item.id);
    runs[i]--;
    assert.deepEqual(player(r, a.id).runs, runs);
  }
  await a.fail('fight', { boss: 15 });
  elapse(12 * hour);
  assert.deepEqual(player(await a.sync(), a.id).runs, bossRuns());
});

test('原三首领旧档扩容保留当日额度，未解锁者不能发起、接受或参加高阶首领', async t => {
  const { guest, restart } = await fixture(t);
  const a = await guest('苍岚'), b = await guest('星河');
  await a.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: a.id });
  await a.send('fight', { boss: 0 });
  const db = getDb();
  db.prepare('UPDATE idle_accounts SET runs=? WHERE user_id=?').run('[0,1,2]', a.id);
  const old = JSON.parse(db.prepare('SELECT profile FROM idle_accounts WHERE user_id=?').get(a.id).profile);
  delete old.unlocked;
  db.prepare('UPDATE idle_accounts SET profile=? WHERE user_id=?').run(JSON.stringify(old), a.id);
  restart();
  const previous = player(await b.sync(), a.id);
  assert.equal(previous.unlocked, 0);
  assert.deepEqual(previous.runs, bossRuns(0, 1, 2));
  await a.fail('fight', { boss: 0 });
  await a.fail('fight', { boss: 3 });
  await a.fail('invite', { id: b.id, boss: 3 });
  seed(a.id, s => { s.unlocked = 42; s.heroes[0].lv = 10000; });
  seed(b.id, s => { s.unlocked = 41; });
  await b.sync();
  await a.fail('invite', { id: b.id, boss: 14 });
  seed(b.id, s => { s.unlocked = 42; });
  await b.sync();
  const sent = await a.send('invite', { id: b.id, boss: 14 });
  const id = sent.world.invites[0].id;
  seed(b.id, s => { s.unlocked = 41; });
  await b.fail('accept', { id });
  seed(b.id, s => { s.unlocked = 42; });
  await b.send('accept', { id });
  seed(b.id, s => { s.unlocked = 41; });
  await a.fail('fight', { boss: 14, team: [id] });
  seed(b.id, s => { s.unlocked = 42; });
  const result = await a.send('fight', { boss: 14, team: [id] });
  assert.deepEqual(result.drops.map(d => d.item.region), [14, 14]);
  const remaining = bossRuns(0, 1, 2);
  remaining[14]--;
  assert.deepEqual(player(result, a.id).runs, remaining);
  assert.equal(player(result, b.id).runs[14], 2);
});

test('队友满包时整场回滚，恢复后多角色战力和首领战利品均正确', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河');
  await a.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: a.id });
  elapse(3 * hour);
  for (const user of [a, b]) {
    const batch = (await user.sync()).s.pending;
    await user.send('claim', { id: batch.id });
    await user.send('recruit', { job: '剑士' });
  }
  const joined = await a.send('invite', { boss: 1, id: b.id });
  await b.send('accept', { id: joined.world.invites[0].id });
  const full = state(b.id);
  for(const item of full.bag) item.quality='orange';
  while (full.bag.length <= BAG_MAX) full.bag.push(drop(full,'idle',()=>0));
  getDb().prepare('UPDATE idle_accounts SET state=? WHERE user_id=?').run(JSON.stringify(full), b.id);
  const before = await a.sync();
  assert.ok(before.world.players.reduce((sum, p) => sum + p.power, 0) >= 38000);
  await a.fail('fight', { boss: 1 });
  const after = await a.sync();
  assert.deepEqual(after.s, before.s);
  assert.deepEqual(after.world.players, before.world.players);
  assert.deepEqual(after.world.invites, before.world.invites);
  await b.send('sell', { id: full.bag.at(-1).id });
  const win = await a.send('fight', { boss: 1 });
  assert.equal(win.drops.length, 2);
  assert.equal(win.drops[1].item.set, '霜星');
});

test('三位玩家共九个角色贡献战力，待确认邀请不参战，三人各自收到首领地图对应装备', async t => {
  const { guest } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('夜鸦'), c = await guest('长风'), d = await guest('星河');
  const guild = (await a.send('guildCreate', { name: '远征' })).world.guilds[0].id;
  for (const user of [b, c, d]) await user.send('guildJoin', { id: guild });
  for (const user of [a, b, c]) {
    seed(user.id, s => {
      s.heroes = Array.from({ length: 4 }, (_, n) => ({ ...s.heroes[0], lv: 100 + n }));
      s.main = 3;
    });
    const {s}=await user.sync();
    assert.equal(s.heroes.length,3);
    assert.equal(s.heroes[s.main].lv,103);
    assert.equal(s.reserve.lv,102);
  }
  const team = [];
  for (const user of [b, c, d]) {
    const invited = await a.send('invite', { boss: 2, id: user.id });
    team.push(invited.world.invites.find(i => i.to === user.id).id);
  }
  await d.fail('accept', { id: team[0] });
  await b.send('accept', { id: team[0] });
  await c.send('accept', { id: team[1] });
  await d.fail('accept', { id: team[2] });
  await a.fail('fight', { boss: 2, team: [team[0]] });
  const before = await a.sync();
  const power = [a, b, c].reduce((sum, user) => sum + player(before, user.id).power, 0);
  const response = await a.send('fight', { boss: 2, team: [team[1], team[0]] });
  assert.equal(response.win, true);
  assert.equal(response.power, power);
  assert.equal(response.drops.length, 3);
  for (const user of [a, b, c]) {
    const item = state(user.id).bag.at(-1);
    assert.equal(item.set, response.s.stages[8].set);
    assert.ok(response.drops.some(d => d.item.id === item.id));
    assert.deepEqual(player(response, user.id).runs, bossRuns(3, 3, 2));
    assert.equal(state(user.id).map, 0);
  }
  assert.deepEqual(player(response, d.id).runs, bossRuns(3, 3, 3));
  assert.deepEqual((await d.sync()).world.invites, []);
});

test('好友或同盟关系仍在时保留组队，关系断开、换盟和跨日后阻止过期队伍误开战', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('夜鸦'), c = await guest('星河');
  const first = (await a.send('guildCreate', { name: '远征' })).world.guilds[0].id;
  const second = (await c.send('guildCreate', { name: '海岸' })).world.guilds.find(g => g.leader === c.id).id;
  await b.send('guildJoin', { id: first });
  await b.send('friendAdd', { id: a.id });
  await a.send('friendAccept', { id: b.id });
  const join = async () => {
    const sent = await a.send('invite', { id: b.id, boss: 0 });
    const id = sent.world.invites[0].id;
    await b.send('accept', { id });
    return { boss: 0, team: [id] };
  };
  const before = await join();
  await a.send('friendRemove', { id: b.id });
  assert.equal((await b.sync()).world.invites[0].accepted, true);
  await b.send('guildLeave', { id: first });
  await b.send('guildJoin', { id: second });
  await b.fail('guildLeave', { id: first });
  assert.equal(player(await b.sync(), b.id).guild, second);
  assert.deepEqual((await a.sync()).world.invites, []);
  await a.fail('fight', before);
  await b.send('friendAdd', { id: a.id });
  await a.send('friendAccept', { id: b.id });
  elapse(12 * hour - 10_000);
  const late = await join();
  await a.fail('fight', { boss: 0, team: [] });
  elapse(10_000);
  await a.fail('fight', late);
  const refreshed = await a.sync();
  assert.deepEqual(refreshed.world.invites, []);
  assert.deepEqual(player(refreshed, a.id).runs, bossRuns(3, 3, 3));
  assert.deepEqual(player(refreshed, b.id).runs, bossRuns(3, 3, 3));
});

test('最后一次单刷使同首领待处理邀请失效，其他首领邀请不受影响', async t => {
  const { guest } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('夜鸦');
  await a.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: a.id });
  await a.send('invite', { boss: 0, id: b.id });
  const other = await a.send('invite', { boss: 1, id: b.id });
  for (let n = 0; n < 3; n++) await b.send('fight', { boss: 0, team: [] });
  assert.deepEqual((await a.sync()).world.invites, other.world.invites.filter(i => i.boss === 1));
  await b.fail('accept', { id: other.world.invites.find(i => i.boss === 0).id });
});

test('助战到账不代替本人登录，保留离线时长、原有升级速度及待领批次', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河'), control = await guest('夜鸦');
  await a.send('friendAdd', { id: b.id });
  await b.send('friendAccept', { id: a.id });
  const join = async () => {
    const invited = await a.send('invite', { id: b.id, boss: 0 });
    const id = invited.world.invites[0].id;
    await b.send('accept', { id });
    return { boss: 0, team: [id] };
  };
  const team = await join();
  const start = state(b.id);
  elapse(120_000);
  const fight = await a.send('fight', { ...team, requestId: 'assist-delay' });
  assert.equal(fight.win, true);
  const awarded = state(b.id);
  assert.equal(awarded.last, start.last);
  assert.equal(awarded.pending, null);
  assert.equal(awarded.gold, start.gold + fight.rewards.gold);
  assert.equal(awarded.bag.at(-1).id, fight.drops[1].item.id);
  elapse(8 * hour);
  const original = (await control.sync()).s.pending;
  const resumed = await b.sync();
  assert.equal(resumed.s.pending.elapsed, 8 * hour + 120_000);
  for (const key of ['kills', 'exp', 'gold', 'stone', 'work']) {
    assert.equal(resumed.s.pending[key], original[key], key);
  }
  assert.deepEqual(state(b.id).heroes, awarded.heroes);
  assert.deepEqual((await b.sync()).s.heroes, resumed.s.heroes);
  const again = await join();
  elapse(5_000);
  await a.send('fight', again);
  assert.deepEqual((await b.sync()).s.pending, resumed.s.pending);
  const claim = await b.send('claim', { id: resumed.s.pending.id });
  assert.equal(claim.s.gold, start.gold + 2 * fight.rewards.gold + original.gold);
  assert.equal(claim.s.bag.length, start.bag.length + 2 + original.items.length);
});

test('副本守卫失败不扣次，通关重试只发一次，上海零点刷新且旧请求不占新额度', async t => {
  const f = await fixture(t);
  const a = await f.guest('暮刃');
  const initial = await a.sync();
  assert.equal(initial.world.dungeon.max, 3);
  assert.deepEqual(initial.world.dungeon.rooms.map(r => r.unlock), [0, 3, 6]);
  await a.fail('dungeon', { room: '0' });
  await a.fail('dungeon', { room: 1 });
  const weapon = initial.s.bag[0].id;
  const weak = await a.send('unequip', { id: weapon });
  const loss = await a.send('dungeon', { room: 0 });
  assert.equal(loss.win, false);
  assert.equal(loss.item, null);
  assert.equal(loss.duelWin, null);
  assert.deepEqual(loss.s, weak.s);
  assert.equal(loss.world.dungeon.remaining, 3);
  const ready = await a.send('equip', { id: weapon });
  const request = { room: 0, requestId: 'repeat-room' };
  const [win, retry] = await Promise.all([a.send('dungeon', request), a.send('dungeon', request)]);
  assert.equal(win.win, true);
  assert.equal(win.duelWin, null);
  assert.equal(win.rivalPower, null);
  assert.equal(win.world.dungeon.remaining, 2);
  assert.equal(win.s.gold, ready.s.gold + win.rewards.gold);
  assert.equal(win.s.bag.length, ready.s.bag.length + 1);
  assert.equal(win.s.bag.at(-1).id, win.item.id);
  assert.deepEqual(retry, win);
  f.restart();
  assert.equal((await a.sync()).world.dungeon.remaining, 2);
  f.elapse(12 * hour - 1);
  assert.equal((await a.sync()).world.dungeon.remaining, 2);
  f.elapse(1);
  const next = await a.send('dungeon', request);
  assert.equal(next.world.dungeon.remaining, 3);
  assert.equal(next.item.id, win.item.id);
  assert.equal(next.s.bag.length, win.s.bag.length);
  const fresh = await a.send('dungeon', { room: 0, requestId: 'new-room' });
  assert.equal(fresh.world.dungeon.remaining, 2);
  assert.notEqual(fresh.item.id, win.item.id);
  assert.deepEqual(fresh.s.pending, next.s.pending);
});

test('副本影像只读，切磋失利仍获通关奖励，获胜仅额外增加绑定钻石', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河', '弓箭手');
  const before = await a.sync();
  const other = await b.sync();
  const armor = other.s.bag.find(i => i.slot === '铠甲');
  const strong = await b.send('equip', { id: armor.id });
  await a.fail('dungeon', { room: 0, id: a.id });
  await a.fail('dungeon', { room: 0, id: 999999 });
  const challenge = { room: 0, id: b.id };
  const first = await a.send('dungeon', challenge);
  assert.equal(first.win, true);
  assert.equal(first.duelWin, false);
  assert.equal(first.rivalPower, strong.s.power);
  assert.equal(first.rewards.boundDia, 0);
  assert.equal(first.s.boundDia, before.s.boundDia);
  assert.equal(first.s.bag.length, before.s.bag.length + 1);
  for (const key of ['gold', 'gem', 'food']) {
    assert.ok(first.rewards[key] > 0);
    assert.equal(first.s[key], before.s[key] + first.rewards[key]);
  }
  await b.send('unequip', { id: armor.id });
  const snapshot = getDb().prepare('SELECT * FROM idle_accounts WHERE user_id=?');
  const untouched = snapshot.get(b.id);
  elapse(2 * hour);
  const second = await a.send('dungeon', challenge);
  assert.equal(second.duelWin, true);
  assert.ok(second.rewards.boundDia > 0);
  assert.equal(second.s.boundDia, before.s.boundDia + second.rewards.boundDia);
  assert.equal(second.s.dia, before.s.dia);
  assert.equal(second.world.dungeon.remaining, 1);
  assert.deepEqual(player(second, a.id).runs, bossRuns(3, 3, 3));
  assert.equal(player(second, a.id).wins, 0);
  assert.deepEqual(snapshot.get(b.id), untouched);
});

test('三间副本共享额度，满包保留挑战机会，争用最后一次最多结算一份', async t => {
  const { guest } = await fixture(t);
  const a = await guest('长风');
  // 在隔离库中准备已解锁全地图的满包角色。
  const ready = state(a.id);
  ready.unlocked = 8;
  ready.heroes[0].lv = 700;
  while (ready.bag.length <= BAG_MAX) ready.bag.push(drop(ready,'idle',()=>0));
  getDb().prepare('UPDATE idle_accounts SET state=? WHERE user_id=?').run(JSON.stringify(ready), a.id);
  await a.fail('dungeon', { room: 2 });
  assert.equal((await a.sync()).world.dungeon.remaining, 3);
  for (const item of ready.bag.slice(-3)) await a.send('sell', { id: item.id });
  const first = await a.send('dungeon', { room: 1 });
  const second = await a.send('dungeon', { room: 2 });
  assert.equal(first.item.set, '霜星');
  assert.equal(second.item.set, '熔日');
  assert.equal(second.world.dungeon.remaining, 1);
  const final = await Promise.all([0, 1].map(room => a.send('dungeon', { room, requestId: 'last-' + room }, 0)));
  assert.equal(final.filter(r => r.win).length, 1);
  assert.match(final.find(r => r.error).error, /次数已用完/);
  const current = await a.sync();
  assert.equal(current.world.dungeon.remaining, 0);
  assert.equal(current.s.bagUsed, BAG_MAX);
  assert.equal(current.s.map, ready.map);
});

test('四个资源副本各自限次，按全阵容结算，普通试炼和首领不扣次，跨日独立恢复', async t => {
  const f = await fixture(t);
  const a = await f.guest('长风', '魔法师');
  const first = await a.sync();
  const rooms = first.world.resources;
  assert.deepEqual(rooms.map(r => r.name), ['金库护送', '经验试炼', '材料深渊', '装备秘藏']);
  assert.deepEqual(rooms.map(r => r.max), [3, 3, 2, 1]);
  assert.ok(rooms.every(r => r.remaining === r.max && r.tier === 1 && r.map === 0));
  await a.fail('resource', { id: 4 });
  await a.fail('resource', { id: '0' });
  seed(a.id, s => { s.heroes.push({ ...s.heroes[0] }); });
  const full = await a.sync();
  assert.ok(full.world.resources.every((r, i) => r.power > rooms[i].power));
  const gold = await a.send('resource', { id: 0, tier: 15, rewards: { gold: 999999999 } });
  assert.equal(gold.s.gold, first.s.gold + rooms[0].rewards.gold);
  assert.equal(gold.s.bag.length, first.s.bag.length);
  assert.deepEqual(gold.world.resources.map(r => r.remaining), [2, 3, 2, 1]);
  const trained = await a.send('resource', { id: 1 });
  assert.ok(trained.s.heroes.every(h => h.lv > 1));
  assert.deepEqual(trained.s.heroes[0].exp, trained.s.heroes[1].exp);
  const materials = await a.send('resource', { id: 2 });
  for (const key of ['stone', 'gem', 'food']) {
    assert.equal(materials.s[key], trained.s[key] + rooms[2].rewards[key]);
  }
  for (const room of materials.world.resources) {
    for (let i = 0; i < room.remaining; i++) {
      const run = await a.send('resource', { id: room.id });
      assert.ok(run.win);
    }
    await a.fail('resource', { id: room.id });
  }
  f.restart();
  const spent = await a.sync();
  assert.deepEqual(spent.world.resources.map(r => r.remaining), [0, 0, 0, 0]);
  assert.equal(spent.world.dungeon.remaining, 3);
  assert.deepEqual(player(spent, a.id).runs, bossRuns(3, 3, 3));
  f.elapse(12 * hour);
  assert.deepEqual((await a.sync()).world.resources.map(r => r.remaining), [3, 3, 2, 1]);
});

test('最高解锁地图决定资源层级和掉落，换挂机关不重置次数，战力不足不扣次', async t => {
  const { guest } = await fixture(t);
  const a = await guest('夜鸦');
  const first = await a.send('resource', { id: 0 });
  seed(a.id, s => { s.unlocked = 44; });
  const late = await a.sync();
  assert.ok(late.world.resources.every(r => r.map === 44 && r.tier === 15));
  assert.equal(late.world.resources[0].rewards.gold, first.rewards.gold * 15);
  assert.equal(late.world.resources[0].remaining, first.world.resources[0].remaining);
  for (const room of late.world.resources) {
    const failed = await a.send('resource', { id: room.id });
    assert.equal(failed.win, false);
    assert.deepEqual(failed.items, []);
    assert.ok(Object.values(failed.rewards).every(n => !n));
    assert.deepEqual(failed.s, late.s);
    assert.deepEqual(failed.world.resources, late.world.resources);
  }
  seed(a.id, s => { s.heroes[0].lv = 10000; });
  const changed = await a.send('map', { map: 4 });
  assert.equal(changed.world.resources[0].remaining, 2);
  const request = { id: 3, requestId: 'one-cache' };
  const [one, retry] = await Promise.all([a.send('resource', request), a.send('resource', request)]);
  assert.equal(one.win, true);
  assert.equal(one.map, 44);
  assert.equal(one.s.map, 4);
  assert.equal(one.items.length, 3);
  assert.ok(one.items.every(i => i.region === 14 && i.set === one.s.stages[44].set && i.power > 0));
  assert.equal(new Set(one.items.map(i => i.id)).size, 3);
  assert.deepEqual(one.s.bag.slice(-3).map(i => i.id), one.items.map(i => i.id));
  assert.deepEqual(one, retry);
  assert.equal(one.world.resources[3].remaining, 0);
  await a.fail('resource', { id: 3, requestId: 'different-cache' });
  await a.fail('resource', { id: 2, requestId: request.requestId });
});

test('秘藏空位不足不发部分奖励，满包能领材料，最后一次额度并发只成功一次', async t => {
  const { guest } = await fixture(t);
  const a = await guest('星河', '弓箭手');
  seed(a.id, s => {
    while (s.bag.length <= BAG_MAX) s.bag.push(drop(s,'idle',()=>0));
  });
  const full = await a.send('resource', { id: 2 });
  assert.equal(full.win, true);
  assert.equal(full.s.bagUsed, BAG_MAX);
  for (const item of full.s.bag.slice(-2)) await a.send('sell', { id: item.id });
  const before = await a.sync();
  await a.fail('resource', { id: 3 });
  const next = await a.sync();
  assert.deepEqual(next.s, before.s);
  assert.equal(next.world.resources[3].remaining, 1);
  await a.send('sell', { id: next.s.bag.at(-1).id });
  const race = await Promise.all(['left', 'right'].map(key => a.send('resource', { id: 3, requestId: key }, 0)));
  assert.equal(race.filter(r => r.win).length, 1);
  assert.equal(race.filter(r => r.error).length, 1);
  assert.equal((await a.sync()).s.bagUsed, BAG_MAX);
});

test('交易所并发交割，撤回与绑定校验，款项仅可来自指定流通币种', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河'), c = await guest('长风');
  const original = (await a.sync()).s;
  const [weapon, wings, armor] = original.bag;
  const list = { id: armor.id, price: 120, currency: 'dia' };
  await a.fail('list', { ...list, currency: 'boundDia' });
  await a.fail('list', { ...list, price: 0 });
  await a.fail('list', { ...list, price: 1.5 });
  await a.fail('list', { ...list, id: weapon.id });
  await a.send('unequip', { id: weapon.id });
  await a.fail('list', { ...list, id: weapon.id });
  const expensive = (await a.send('list', { ...list, price: original.dia + 1 })).world.market[0];
  await b.fail('buy', { id: expensive.id });
  await b.fail('cancel', { id: expensive.id });
  await a.send('cancel', { id: expensive.id });
  const offer = (await a.send('list', list)).world.market[0];
  await a.fail('list', list);
  await a.fail('equip', { id: armor.id });
  await a.fail('sell', { id: armor.id });
  await a.fail('buy', { id: offer.id });
  const request = { id: offer.id, requestId: 'purchase' };
  const results = await Promise.all([b, c].map(user => user.send('buy', request, 0)));
  assert.equal(results.filter(r => r.error).length, 1);
  const [winner, loser] = results[0].error ? [c, b] : [b, c];
  const bought = await winner.send('buy', request);
  assert.equal(bought.s.bag.filter(item => item.id === armor.id).length, 1);
  assert.equal(bought.s.dia, original.dia - list.price);
  assert.equal(bought.s.boundDia, original.boundDia);
  assert.equal(state(a.id).dia, original.dia + list.price);
  assert.equal(state(loser.id).dia, original.dia);
  await a.fail('cancel', { id: offer.id });
  const gold = (await a.send('list', { id: wings.id, price: 300, currency: 'gold' })).world.market[0];
  const last = state(a.id).last;
  elapse(2 * hour);
  await loser.send('buy', { id: gold.id });
  assert.equal(state(a.id).last, last);
  assert.equal(state(a.id).gold, original.gold + gold.price);
  assert.equal(state(loser.id).gold, original.gold - gold.price);
  assert.equal((await a.sync()).s.pending.elapsed, 2 * hour);
});

test('上架重试、撤单与购买并发只能交割一次，重启后重放不复制装备或款项', async t => {
  const { guest, restart } = await fixture(t);
  const a = await guest('暮刃'), b = await guest('星河');
  const original = (await a.sync()).s;
  const item = original.bag.find(i => i.owner === -1 && !i.bound);
  const listing = { id: item.id, currency: 'dia', price: 50, requestId: 'post' };
  await Promise.all([a.send('list', listing), a.send('list', listing)]);
  const posted = await a.sync();
  assert.equal(posted.world.market.length, 1);
  assert.equal(posted.s.bag.some(i => i.id === item.id), false);
  const id = posted.world.market[0].id;
  const cancel = { id, requestId: 'remove' }, buy = { id, requestId: 'take' };
  const [sold, withdrawn] = await Promise.all([b.send('buy', buy, 0), a.send('cancel', cancel, 0)]);
  assert.notEqual(Boolean(sold.error), Boolean(withdrawn.error));
  restart();
  if (sold.error) await a.send('cancel', cancel);
  else await b.send('buy', buy);
  await a.send('list', listing);
  const seller = await a.sync(), buyer = await b.sync();
  assert.deepEqual(seller.world.market, []);
  const count = r => r.s.bag.filter(i => i.id === item.id).length;
  assert.equal(count(seller), sold.error ? 1 : 0);
  assert.equal(count(buyer), sold.error ? 0 : 1);
  const price = sold.error ? 0 : listing.price;
  assert.equal(seller.s.dia, original.dia + price);
  assert.equal(buyer.s.dia, original.dia - price);
  assert.equal(seller.s.boundDia, original.boundDia);
  assert.equal(buyer.s.boundDia, original.boundDia);
});

test('测试区永久隔离，白名单移除或生产环境无法加币', async t => {
  const { guest } = await fixture(t);
  const a = await guest('正式账号'), b = await guest('体验账号', null);
  process.env.IDLE_TEST_USERS = [a.id, b.id].join(',');
  await a.fail('adminGrant', { code: 'show me the money' });
  const created = await b.send('create', { job: '剑士' });
  assert.equal(created.world.admin, true);
  const granted = await b.send('adminGrant', { gold: 100_000_000 });
  assert.equal(granted.s.gold, created.s.gold + 1_000_000);
  assert.equal(granted.s.dia, created.s.dia + 10_000);
  const visible = await b.send('list', { id: granted.s.bag[1].id, currency: 'gold', price: 1 });
  await b.send('chat', { channel: 'world', text: '测试内容' });
  const { world } = await a.sync();
  assert.deepEqual(world.players.map(p => p.id), [a.id]);
  assert.deepEqual(world.chat, []);
  assert.deepEqual(world.market, []);
  await a.fail('buy', { id: visible.world.market[0].id });
  await a.fail('friendAdd', { id: b.id });
  await b.fail('arena', { id: a.id });
  await a.fail('dungeon', { room: 0, id: b.id });
  process.env.NODE_ENV = 'production';
  await b.fail('adminGrant');
  delete process.env.IDLE_TEST_USERS;
  process.env.NODE_ENV = 'test';
  await b.fail('adminGrant');
  assert.equal((await b.sync()).world.test, true);
  assert.deepEqual((await a.sync()).world.market, []);
});

test('钻石加速校验报价，同一请求并发重试只扣一次，开通前击杀和金币仍按常速计算', async t => {
  const { guest, elapse } = await fixture(t);
  const a = await guest('流星'), control = await guest('晨星');
  const before = (await a.sync()).s;
  assert.equal(before.gameSpeed, 1);
  assert.deepEqual(before.boostOffers, [[2, 20], [5, 60], [10, 120], [20, 240]]
    .map(([multiplier, cost]) => ({ multiplier, cost, durationMs: hour })));
  const offer = before.boostOffers[3];
  for (const fake of [{ multiplier: 21 }, { multiplier: 100 }, { cost: 1 }, { durationMs: 2 * hour }]) {
    const rejected = await a.fail('boost', { ...offer, ...fake });
    assert.match(rejected.error, /加速方案/);
  }
  assert.equal(state(a.id).dia, before.dia);
  assert.equal(state(a.id).boost, null);

  elapse(25_000);
  const normal = (await control.sync()).s;
  assert.ok(normal.kills > 0);
  const request = { ...offer, requestId: 'boost-twice' };
  const [first, retry] = await Promise.all([a.send('boost', request), a.send('boost', request)]);
  assert.deepEqual(retry.s, first.s);
  for (const key of ['kills', 'gold', 'work', 'clears']) assert.deepEqual(first.s[key], normal[key], key);
  assert.equal(first.s.dia, before.dia - offer.cost);
  assert.equal(first.s.boundDia, before.boundDia);
  assert.equal(first.s.gameSpeed, 20);
  assert.deepEqual(first.s.boost, { multiplier: 20, remainingMs: hour });
  await a.fail('boost', { ...before.boostOffers[0], requestId: request.requestId });
  assert.equal(state(a.id).dia, before.dia - offer.cost);
});

test('钻石加速不同请求并发只接受一笔，重启重放不会延长剩余时长', async t => {
  const { guest, elapse, restart } = await fixture(t);
  const a = await guest('追风');
  const before = (await a.sync()).s;
  const requests = ['one', 'two'].map(requestId => ({ ...before.boostOffers[1], requestId }));
  assert.ok(before.dia >= 2 * requests[0].cost);
  const race = await Promise.all(requests.map(r => a.send('boost', r, 0)));
  assert.equal(race.filter(r => !r.error).length, 1);
  assert.match(race.find(r => r.error).error, /不能叠加/);
  const winner = requests[race.findIndex(r => !r.error)];
  assert.equal(state(a.id).dia, before.dia - winner.cost);
  elapse(1_000);
  restart();
  const replay = (await a.send('boost', winner)).s;
  assert.deepEqual(replay.boost, { multiplier: winner.multiplier, remainingMs: hour - 1_000 });
  assert.equal(replay.dia, before.dia - winner.cost);
  assert.equal(replay.boundDia, before.boundDia);
});

test('钻石加速离线待领冻结，跨重启和到期分段结算，过期恢复常速且绑定钻石不能补足余额', async t => {
  const { guest, elapse, restart } = await fixture(t);
  const a = await guest('凌光'), control = await guest('晴空');
  const before = (await a.sync()).s;
  const request = { ...before.boostOffers[3], requestId: 'boost-across-restarts' };
  await a.send('boost', request);
  // 每段前半小时的 20 倍进度相当于对照账号挂满 10 小时，其余时长两者均为常速。
  for (const extra of [0, 5 * 60_000]) {
    elapse(hour / 2 + extra);
    const frozen = (await a.sync()).s;
    assert.equal(frozen.pending.boostMs, hour / 2);
    assert.equal(frozen.pending.ms, hour / 2 + extra);
    assert.equal(frozen.gameSpeed, extra ? 1 : 20);
    assert.deepEqual(frozen.boost, extra ? null : { multiplier: 20, remainingMs: hour / 2 });
    elapse(9.5 * hour);
    restart();
    const blocked = await a.fail('boost', before.boostOffers[0]);
    assert.match(blocked.error, /先领取/);
    const resumed = (await a.sync()).s;
    assert.deepEqual(resumed.pending, frozen.pending);
    assert.deepEqual(resumed.boost, frozen.boost);
    const normal = (await control.sync()).s.pending;
    assert.equal(normal.ms, 10 * hour + extra);
    for (const key of ['kills', 'work', 'exp', 'gold', 'food', 'gem', 'stone']) {
      assert.equal(resumed.pending[key], normal[key], key);
    }
    await a.send('claim', { id: resumed.pending.id });
    await control.send('claim', { id: normal.id });
  }
  elapse(25_000);
  const replay = (await a.send('boost', request)).s;
  const normal = (await control.sync()).s;
  assert.equal(replay.gameSpeed, 1);
  assert.equal(replay.boost, null);
  assert.equal(replay.kills, normal.kills);
  assert.deepEqual(replay.work, normal.work);
  assert.equal(replay.dia, before.dia - request.cost);
  assert.equal(replay.boundDia, before.boundDia);
  assert.ok(replay.dia < request.cost && replay.dia + replay.boundDia >= request.cost);
  const rejected = await a.fail('boost', { ...request, requestId: 'not-enough-dia' });
  assert.match(rejected.error, /流通钻石不足/);
  assert.equal(state(a.id).dia, replay.dia);
  assert.equal(state(a.id).boundDia, replay.boundDia);
  assert.equal(state(a.id).boost, null);
});

test('扩容并发报价只扣一次，重试保持容量，满包替换掉落强制失效增量前缀',async t=>{
  const {guest,elapse}=await fixture(t);
  const a=await guest('星辉守护');
  const offer={size:120,currency:'dia',cost:50};
  const race=await Promise.all(['x','y'].map(requestId=>a.send('expand',{...offer,requestId},0)));
  assert.equal(race.filter(r=>r.error).length,1);
  const replay=await a.send('expand',{...offer,requestId:race[0].error?'y':'x'});
  assert.equal(replay.s.dia,310);
  assert.equal(replay.s.bagMax,140);
  seed(a.id,s=>{
    while(s.bag.length<=140)s.bag.push(drop(s,'idle',()=>.8));
    s.work[0]=59999999;
    s.kills=5;
  });
  const old=(await a.sync()).s;
  t.mock.method(Math,'random',()=>0);
  elapse(2000);
  const next=(await a.send('sync',{scope:'field',bagRevision:old.bagRevision})).s;
  assert.equal(next.bagStart,undefined);
  assert.notEqual(next.bagRevision,old.bagRevision);
  assert.equal(next.bagUsed,140);
  assert.equal(next.bag.at(-1).quality,'orange');
  assert.equal(next.recycled,1);
  const inc=(await a.send('sync',{scope:'field',bagRevision:next.bagRevision})).s;
  assert.equal(inc.bagStart,141);
  assert.equal(inc.bag.length,0);
});

test('旧四人账号仅保留三人出战，候补换阵带回原装备，不复制或占背包',async t=>{
  const {guest,restart}=await fixture(t);
  const a=await guest('苍穹');
  seed(a.id,s=>{
    s.heroes=Array.from({length:4},(_,n)=>({...s.heroes[0],lv:10+n}));
    s.bag[1].owner=3;
    s.bag[1].bound=true;
    s.bag[1].add=10;
    s.bag[1].lv=15;
    s.main=0;
    s.kills=500;
  });
  const before=state(a.id);
  const sync=await a.sync();
  assert.equal(sync.s.heroes.length,3);
  assert.equal(sync.s.reserve.lv,13);
  assert.equal(sync.s.bagUsed,2);
  assert.equal(sync.s.bag.some(i=>i.id===before.bag[1].id),false);
  await a.fail('recruit',{job:'剑士'});
  const change={index:0,requestId:'change'};
  const updated=await a.send('swapReserve',change);
  assert.equal(updated.s.reserve.lv,10);
  assert.equal(updated.s.heroes[0].lv,13);
  assert.equal(updated.s.bag.find(i=>i.owner===0).id,before.bag[1].id);
  restart();
  const retry=await a.send('swapReserve',change);
  assert.deepEqual(retry.s,updated.s);
  await a.send('swapReserve',{index:0});
  const saved=state(a.id);
  assert.equal(saved.reserve.gear[0].add,10);
  assert.equal(saved.reserve.gear[0].lv,15);
  assert.deepEqual([...saved.bag,...saved.reserve.gear].map(x=>x.id).sort(),before.bag.map(x=>x.id).sort());
});

test('商店六种道具两种币种，重试、伪造数量与报价、余额不足均不会多发',async t=>{
  const {guest,restart}=await fixture(t);
  const a=await guest('城主');
  seed(a.id,s=>{s.gold=2000000;s.dia=3000;delete s.ward;});
  let {s}=await a.sync();
  assert.equal(s.shop.length,6);
  for(const entry of s.shop)for(const currency of ['gold','dia']){
    const req={key:entry.key,currency,packs:2,cost:entry[currency]*2,requestId:randomUUID()};
    const order=await a.send('shopBuy',req);
    assert.equal(order.s[entry.key],s[entry.key]+entry.count*2);
    assert.equal(order.s[currency],s[currency]-req.cost);
    assert.equal(order.s.boundDia,s.boundDia);
    assert.deepEqual((await a.send('shopBuy',req)).s,order.s);
    s=order.s;
  }
  const req={key:'food',currency:'gold',packs:1,cost:20000};
  for(const patch of [{key:'gold'},{currency:'boundDia'},{cost:-1},{packs:.5},{packs:101,cost:2020000},{packs:0,cost:0}]){
    await a.fail('shopBuy',{...req,...patch});
  }
  restart();
  assert.deepEqual((await a.sync()).s,s);
  seed(a.id,x=>{x.dia=0;});
  await a.fail('shopBuy',{...req,currency:'dia',cost:10});
  assert.equal(state(a.id).food,s.food);
});

test('普通副本、资源副本和首领购买各自到账，重试不重扣，跨上海零点失效',async t=>{
  const {guest,elapse,restart}=await fixture(t);
  const a=await guest('追月');
  const start=await a.sync();
  const buy=async(kind,index,patch={})=>({kind,index,day:start.world.runDay,cost:start.world.runPrices[kind],...patch});
  for(const args of [await buy('boss',4),await buy('resource',4),await buy('dungeon',1),await buy('boss',0,{cost:0})])await a.fail('buyRun',args);
  for(const [kind,index] of [['boss',0],['resource',1],['dungeon',0]]){
    const order=await buy(kind,index,{requestId:randomUUID()});
    const r=await a.send('buyRun',order);
    assert.deepEqual((await a.send('buyRun',order)).s,r.s);
  }
  restart();
  const paid=await a.sync();
  assert.equal(paid.s.dia,start.s.dia-70);
  assert.equal(paid.s.boundDia,start.s.boundDia);
  assert.equal(paid.world.dungeon.remaining,4);
  assert.deepEqual(paid.world.resources.map(r=>r.remaining),[3,4,2,1]);
  assert.deepEqual(player(paid,a.id).runs,bossRuns(4));
  const win=await a.send('fight',{boss:0});
  assert.equal(win.win,true);
  assert.deepEqual(player(win,a.id).runs,bossRuns(3));
  elapse(13*hour);
  await a.fail('buyRun',await buy('resource',1));
  const reset=await a.sync();
  assert.equal(reset.world.dungeon.remaining,3);
  assert.deepEqual(reset.world.resources.map(r=>r.remaining),[3,3,2,1]);
  assert.equal(reset.s.dia,win.s.dia);
  seed(a.id,s=>{s.dia=0;});
  await a.fail('buyRun',await buy('boss',0,{day:reset.world.runDay}));
  assert.equal(state(a.id).dia,0);
});
