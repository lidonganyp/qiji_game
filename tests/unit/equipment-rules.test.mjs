import test from 'node:test';
import assert from 'node:assert/strict';
import {
  E_POOL, REFINE, equipmentBonuses, computeStats, computePower, setEffects,
} from '@qiji/shared';
import { createInitialState, PlayerState } from '@qiji/shared/domain/PlayerState.js';
import { createItemOfQuality, rollExcellentAffixes } from '../../apps/server/src/game/loot.js';
import { validateSaveData } from '../../apps/server/src/services/saveService.js';

const byBaseId = (baseId) => E_POOL.find(e => e.baseId === baseId);

function makeItem(baseId, overrides = {}) {
  const base = byBaseId(baseId);
  return {
    id: `it_${baseId}`,
    baseId: base.baseId,
    name: base.name,
    slot: base.slot,
    quality: base.quality,
    basePower: base.basePower,
    power: base.basePower,
    icon: base.icon,
    affixes: [...(base.affixes || [])],
    tier: base.tier,
    setId: base.setId || null,
    setName: base.setName || null,
    grade: 'normal',
    refineLevel: 0,
    equipped: true,
    level: 1,
    ...(base.weaponType ? { weaponType: base.weaponType } : {}),
    ...overrides,
  };
}

test('淬炼：refineLevel 按 REFINE.POWER_PCT 增幅基础战力与普通词条', () => {
  const base = makeItem('wpn_fine_steel_sword', { refineLevel: 0 });
  const refined = makeItem('wpn_fine_steel_sword', { refineLevel: 5 });
  const b0 = equipmentBonuses([base]);
  const b5 = equipmentBonuses([refined]);

  assert.equal(b0.power, 55);
  assert.equal(b5.power, Math.floor(55 * REFINE.POWER_PCT[5] / 100));
  assert.equal(b0.atk, 5);
  assert.ok(Math.abs(b5.atk - 5 * REFINE.POWER_PCT[5] / 100) < 1e-9);

  const max = makeItem('wpn_fine_steel_sword', { refineLevel: REFINE.MAX_LEVEL });
  assert.equal(equipmentBonuses([max]).power, Math.floor(55 * 450 / 100));
});

test('淬炼：卓越词条不受淬炼增幅，同件同类型取最高值、跨件累加', () => {
  const one = makeItem('arm_cloth_robe', {
    refineLevel: 15,
    affixes: [{ key: 'critStrike', value: 10 }, { key: 'critStrike', value: 15 }],
  });
  const b1 = equipmentBonuses([one]);
  assert.ok(Math.abs(b1.critPct - 0.15) < 1e-9, '同件同类型应取最高值 15%');

  const two = makeItem('hlm_leather_cap', {
    refineLevel: 0,
    affixes: [{ key: 'critStrike', value: 12 }],
  });
  const b2 = equipmentBonuses([one, two]);
  assert.ok(Math.abs(b2.critPct - 0.27) < 1e-9, '跨件同类型应累加 15%+12%');
});

test('卓越词条：computeStats 消费攻防血、减伤、掉落等效果', () => {
  const item = makeItem('arm_cloth_robe', {
    affixes: [
      { key: 'defPct', value: 20 },
      { key: 'mdefPct', value: 20 },
      { key: 'hpPct', value: 10 },
      { key: 'goldBonus', value: 15 },
      { key: 'expBonus', value: 10 },
      { key: 'rebirthDmgReduce', value: 10 },
    ],
  });
  const baseState = {
    classId: 'sword',
    attrs: { str: 25, int: 8, agi: 10, vit: 18, spi: 12 },
    baseMaxHp: 360,
    baseMaxQi: 120,
    rebirth: 0,
    equipment: [item],
  };
  const s0 = computeStats(baseState);
  const s1 = computeStats({ ...baseState, rebirth: 1 });

  assert.equal(s0.def, 21); // 18 * 1.2
  assert.equal(s0.mdef, 21);
  assert.equal(s0.maxHp, 396); // 360 * 1.1
  assert.equal(s0.goldBonus, 0.15);
  assert.equal(s0.expBonus, 0.10);
  assert.equal(s0.dmgReduce, 0); // 未转生不生效
  assert.ok(Math.abs(s1.dmgReduce - 0.10) < 1e-9);
});

