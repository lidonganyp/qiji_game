import test from 'node:test';
import assert from 'node:assert/strict';
import { act, advance, BAG_MAX, drop, fresh, gainExp, itemView, power, view } from '../../apps/server/src/game/idle.js';

const HOUR = 3_600_000;
const jobs = ['剑士', '魔法师', '弓箭手'];
const reload = s => JSON.parse(JSON.stringify(s));
const rolls = (...values) => () => values.shift() ?? 0;
const claim = s => ({ type: 'claim', id: s.pending.id });

function armed(job) {
  const s=fresh(job,0);
  act(s,{type:'equip',id:s.bag[0].id});
  return s;
}

test('横屏版初始职业、职业武器、通用装备和战斗速度', () => {
  assert.throws(() => fresh('魔剑仙', 0), /请选择/);
  const speeds = new Set();
  for (const job of jobs) {
    const s = fresh(job, 0);
    assert.ok(s.bag.every(i=>i.owner===-1 && !i.bound));
    act(s,{type:"equip",id:s.bag[0].id});
    const v = view(s);
    assert.equal(v.heroes.length, 1);
    const weapon = v.bag.find(i => i.owner === 0);
    assert.equal(weapon.job, job);
    assert.equal(weapon.bound, true);
    assert.equal(weapon.slot, '武器');
    assert.deepEqual(v.bag.filter(i => !i.bound).map(i => i.slot), ['翅膀', '铠甲', '武器']);
    assert.ok(v.power >= 9000);
    speeds.add(v.killsPerMin);
    advance(s, 5_000);
    assert.ok(s.kills > 0 && s.gold > v.gold && s.heroes[0].exp > 0);
    const snapshot = reload(s);
    advance(s, 5_000);
    advance(s, 4_999);
    assert.deepEqual(s, snapshot);
  }
  assert.equal(speeds.size, 3);
});

test('每五秒轮询累积击杀，45 关逐个解锁，回刷保留各关进度', () => {
  const s = armed('魔法师');
  assert.throws(() => act(s, { type: 'map', map: 1 }), /尚未解锁/);
  const v = view(s);
  assert.equal(v.stages.length, 45);
  assert.equal(new Set(v.stages.map(m => m.monster)).size, 45);
  assert.deepEqual([...new Set(v.stages.map(m => m.name))], ['暮松林', '寒霜圣殿', '熔岩遗迹',
    '翡翠树庭', '幽烛地牢', '沉星海都', '落金沙海', '云端神域', '赤月要塞', '齿轮港湾', '紫晶深窟', '千灯古城', '雾隐龙泽', '永夜王庭', '星陨天穹']);
  // 后期关卡模拟实际招募、换装、清包，仍然通过服务器正常计时推进。
  for (const [map, stage] of v.stages.entries()) {
    act(s, { type: 'map', map });
    for (let n = 0; n < 12_000 && s.clears[map] < stage.goal; n++) {
      advance(s, s.last + 5_000, () => 0.2);
      if (s.kills >= v.unlockAt[s.heroes.length]) act(s,{type:'recruit',job:'魔法师'});
      if (s.bag.length > 96) {
        for (const i of s.bag.slice(4,72)) act(s,{type:'sell',id:i.id});
      }
    }
    assert.ok(view(s).progress >= stage.goal);
    assert.equal(s.unlocked, Math.min(map + 1, 44));
    assert.equal(s.pending, null);
  }
  const first = s.clears[0];
  act(s, { type: 'map', map: 0 });
  advance(s, s.last + 5_000);
  assert.ok(s.clears[0] > first);
  assert.equal(s.unlocked, 44);
  assert.ok(s.heroes[0].lv > 1 && s.bag.length > v.bag.length);
  for (const map of [-1, 45, 0.5, '0']) assert.throws(() => act(s, { type: 'map', map }));
});

test('三剑士可独立成长，第三人强化会加快同条件战斗，主角切换不改变总战力', () => {
  const s = armed('剑士');
  for (const kills of view(s).unlockAt.slice(1)) {
    const recruit = { type: 'recruit', job: '剑士' };
    s.kills = kills - 1;
    assert.throws(() => act(s, recruit), /击杀/);
    gainExp(s, 300);
    s.kills++;
    act(s, recruit);
  }
  assert.throws(() => act(s, { type: 'recruit', job: '魔法师' }), /已满/);
  assert.ok(s.heroes[0].lv > s.heroes[2].lv);
  const id = s.bag[3].id;
  act(s, { type: 'equip', index: 2, id });
  assert.throws(() => act(s, { type: 'equip', index: 1, id }), /卸下/);
  assert.deepEqual(s.bag.filter(i => i.slot === '武器').map(i => i.owner), [0, 2]);
  const before = view(s);
  const weaker = reload(s);
  act(s, { type: 'upgrade', id }, 0, () => 0);
  const after = view(reload(s));
  assert.deepEqual(before.heroes[0], after.heroes[0]);
  assert.ok(after.heroes[2].attack > before.heroes[2].attack);
  assert.ok(after.power > before.power);
  assert.equal(after.power, after.heroes.reduce((n, h) => n + h.power, after.pets[after.pet].power));
  act(s, { type: 'main', index: 2 });
  assert.equal(power(s), after.power);
  advance(weaker, HOUR);
  advance(s, HOUR);
  assert.ok(s.pending.kills > weaker.pending.kills);
});

