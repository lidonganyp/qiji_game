import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, drop, act, itemView } from '../../apps/server/src/game/idle.js';

function batch(quality, count) {
  const s = fresh('弓箭手', 0);
  const rng = () => ({ blue: 0.8, purple: 0.15, orange: 0.01 })[quality];
  const loot = Array.from({ length: count }, () => drop(s, 'idle', rng));
  s.bag.push(...loot);
  const currency = quality === 'orange' ? 'dia' : 'gold';
  const quote = loot.reduce((n, item) => n + itemView(item).sell[currency], 0);
  const cmd = { type: 'salvage', quality, ids: loot.map(i => i.id), quote };
  return { s, cmd, loot, currency };
}

function reject(s, cmd, why) {
  const before = structuredClone(s);
  assert.throws(() => act(s, cmd), why);
  assert.deepEqual(s, before);
}

for (const quality of ['blue', 'purple', 'orange']) {
  test('批量回收 ' + quality + ' 按系统单件总价结算，只处理选中的 24 件，拒绝重放', () => {
    const { s, cmd, loot, currency } = batch(quality, 24);
    assert.ok(cmd.quote > 0);
    const unseen = drop(s);
    s.bag.push(unseen);
    const before = structuredClone(s);
    const unit = currency === 'dia' ? '钻石' : '金币';
    assert.equal(act(s, cmd), '回收 24 件 · ' + unit + ' +' + cmd.quote);
    for (const key of ['gold', 'dia', 'boundDia']) {
      assert.equal(s[key], before[key] + (key === currency ? cmd.quote : 0));
    }
    assert.ok(s.bag.includes(unseen));
    assert.ok(loot.every(item => !s.bag.includes(item)));
    reject(s, cmd, /装备状态/);
  });
}

test('只允许明确指定单一品质，省略品质保持原先仅回收蓝装的行为', () => {
  const { s, cmd } = batch('purple', 2);
  const legacy = { ...cmd };
  delete legacy.quality;
  reject(s, legacy, /装备状态/);
  for (const quality of ['all', 'red', '', null, ['purple'], 0]) reject(s, { ...cmd, quality }, /品质/);
  for (const quality of ['blue', 'orange']) reject(s, { ...cmd, quality }, /装备状态/);
  const blue = batch('blue', 1);
  delete blue.cmd.quality;
  assert.match(act(blue.s, blue.cmd), /金币/);
});

test('混入任意受保护装备、重复编号、过期报价或超过上限时整批不扣不发', () => {
  const { s, cmd } = batch('orange', 2);
  for (const patch of [{ owner: 0 }, { protected: true }, { locked: true },
    { quality: 'purple' }]) {
    const mixed = structuredClone(s);
    Object.assign(mixed.bag.at(-1), patch);
    reject(mixed, cmd, /装备状态/);
  }
  reject(s, { ...cmd, quote: cmd.quote + 1 }, /价格/);
  reject(s, { ...cmd, ids: [cmd.ids[0], '不存在'] }, /装备状态/);
  reject(s, { ...cmd, ids: [cmd.ids[0], cmd.ids[0]] }, /重复/);
  reject(s, { ...cmd, ids: [] }, /24/);
  const oversized = batch('purple', 25);
  reject(oversized.s, oversized.cmd, /24/);
});
