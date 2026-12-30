import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG, CATALOG_REGIONS, TIER_NAMES, catalogChance, catalogItem, qualityRates, rollCatalogDrop,
} from '../../packages/shared/src/idleCatalog.js';
import { itemView } from '../../apps/server/src/game/idle.js';

const jobs = ['剑士', '魔法师', '弓箭手'];
const roster = jobs.map(job => ({ job }));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, actual + ' ≠ ' + expected);
const rolls = (...values) => () => values.shift() ?? 0;

test('15 区各 6 阶、每阶 13 件，固定编号、名称、主属性与装备结算一致', () => {
  assert.equal(CATALOG.length, 1170);
  assert.equal(new Set(CATALOG.map(i => i.name)).size, 1170);
  assert.equal(new Set(CATALOG.map(i => i.theme)).size, 90);
  assert.equal(new Set(CATALOG_REGIONS.map(r => r.name)).size, 15);
  assert.equal(new Set(CATALOG_REGIONS.map(r => r.set)).size, 15);
  assert.equal(new Set(TIER_NAMES).size, 6);
  const slots = ['武器', '铠甲', '翅膀', '头盔', '护手', '战靴', '戒指', '项链', '武器', '武器', '武器', '铠甲','裤子'];
  const weapons = { 0: '剑士', 10: '剑士', 9: '魔法师', 8: '弓箭手' };
  for (const [n, item] of CATALOG.entries()) {
    const level=n<1080?Math.floor(n/12):n-1080;
    const region = Math.floor(level / 6), tier = level % 6, icon = n<1080?n % 12:12;
    assert.equal(item.catalogId, n + 1);
    assert.equal(catalogItem(n + 1), item);
    assert.equal(item.region, region);
    assert.equal(item.icon, icon);
    assert.equal(item.tier, tier);
    assert.equal(item.level, region * 6 + tier + 1);
    assert.equal(item.set, CATALOG_REGIONS[region].set);
    assert.equal(item.slot, slots[icon]);
    assert.equal(item.job, weapons[icon] || '');
    assert.deepEqual(item.stages, [3 * region, 3 * region + 1, 3 * region + 2]);
    assert.ok(item.hue >= 0 && item.hue < 360);
    if (level>0) assert.ok(item.base > CATALOG[n - (icon===12?1:12)].base);
    const clean = itemView({ ...item, lv: 0, add: 0, gem: 0, bonus: { key: 'hp', value: 0 } });
    assert.equal(clean[item.stat], item.value);
    assert.equal(clean.power, item.base);
  }
  for (let r = 0; r < 15; r++) {
    assert.equal(new Set(CATALOG.filter(i => i.region === r).map(i => i.hue)).size, 6);
  }
  for (const invalid of [0, -1, 1171, 2.3, '1', undefined]) {
    assert.equal(catalogItem(invalid), undefined);
    assert.equal(catalogChance(invalid, 0, roster), 0);
  }
});

test('45 关普通与首领掉落全量枚举，1170 件均可获得，逐件概率与图鉴相符', () => {
  // 三职业齐全时，武器分六份、铠甲与腿甲分三份，六个等距分位可以无偏地覆盖所有造型。
  const seen = new Set();
  for (let map = 0; map < 45; map++) {
    for (const source of ['idle', 'boss']) {
      const histogram = new Map();
      for (let pos = 0; pos < 11; pos++) {
        const slot = pos < 8 ? pos : map % 3;
        for (let v = 0; v < 6; v++) {
          for (let t = 0; t < 100; t++) {
            const draws = [0.94, (pos + 0.5) / 11];
            if (slot < 2) draws.push((v + 0.5) / 6);
            draws.push((t + 0.5) / 100);
            const result = rollCatalogDrop(map, roster, source, rolls(...draws));
            const id = result.catalogId;
            histogram.set(id, (histogram.get(id) || 0) + 1);
            seen.add(id);
          }
        }
      }
      assert.equal(histogram.size, 78);
      let total = 0;
      const bySlot = {};
      for (const item of CATALOG) {
        const p = catalogChance(item.catalogId, map, roster, source);
        const count = histogram.get(item.catalogId) || 0;
        near(p, count / 6600);
        assert.equal(p > 0, item.region === Math.floor(map / 3));
        total += p;
        bySlot[item.slot] = (bySlot[item.slot] || 0) + p;
      }
      near(total, 1);
      const focus = ['武器', '铠甲', '翅膀'][map % 3];
      for (const [slot, p] of Object.entries(bySlot)) near(p, ((slot==='裤子'?'铠甲':slot) === focus ? 4 : 1) / 11 * (slot==='铠甲'?2/3:slot==='裤子'?1/3:1));
    }
  }
  assert.equal(seen.size, 1170);
});