test('换装前后战力差包含套装，槽位自动替换，卸下仍绑定，拒绝跨职业穿戴', () => {
  const s = armed('剑士');
  const v = view(s);
  const wings = v.bag[1];
  assert.ok(wings.delta > wings.power);
  act(s, { type: 'equip', id: wings.id });
  assert.equal(power(s) - v.power, wings.delta);
  assert.ok(view(s).heroes[0].sets[0].power > 0);
  const replacement = view(s).bag[3];
  const before = power(s);
  act(s, { type: 'equip', id: replacement.id });
  assert.equal(power(s) - before, replacement.delta);
  assert.equal(s.bag[0].owner, -1);
  assert.throws(() => act(s, { type: 'sell', id: replacement.id }), /卸下/);
  act(s, { type: 'unequip', id: replacement.id });
  assert.equal(reload(s).bag[3].bound, true);
  const bow = drop(s, 'boss', rolls(0, 0, 0.99));
  s.bag.push(bow);
  assert.throws(() => act(s, { type: 'equip', id: bow.id }), /弓箭手/);
  assert.equal(bow.bound, false);
});

test('离线上限 12 小时，暂不领取时固定战利品，领后重新计时，旧批次不能再次领取', () => {
  for (const hours of [8, 12, 16]) {
    const s = armed('弓箭手');
    const start = view(s);
    advance(s, hours * HOUR, () => 0);
    const pending = reload(s.pending);
    assert.equal(pending.ms, Math.min(hours, 12) * HOUR);
    assert.equal(pending.elapsed, hours * HOUR);
    assert.ok(pending.items.length && pending.items[0].quality === 'orange');
    assert.equal(s.gold, start.gold);
    const retry = reload(s);
    const now = 36 * HOUR;
    advance(retry, now, () => assert.fail('等待领取时不应重抽'));
    assert.deepEqual(retry.pending, pending);
    const ticket = claim(retry);
    act(retry, ticket, now);
    assert.equal(retry.gold, start.gold + pending.gold);
    assert.equal(retry.kills, pending.kills);
    assert.deepEqual(retry.bag.slice(start.bag.length), pending.items);
    assert.equal(retry.pending, null);
    assert.throws(() => act(retry, ticket, now), /已领取/);
    advance(retry, now + 2 * HOUR);
    assert.equal(retry.pending.ms, 2 * HOUR);
    assert.throws(() => act(retry, ticket, now + 2 * HOUR), /失效/);
    assert.notEqual(retry.pending.id, ticket.id);
  }
});

test('离线收益只归离开时的角色和关卡，待领期间改阵容不会追溯加经验', () => {
  const s = armed('剑士');
  advance(s, 55_000);
  advance(s, 115_000);
  const batch = reload(s.pending);
  assert.equal(batch.reason, 'offline');
  act(s, { type: 'map', map: 1 });
  act(s, { type: 'recruit', job: '魔法师' });
  act(s, claim(s), 115_000);
  assert.equal(s.heroes[1].exp, 0);
  assert.equal(s.heroes[1].lv, 1);
  assert.equal(s.clears[1], 0);
  assert.ok(s.clears[0] >= batch.kills);
});

test('在线满包及离线满包时整批保留，腾出空间后仅发一次', () => {
  for (const ms of [30_000, HOUR]) {
    const s = fresh('魔法师',0);
    while (s.bag.length < BAG_MAX) s.bag.push(drop(s,'idle',()=>0));
    advance(s, ms,()=>0);
    assert.equal(s.bag.length, BAG_MAX);
    assert.equal(s.pending.reason, ms < 60_000 ? 'full' : 'offline');
    const ticket = claim(s);
    const before = reload(s);
    assert.throws(() => act(s, ticket, ms), /格背包/);
    assert.deepEqual(s, before);
    const items = s.pending.items;
    for (let i = 0; i < items.length; i++) act(s, { type: 'sell', id: s.bag.at(-1).id });
    act(s, ticket, ms);
    assert.equal(s.bag.length, BAG_MAX);
    assert.deepEqual(s.bag.slice(-items.length), items);
    assert.throws(() => act(s, ticket, ms));
  }
});

