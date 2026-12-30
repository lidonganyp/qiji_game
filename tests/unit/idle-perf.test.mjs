import test from 'node:test';
import assert from 'node:assert/strict';
import { baseline, fixture } from '../../scripts/bench-idle.mjs';
import { account, gainExp, simulate } from '../../apps/server/src/game/idle.js';

const hour = 3_600_000;
const kill = 60_000_000;

function compare(s, ms, intervals) {
  const exp = 20 + s.map * 6;
  const label = '关卡下标 ' + s.map + '，时长 ' + ms + ' ms';
  const copy = structuredClone(s);
  const old = baseline(s, ms, exp);
  assert.deepEqual(simulate(s, ms, exp), old, label);
  assert.deepEqual(s, copy, '离线预演不得直接改变角色或背包');
  const parts = structuredClone(s);
  let elapsed = 0, kills = 0, index = 0;
  while (elapsed < ms) {
    const time = Math.min(ms - elapsed, intervals[index++ % intervals.length]);
    const batch = simulate(parts, time, exp);
    assert.ok(Number.isSafeInteger(batch.work) && batch.work >= 0 && batch.work < kill);
    parts.work[s.map] = batch.work;
    kills += batch.kills;
    elapsed += time;
    gainExp(parts, exp * batch.kills);
  }
  assert.deepEqual({ kills, work: parts.work[s.map] }, old, label);
  gainExp(copy, old.kills * exp);
  copy.work[s.map] = old.work;
  assert.deepEqual(parts, copy, '拆分结算后等级、经验和关卡余量逐项一致');
  assert.deepEqual(account(parts), account(copy));
}

test('45 关离线 12 小时逐关对比原始算法，含满包、不同阵容和临界经验', () => {
  for (let map = 0; map < 45; map++) {
    const s = fixture(1 + map % 4, map);
    s.pet = map % s.pets.length;
    s.pets[s.pet].lv = 1 + map % 30;
    s.work[map] = [0, 1, kill - 1, 32560441][map % 4];
    for (const [i, hero] of s.heroes.entries()) {
      if ((i + map) % 3 === 0) hero.exp = 99 + (hero.lv - 1) * 40;
    }
    compare(s, 12 * hour, [1, 5000, 59_999, 2 * hour - 1, 37849, 10_000_003]);
  }
});

test('百倍时长超过 32 位，单人和四人仍精确保留每次升级后的剩余进度', () => {
  for (const count of [1, 4]) {
    for (const map of [0, 8, 44]) {
      compare(fixture(count, map), 100 * 12 * hour, [393, 172_800_123, 11 * hour + 27, 260_000_000]);
    }
  }
});

test('单次击杀多人同时连升多级，整毫秒恰好升级或只差一毫秒均与原始算法一致', () => {
  const s = fixture(4, 44);
  for (const h of s.heroes) Object.assign(h, { lv: 1, exp: 99 });
  s.work[s.map] = kill - 1;
  for (const ms of [0, 1, 2, 5001, 59_999, 60_000]) compare(s, ms, [1, 997, 5000]);
  const lone = fixture(1, 0, false);
  lone.work[0] = 0;
  const rate = simulate(lone, 1, 20).work;
  const firstLevel = Math.ceil(5 * kill / rate);
  for (const ms of [firstLevel - 1, firstLevel, firstLevel + 1]) compare(lone, ms, [3, 37, 129, 500]);
  compare(lone, 12 * hour, [5000]);
});

test('单人预演对齐原面板战力，覆盖三职业、全部宠物等级、混合套装和奇数生命词条', () => {
  for (let pet = 0; pet < 3; pet++) {
    for (let lv = 1; lv <= 30; lv++) {
      const s = fixture(1, (pet * 30 + lv) % 45);
      s.pet = pet;
      s.pets[pet].lv = lv;
      const hero = s.heroes[0];
      hero.job = ['剑士', '魔法师', '弓箭手'][lv % 3];
      hero.lv = 10 * lv;
      const worn = s.bag.filter(i => i.owner === 0);
      for (const [i, item] of worn.entries()) {
        if (i >= lv % 9 || (item.job && item.job !== hero.job)) item.owner = -1;
        item.set = i % 3 ? '森语' : '霜星';
        item.add = lv % 11;
        item.gem = lv % 6;
        if (i % 2) item.bonus = { key: 'hp', value: 117 };
      }
      compare(s, 3 * hour, [23, 8_123_456, 2_000_007]);
    }
  }
});
