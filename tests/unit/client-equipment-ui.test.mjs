import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  displayItemName, itemNameColor, equipFrameOf, qualityFrameOf, slotEmptyFrameOf,
  setCrestFrameOf, refineTier, splitAffixes, setProgress, setProgressList,
  diffActiveSets, lootRevealKind, isExcellentItem,
} from '../../apps/client/src/ui/equipmentUi.js';
import { makeDebugItem, buildDebugTestEquipment } from '../../apps/client/src/ui/equipmentDebug.js';

const manifestPath = new URL('../../apps/client/src/assets/manifest.json', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const item = (overrides = {}) => ({
  id: 'it_1',
  baseId: 'wpn_steel_guard_greatsword',
  name: '精钢巨剑',
  slot: 'weapon',
  quality: 'purple',
  basePower: 190,
  power: 190,
  affixes: ['atk+20', 'crit+5', { key: 'critStrike', value: 12 }],
  tier: 4,
  setId: 'steel_guard',
  setName: '精钢',
  grade: 'normal',
  refineLevel: 0,
  equipped: true,
  ...overrides,
});

test('装备 UI：图标/品质框/空槽/纹章帧全部读 manifest', () => {
  const it = item();
  assert.equal(equipFrameOf(it, manifest), 'equip/wpn_steel_guard_greatsword');
  assert.equal(qualityFrameOf(it, manifest), 'qframe/purple');
  assert.equal(slotEmptyFrameOf('weapon', manifest), 'slot/weapon');
  assert.equal(setCrestFrameOf(it, manifest), 'set/steel_guard');
  assert.equal(equipFrameOf({ baseId: null, slot: 'ring' }, manifest), 'ring');
});

test('装备 UI：名称按卓越/品质着色，+N 与强化分档', () => {
  const normal = item();
  assert.equal(displayItemName(normal, manifest), '精钢巨剑');
  assert.equal(itemNameColor(normal, manifest), '#aa44ff');
  const excellent = item({ grade: 'excellent' });
  assert.equal(isExcellentItem(excellent, manifest), true);
  assert.equal(displayItemName(excellent, manifest), '卓越·精钢巨剑');
  assert.equal(itemNameColor(excellent, manifest), manifest.ui.equipment.excellentTheme.accentColor);

  assert.equal(refineTier(6).tier, 'none');
  assert.equal(refineTier(7).tier, 'blue');
  assert.equal(refineTier(8).tier, 'blue');
  assert.equal(refineTier(9).tier, 'blue');
  assert.equal(refineTier(10).tier, 'gold');
  assert.equal(refineTier(12).tier, 'gold');
  assert.equal(refineTier(13).tier, 'prism');
  assert.equal(refineTier(15).step, 3);
});

test('装备 UI：词条按普通/卓越分区并用 AFFIX_META 格式化', () => {
  const { normal, excellent } = splitAffixes(item());
  assert.deepEqual(normal.map(a => a.text), ['物攻 +20', '会心率 +5%']);
  assert.equal(excellent.length, 1);
  assert.equal(excellent[0].text, '会心一击 +12%');
  assert.equal(excellent[0].key, 'critStrike');
});

test('装备 UI：套装件数与 2/4/6 档进度（只统计已穿戴）', () => {
  const equip = [
    item({ id: 'a', equipped: true }),
    item({ id: 'b', slot: 'armor', baseId: 'arm_steel_guard_armor', equipped: true }),
    item({ id: 'c', slot: 'helmet', baseId: 'hlm_steel_guard_helm', equipped: false }),
  ];
  const progress = setProgress(equip, 'steel_guard', manifest);
  assert.equal(progress.count, 2);
  assert.equal(progress.total, 6);
  assert.deepEqual(progress.tiers.map(t => [t.tier, t.reached]), [[2, true], [4, false], [6, false]]);
  assert.ok(progress.tiers[0].desc.includes('防御'));

  const bronze = setProgress(equip, 'bronze_valor', manifest);
  assert.deepEqual(bronze.tiers.map(t => t.tier), [2, 4]);

  const list = setProgressList(equip, manifest);
  assert.deepEqual(list.map(s => s.setId), ['steel_guard']);
});

test('装备 UI：activeSets 新旧对比只返回新激活档位；掉落揭示分档', () => {
  const prev = [{ setId: 'steel_guard', required: 2, desc: '防御力+20%' }];
  const next = [
    { setId: 'steel_guard', required: 2, desc: '防御力+20%' },
    { setId: 'steel_guard', required: 4, desc: '减伤+10%' },
  ];
  assert.deepEqual(diffActiveSets(prev, next).map(a => a.required), [4]);
  assert.deepEqual(diffActiveSets(null, next), []);

  assert.equal(lootRevealKind({ quality: 'blue' }), 'banner');
  assert.equal(lootRevealKind({ quality: 'purple' }), 'banner');
  assert.equal(lootRevealKind({ quality: 'orange' }), 'card');
  assert.equal(lootRevealKind({ quality: 'purple', grade: 'excellent' }), 'card');
  assert.equal(lootRevealKind({ quality: 'green' }), 'none');
});

test('调试装备入口：造出 +9 卓越与套装件用于验收', () => {
  const items = buildDebugTestEquipment({ refineLevel: 9 });
  const weapon = items.find(it => it.id === 'dbg_test_weapon');
  assert.equal(weapon.refineLevel, 9);
  assert.equal(weapon.grade, 'excellent');
  assert.ok(weapon.affixes.some(a => typeof a === 'object' && a.key === 'critStrike'));
  assert.equal(items.filter(it => it.equipped && it.setId === 'steel_guard').length, 2);
  const single = makeDebugItem('wpn_dragon_wrath_sword', { refineLevel: 13, excellent: true });
  assert.equal(single.quality, 'orange');
  assert.equal(single.weaponType, 'sword');
});