test('首领独立随机装备与词条，允许结果相同，但实例各自唯一且不自动入包', () => {
  const s = armed('魔法师');
  const before = reload(s);
  const one = drop(s, 'boss', () => 0);
  const two = drop(s, 'boss', () => 0);
  const other = drop(s, 'boss', () => 0.7);
  assert.notEqual(one.id, two.id);
  assert.deepEqual({ ...one, id: two.id }, two);
  assert.notEqual(one.name, other.name);
  assert.notEqual(one.affix, other.affix);
  assert.equal(one.owner, -1);
  assert.equal(one.bound, false);
  assert.deepEqual(s, before);
});

test('固定分位抽取武器，自有职业权重只计算一次，所有职业都有机会', () => {
  function sample(roster) {
    const s = fresh(roster[0], 0);
    s.kills = 200;
    for (const job of roster.slice(1)) act(s, { type: 'recruit', job });
    act(s, { type: 'main', index: roster.length - 1 });
    const counts = [0, 0, 0];
    for (let n = 0; n < 1800; n++) {
      const i = drop(s, n % 2 ? 'boss' : 'idle', rolls(0.4, 0, (n + 0.5) / 1800));
      counts[jobs.indexOf(i.job)]++;
    }
    return counts;
  }
  assert.deepEqual(sample(['剑士']), [1200, 300, 300]);
  assert.deepEqual(sample(Array(3).fill('剑士')), [1200, 300, 300]);
  assert.deepEqual(sample(['剑士', '魔法师']), [800, 800, 200]);
  assert.deepEqual(sample(jobs), [600, 600, 600]);
});

test('强化消耗与预览一致，低档失败不掉级，高档失败区分保持或降级', () => {
  const s = armed('剑士');
  const i = s.bag[0];
  const command = { type: 'upgrade', id: i.id };
  const { cost, preview } = itemView(i);
  const { gold, stone } = s;
  assert.match(act(s, command, 0, rolls(0.99, 0)), /保持/);
  assert.equal(i.lv, 9);
  assert.equal(s.gold, gold - cost.gold);
  assert.equal(s.stone, stone - cost.stone);
  act(s, command, 0, () => 0);
  assert.equal(itemView(i).power, preview);
  assert.match(act(s, command, 0, rolls(0.99, 0.9)), /保持/);
  assert.equal(i.lv, 10);
  assert.match(act(s, command, 0, rolls(0.99, 0)), /降至/);
  assert.equal(i.lv, 9);
  assert.equal(reload(s).bag[0].bound, true);
  while (i.lv < 15) act(s, command, 0, () => 0);
  const saved = reload(s);
  assert.throws(() => act(s, command), /满级/);
  assert.deepEqual(s, saved);
});

test('追加、镶嵌、宠物出战与成长会影响实战，资源不足操作没有副作用', () => {
  const s = armed('弓箭手');
  s.gem = 15;
  const id = s.bag[0].id;
  for (const [type, cap] of [['gem', 5], ['add', 10]]) {
    for (let n = 0; n < cap; n++) {
      const previous = power(s);
      act(s, { type, id },0,()=>0);
      assert.ok(power(s) > previous);
    }
    assert.throws(() => act(s, { type, id }), /满级/);
  }
  assert.equal(s.gem, 0);
  const initial = power(s);
  act(s, { type: 'feed', index: 2 });
  assert.equal(power(s), initial);
  act(s, { type: 'pet', index: 2 });
  assert.ok(power(s) > initial);
  s.food = 0;
  s.gold = 0;
  const empty = reload(s);
  assert.throws(() => act(s, { type: 'feed', index: 2 }), /不足/);
  assert.throws(() => act(s, { type: 'upgrade', id }), /不足/);
  assert.deepEqual(s, empty);
});

test('回收价格按装备结算，金币和钻石独立入账，不扣绑定钻石，不得重复回收', () => {
  const s = armed('剑士');
  act(s, { type: 'unequip', id: s.bag[0].id });
  for (const i of view(s).bag.slice(0, 2)) {
    const { gold, dia, boundDia } = s;
    const cmd = { type: 'sell', id: i.id };
    act(s, cmd);
    assert.ok(i.sell.gold > 0 || i.sell.dia > 0);
    assert.throws(() => act(s, cmd), /背包/);
    assert.equal(s.gold, gold + i.sell.gold);
    assert.equal(s.dia, dia + i.sell.dia);
    assert.equal(s.boundDia, boundDia);
  }
});