test('淬炼：PlayerState 重算战力提升且存档校验通过', () => {
  const item0 = makeItem('wpn_bronze_valor_sword', { id: 'it_refine_0', refineLevel: 0, equipped: false });
  const item15 = makeItem('wpn_bronze_valor_sword', { id: 'it_refine_15', refineLevel: 15, equipped: false });

  const p0 = new PlayerState({ data: createInitialState({ classId: 'sword' }) });
  p0.addItem(item0);
  assert.equal(p0.equip(item0.id).ok, true);

  const p15 = new PlayerState({ data: createInitialState({ classId: 'sword' }) });
  p15.addItem(item15);
  assert.equal(p15.equip(item15.id).ok, true);

  assert.ok(p15.data.power > p0.data.power, '高淬炼装备战力应更高');

  const save = p15.toSaveData();
  const result = validateSaveData(save);
  assert.equal(result.power, p15.data.power);
  assert.equal(result.data.equipment[0].refineLevel, 15);
});

test('卓越掉落：仅紫/橙按概率生成结构化词条，蓝/白不生成', () => {
  const purple = createItemOfQuality('purple', { rng: () => 0 });
  assert.equal(purple.grade, 'excellent');
  assert.equal(purple.baseId, 'wpn_steel_guard_greatsword');
  assert.ok(purple.affixes.some(a => typeof a === 'object' && a.key === 'critStrike'));
  assert.ok(purple.setId === 'steel_guard' && purple.setName === '精钢');

  const purpleNormal = createItemOfQuality('purple', { rng: () => 0.99 });
  assert.equal(purpleNormal.grade, 'normal');
  assert.ok(purpleNormal.affixes.every(a => typeof a === 'string'));

  const orange = createItemOfQuality('orange', { rng: () => 0 });
  assert.equal(orange.grade, 'excellent');
  assert.equal(orange.baseId, 'wpn_dragon_wrath_sword');
  assert.equal(orange.weaponType, 'sword');

  const blue = createItemOfQuality('blue', { rng: () => 0 });
  assert.equal(blue.grade, 'normal');
  assert.ok(blue.affixes.every(a => typeof a === 'string'));

  assert.deepEqual(rollExcellentAffixes('blue', () => 0), []);
});

test('套装：setEffects 按 setId 统计，兼容旧存档中文 setName，勇者青铜无 6 件档', () => {
  const bronze = ['wpn_bronze_valor_sword', 'arm_bronze_valor_armor', 'hlm_bronze_valor_helm', 'bts_bronze_valor_boots']
    .map(id => makeItem(id));
  const fx = setEffects(bronze);
  assert.deepEqual(fx.counts, { bronze_valor: 4 });
  assert.deepEqual(fx.active.map(a => a.required).sort(), [2, 4]);
  assert.ok(Math.abs(fx.effects.atkPct - 0.08) < 1e-9);
  assert.ok(Math.abs(fx.effects.defPct - 0.12) < 1e-9);

  // 旧存档：只有中文 setName、无 setId
  const legacy = bronze.map(e => ({ ...e, setId: undefined }));
  const legacyFx = setEffects(legacy);
  assert.deepEqual(legacyFx.counts, { bronze_valor: 4 });
  assert.deepEqual(legacyFx.active.map(a => a.required).sort(), [2, 4]);
});

test('saveService：校验 baseId/setId/weaponType/grade/结构化词条', () => {
  const state = createInitialState({ classId: 'sword' });
  const item = makeItem('wpn_dragon_wrath_sword', {
    id: 'it_validate',
    grade: 'excellent',
    refineLevel: 8,
    affixes: ['atk+40', 'crit+8', { key: 'critStrike', value: 12 }],
    equipped: true,
  });
  state.inventory = [item];
  state.equipment = [item];
  state.power = computePower(computeStats(state));
  const result = validateSaveData(state);
  assert.equal(result.data.equipment[0].baseId, 'wpn_dragon_wrath_sword');
  assert.equal(result.data.equipment[0].grade, 'excellent');

  const invalidCases = [
    { ...state, equipment: [{ ...item, baseId: 'wpn_not_exist' }], inventory: [{ ...item, baseId: 'wpn_not_exist' }] },
    { ...state, equipment: [{ ...item, grade: 'legendary' }], inventory: [{ ...item, grade: 'legendary' }] },
    { ...state, equipment: [{ ...item, weaponType: 'axe' }], inventory: [{ ...item, weaponType: 'axe' }] },
    { ...state, equipment: [{ ...item, affixes: [{ key: 'notAKey', value: 1 }] }], inventory: [{ ...item, affixes: [{ key: 'notAKey', value: 1 }] }] },
    { ...state, equipment: [{ ...item, setId: 'unknown_set' }], inventory: [{ ...item, setId: 'unknown_set' }] },
  ];
  invalidCases.forEach(save => {
    assert.throws(() => validateSaveData(save), err => err.code === 'ERR_SAVE_ITEM_INVALID');
  });
});
