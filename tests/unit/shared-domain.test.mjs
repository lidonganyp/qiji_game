import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveHit } from '@qiji/shared/domain/combat/resolveHit.js';
import { PlayerState, createInitialState } from '@qiji/shared/domain/PlayerState.js';
import { addToInventory, equipItem, unequipItem, equipmentsOf } from '@qiji/shared/domain/inventory.js';
import { expForLevel } from '@qiji/shared/domain/progression.js';

function makeItem(overrides = {}) {
  return {
    id: `it_${Math.random().toString(36).slice(2)}`,
    name: '铁剑',
    slot: 'weapon',
    quality: 'green',
    basePower: 120,
    power: 120,
    affixes: [],
    equipped: false,
    ...overrides,
  };
}

test('resolveHit：伤害至少为 1，且暴击/减伤在合法区间', () => {
  for (let i = 0; i < 200; i++) {
    const hit = resolveHit({ atk: 100, critRate: 0.5, dmgReduce: 0.2, element: 'fire', targetElement: 'wood' });
    assert.ok(hit.amount >= 1, '伤害应至少为 1');
    assert.ok(hit.amount <= 100 * 1.2 * 2 * 0.8 * 2, '伤害不应超出公式上限');
    assert.equal(typeof hit.crit, 'boolean');
  }
});

test('resolveHit：减伤封顶 80%，0 攻击也返回 1', () => {
  const hit = resolveHit({ atk: 0, critRate: 0, dmgReduce: 5 });
  assert.equal(hit.amount, 1);
  assert.equal(hit.crit, false);
});

test('背包：满包拒绝、同 id 去重、穿戴同部位自动替换', () => {
  const inventory = [];
  const sword1 = makeItem({ name: '铁剑' });
  const sword2 = makeItem({ name: '钢剑', power: 200 });
  assert.equal(addToInventory(inventory, sword1).added, true);
  assert.equal(addToInventory(inventory, sword1).duplicated, true);
  assert.equal(inventory.length, 1);

  addToInventory(inventory, sword2);
  const equipped = equipItem(inventory, sword1.id);
  assert.equal(equipped.ok, true);
  assert.equal(inventory.find(i => i.id === sword1.id).equipped, true);

  const replaced = equipItem(inventory, sword2.id);
  assert.equal(replaced.ok, true);
  assert.equal(replaced.replaced.id, sword1.id);
  assert.equal(inventory.find(i => i.id === sword1.id).equipped, false);
  assert.deepEqual(equipmentsOf(inventory).map(i => i.id), [sword2.id]);

  const removed = unequipItem(inventory, sword2.id);
  assert.equal(removed.ok, true);
  assert.equal(equipmentsOf(inventory).length, 0);

  assert.equal(addToInventory(inventory, makeItem(), 1).added, false);
});

test('PlayerState：穿戴提升属性与战力，卸下后回落', () => {
  const state = new PlayerState({ data: createInitialState({ classId: 'sword', displayName: '测试' }) });
  const beforeStats = state.getStats();
  const beforePower = state.snapshot().power;

  const item = makeItem({ slot: 'weapon', basePower: 500, power: 500, quality: 'purple' });
  assert.equal(state.addItem(item).added, true);
  assert.equal(state.equip(item.id).ok, true);
  const afterStats = state.getStats();
  assert.ok(afterStats.classAtk >= beforeStats.classAtk, '穿戴后攻击不应下降');
  assert.ok(state.snapshot().power > beforePower, '穿戴后战力应提升');
  assert.equal(state.snapshot().equipment.length, 1);

  assert.equal(state.unequip(item.id).ok, true);
  assert.equal(state.snapshot().equipment.length, 0);
});

test('升级：经验曲线递增，升级后属性与生命上限提升', () => {
  assert.ok(expForLevel(2) > expForLevel(1));
  const state = new PlayerState({ data: createInitialState({ classId: 'sword' }) });
  const baseHp = state.getStats().maxHp;
  const levels = state.addExp(expForLevel(1) + expForLevel(2));
  assert.ok(levels >= 2, `应至少升 2 级，实际 ${levels}`);
  assert.ok(state.getStats().maxHp > baseHp);
  assert.equal(state.data.hp, state.getStats().maxHp, '升级应回满生命');
});
