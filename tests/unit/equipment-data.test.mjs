import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  E_POOL, EQUIP_SETS, SET_ID_BY_NAME, EXCELLENT_AFFIX_POOL, AFFIX_META,
  EXCELLENT, QUALITY, SLOT_LABELS, EQUIP_SLOTS, formatAffix,
} from '@qiji/shared';

const PREFIX_BY_SLOT = {
  weapon: 'wpn_',
  armor: 'arm_',
  helmet: 'hlm_',
  gloves: 'glv_',
  boots: 'bts_',
  leggings: 'leg_',
  ring: 'rng_',
  necklace: 'nck_',
};
const SET_IDS = ['bronze_valor', 'steel_guard', 'dragon_wrath', 'immortal_sovereign'];

test('E_POOL：42 件原型，baseId 唯一且与槽位前缀一致', () => {
  assert.equal(E_POOL.length, 42);
  const ids = E_POOL.map(e => e.baseId);
  assert.equal(new Set(ids).size, ids.length, 'baseId 必须唯一');
  E_POOL.forEach(e => {
    assert.match(e.baseId, /^[a-z]+_[a-z0-9_]+$/, `${e.name} baseId 格式`);
    assert.ok(e.baseId.startsWith(PREFIX_BY_SLOT[e.slot]), `${e.name} 槽位前缀错误`);
    assert.ok(QUALITY[e.quality], `${e.name} 品质非法`);
    if (e.slot === 'weapon') {
      assert.ok(['sword', 'staff', 'bow'].includes(e.weaponType), `${e.name} 缺 weaponType`);
    }
  });
  assert.equal(E_POOL.filter(e => e.slot === 'weapon').length, 6);
});

test('套装：4 套 setId 映射，装备项同时带 setId 与中文 setName', () => {
  assert.deepEqual(Object.keys(EQUIP_SETS).sort(), [...SET_IDS].sort());
  SET_IDS.forEach(setId => {
    const set = EQUIP_SETS[setId];
    assert.equal(set.id, setId);
    assert.ok(set.name);
    assert.equal(SET_ID_BY_NAME[set.name], setId);
  });
  E_POOL.filter(e => e.setId).forEach(e => {
    assert.ok(EQUIP_SETS[e.setId], `${e.name} setId 非法`);
    assert.equal(e.setName, EQUIP_SETS[e.setId].name, `${e.name} setName 应与套装中文名一致`);
  });
  assert.equal(E_POOL.filter(e => e.setId === 'bronze_valor').length, 4);
  assert.equal(E_POOL.filter(e => e.setId === 'steel_guard').length, 6);
  assert.equal(E_POOL.filter(e => e.setId === 'dragon_wrath').length, 8);
  assert.equal(E_POOL.filter(e => e.setId === 'immortal_sovereign').length, 8);
});

test('套装档位：勇者青铜 4 件仅保留 2/4 档，其余套装档位可达', () => {
  assert.deepEqual(Object.keys(EQUIP_SETS.bronze_valor.bonus).map(Number).sort((a, b) => a - b), [2, 4]);
  SET_IDS.forEach(setId => {
    const pieceCount = E_POOL.filter(e => e.setId === setId).length;
    const maxTier = Math.max(...Object.keys(EQUIP_SETS[setId].bonus).map(Number));
    assert.ok(maxTier <= pieceCount, `${setId} 最高档 ${maxTier} 超过件数 ${pieceCount}`);
  });
});

test('卓越词条池：13 条灵韵词条，均带 AFFIX_META', () => {
  assert.equal(EXCELLENT_AFFIX_POOL.length, 13);
  const keys = new Set();
  EXCELLENT_AFFIX_POOL.forEach(a => {
    assert.ok(!keys.has(a.key), `卓越词条 key 重复：${a.key}`);
    keys.add(a.key);
    assert.ok(a.name);
    assert.ok(Number.isFinite(a.min) && Number.isFinite(a.max) && a.min > 0 && a.min <= a.max);
    const meta = AFFIX_META[a.key];
    assert.ok(meta, `缺 AFFIX_META：${a.key}`);
    assert.equal(meta.name, a.name);
    assert.ok(typeof meta.unit === 'string');
    assert.ok(typeof meta.format === 'string' && meta.format.includes('{value}'));
  });
  assert.ok(EXCELLENT.DROP_RATES.purple > 0);
  assert.ok(EXCELLENT.DROP_RATES.orange > 0);
  assert.equal(EXCELLENT.DROP_RATES.white, 0);
  assert.equal(EXCELLENT.DROP_RATES.green, 0);
  assert.equal(EXCELLENT.DROP_RATES.blue, 0);
});

test('formatAffix：兼容字符串与结构化词条', () => {
  assert.equal(formatAffix('atk+5'), '物攻 +5');
  assert.equal(formatAffix('crit+3'), '会心率 +3%');
  assert.equal(formatAffix({ key: 'critStrike', value: 10 }), '会心一击 +10%');
  assert.equal(formatAffix({ key: 'qiCostReduce', value: 20 }), '真气回环 -20%');
  assert.equal(formatAffix('unknown+1'), 'unknown+1');
});

test('manifest.ui.equipment：帧映射覆盖全部 baseId / 品质 / 槽位 / 套装', () => {
  const manifestPath = new URL('../../apps/client/src/assets/manifest.json', import.meta.url);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const equip = manifest.ui?.equipment;
  assert.ok(equip, '缺少 ui.equipment');

  assert.equal(Object.keys(equip.baseIdToFrame).length, E_POOL.length);
  E_POOL.forEach(e => {
    assert.equal(equip.baseIdToFrame[e.baseId], `equip/${e.baseId}`);
  });

  const qualities = Object.keys(QUALITY);
  assert.deepEqual(Object.keys(equip.qualityFrames).sort(), qualities.sort());
  qualities.forEach(q => assert.equal(equip.qualityFrames[q], `qframe/${q}`));

  assert.deepEqual(Object.keys(equip.slotEmptyFrames).sort(), [...EQUIP_SLOTS].sort());
  EQUIP_SLOTS.forEach(s => {
    assert.ok(SLOT_LABELS[s]);
    assert.equal(equip.slotEmptyFrames[s], `slot/${s}`);
  });

  SET_IDS.forEach(setId => {
    const meta = equip.setMeta?.[setId];
    assert.ok(meta, `setMeta 缺 ${setId}`);
    assert.equal(meta.frame, `set/${setId}`);
    assert.equal(meta.name, EQUIP_SETS[setId].name);
    assert.deepEqual(meta.tiers, Object.keys(EQUIP_SETS[setId].bonus).map(Number).sort((a, b) => a - b));
  });

  assert.equal(equip.excellentTheme?.badgeFrame, 'badge/excellent');
  assert.equal(typeof equip.cardFrame, 'string');
  assert.ok(equip.cardFrame.length > 0);
});