test('喂养使用绑定钻石独立扣款，每级 20，余额不足不能改扣钻石或宠粮', () => {
  const s = armed('魔法师');
  const { dia, food, boundDia } = s;
  const command = { type: 'feedBound', index: 1 };
  const before = view(s).pets[1];
  assert.equal(before.boundCost, 20);
  act(s, command);
  assert.equal(s.pets[1].lv, before.lv + 1);
  assert.equal(s.boundDia, boundDia - before.boundCost);
  assert.equal(s.dia, dia);
  assert.equal(s.food, food);
  s.boundDia = 19;
  const empty = reload(s);
  assert.throws(() => act(s, command), /绑定钻石不足/);
  assert.deepEqual(s, empty);
  s.boundDia = 2000;
  while (s.pets[1].lv < 100) act(s, command);
  const full = reload(s);
  assert.equal(view(s).pets[1].boundCost, 0);
  assert.throws(() => act(s, command), /满级/);
  assert.throws(() => act(s, { type: 'feed', index: 1 }), /满级/);
  assert.deepEqual(s, full);
});

test('跨越多次升级与换装，相同在线时长的产出不依赖轮询或操作频率', () => {
  const start = armed('剑士');
  advance(start, 55_000);
  act(start, { type: 'recruit', job: '魔法师' });
  const play = interval => {
    const s = reload(start);
    const until = time => {
      while (s.last < time) advance(s, Math.min(s.last + interval, time), () => 0.42);
    };
    until(98_765);
    act(s, { type: 'equip', id: s.bag[2].id, index: 1 });
    until(162_501);
    act(s, { type: 'map', map: 1 });
    until(237_001);
    for (const i of s.bag) delete i.id; // 每次掉落使用不同 UUID。
    return s;
  };
  const baseline = play(5000);
  assert.ok(baseline.heroes.every(h => h.lv > 1));
  assert.equal(baseline.pending, null);
  assert.deepEqual(play(59_999), baseline);
  assert.deepEqual(play(107), baseline);
});

test('临近满包的在线整批收益不会丢失，期间收到额外奖励仍可回收并领取', () => {
  const s = fresh('弓箭手',0);
  while (s.bag.length < BAG_MAX - 1) {
    const item = drop(s);
    item.bound = true;
    s.bag.push(item);
  }
  const reference = reload(s);
  reference.bag.splice(5);
  advance(reference, 59_999, () => 0);
  advance(s, 59_999, () => 0);
  assert.ok(s.pending.items.length > 1);
  const batch = reload(s.pending);
  const ticket = claim(s);
  const reward = drop(s, 'boss');
  s.bag.push(reward);
  gainExp(s, 100);
  gainExp(reference, 100);
  advance(s, 2 * HOUR);
  assert.deepEqual(s.pending, batch);
  assert.throws(() => act(s, ticket, 2 * HOUR), /腾出/);
  let gold = 0;
  let dia = 0;
  for (let k = 0; k < batch.items.length; k++) {
    const item = itemView(s.bag[4]);
    assert.ok(item.bound);
    gold += item.sell.gold;
    dia += item.sell.dia;
    act(s, { type: 'sell', id: item.id });
  }
  act(s, ticket, 2 * HOUR);
  assert.equal(s.bag.length, BAG_MAX);
  assert.ok(s.bag.some(i => i.id === reward.id));
  assert.deepEqual(s.bag.slice(-batch.items.length), batch.items);
  assert.equal(s.gold, reference.gold + gold);
  assert.equal(s.dia, reference.dia + dia);
  for (const key of ['heroes', 'kills', 'work', 'stone', 'gem', 'food', 'clears']) {
    assert.deepEqual(s[key], reference[key]);
  }
  assert.equal(s.last, 2 * HOUR);
});

test('批量回收仅处理确认的指定蓝装，报价变化及重复提交都不会多发金币', () => {
  const s = armed('剑士');
  const loot = Array.from({ length: 4 }, () => drop(s, 'idle', () => 0.52));
  s.bag.push(...loot);
  const chosen = loot.slice(0, 2);
  const quote = chosen.reduce((n, i) => n + itemView(i).sell.gold, 0);
  const a = { type: 'salvage', ids: chosen.map(i => i.id), quote };
  const gold = s.gold;
  assert.throws(() => act(s, { ...a, ids: [a.ids[0], a.ids[0]] }), /选择/);
  assert.throws(() => act(s, { ...a, quote: 1 }), /价格/);
  for (const patch of [{quality:'orange'}, {owner:0}]) {
    const copy = reload(s);
    Object.assign(copy.bag.find(i => i.id === a.ids[1]), patch);
    assert.throws(() => act(copy, a), /装备状态/);
    assert.equal(copy.gold, gold);
  }
  act(s, a);
  assert.equal(s.gold, gold + quote);
  assert.ok(loot.slice(2).every(i => s.bag.includes(i)));
  assert.throws(() => act(s, a), /装备状态/);
  assert.equal(s.gold, gold + quote);
});