test('保留职业权重 4:1，重复职业不加权，双剑平分剑士概率', () => {
  for (const list of [jobs.slice(0, 1), Array(4).fill('剑士'), jobs.slice(0, 2), jobs, ['弓箭手']]) {
    const heroes = list.map(job => ({ job }));
    const counts = new Map([[0, 0], [10, 0], [9, 0], [8, 0]]);
    for (let n = 0; n < 1800; n++) {
      const item = rollCatalogDrop(0, heroes, n % 2 ? 'boss' : 'idle', rolls(0.4, 0, (n + 0.5) / 1800));
      counts.set(item.icon, counts.get(item.icon) + 1);
    }
    const weights = jobs.map(job => list.includes(job) ? 4 : 1);
    const unit = 1800 / weights.reduce((a, b) => a + b);
    assert.equal(counts.get(0), counts.get(10));
    assert.deepEqual([counts.get(0) * 2, counts.get(9), counts.get(8)], weights.map(w => w * unit));
  }
  assert.equal(rollCatalogDrop(0, [roster[0]], 'boss', rolls(0, 0, 0.99)).icon, 8);
});

test('固定种子抽样验证早期与末关品质、独立编号概率和首领奖励优势', () => {
  let seed = 0x53aa7b2c;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let map = 0; map < 45; map++) {
    const { orange, blue, purple } = qualityRates(map);
    near(orange + blue + purple, 1);
    assert.ok(orange > 0 && orange <= 0.14 && blue > 0 && purple > 0);
    assert.deepEqual(qualityRates(map, 'boss'), { blue: 0, purple: 0.58, orange: 0.42 });
  }
  const samples = 100000;
  const checkFrequency = (n, p) => {
    const error = Math.abs(n - samples * p);
    assert.ok(error <= 6 * Math.sqrt(samples * p * (1 - p)), '抽样计数 ' + n + '，期望 ' + samples * p);
  };
  const heroes = [roster[1], roster[1]];
  for (const map of [0, 22, 44]) {
    let idleBase, idleTier;
    for (const source of ['idle', 'boss']) {
      const held = new Map();
      const qualities = { blue: 0, purple: 0, orange: 0 };
      let base = 0, tier = 0;
      for (let n = 0; n < samples; n++) {
        const item = rollCatalogDrop(map, heroes, source, random);
        qualities[item.quality]++;
        held.set(item.catalogId, (held.get(item.catalogId) || 0) + 1);
        tier += item.tier;
        base += item.base;
      }
      for (const [q, p] of Object.entries(qualityRates(map, source))) checkFrequency(qualities[q], p);
      for (const item of CATALOG) {
        checkFrequency(held.get(item.catalogId) || 0, catalogChance(item.catalogId, map, heroes, source));
      }
      if (source === 'idle') {
        idleBase = base;
        idleTier = tier;
      } else {
        assert.ok(base > idleBase && tier > idleTier);
      }
    }
  }
});

test('品质与基础浮动不产生额外图鉴编号，随机数能选中每区最高阶，非法关卡不掉落', () => {
  const blue = rollCatalogDrop(44, roster, 'idle', rolls(0.99, 0, 0.24, 0.99, 0));
  const orange = rollCatalogDrop(44, roster, 'boss', rolls(0, 0, 0.24, 0.99, 0.99));
  assert.equal(blue.catalogId, orange.catalogId);
  assert.equal(blue.level, 90);
  assert.equal(blue.tier, 5);
  assert.equal(blue.base, catalogItem(blue.catalogId).base);
  assert.equal(orange.base, blue.base + 1300 + 950 + 396);
  for (const map of [-1, 0.1, '1', 45, undefined]) {
    assert.throws(() => rollCatalogDrop(map, roster), /关卡/);
    assert.equal(catalogChance(1, map, roster), 0);
  }
});
