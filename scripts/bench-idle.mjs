import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { account, drop, fresh, gainExp, simulate, view } from '../apps/server/src/game/idle.js';

// 保留改动前的逐段算法。两边共用同一装备和阵容计算、同一关卡参数。
// 只计 simulate 的同步执行耗时，造装备、抽奖、网络和 SQLite 均在测量之外。
const STAGES = view(fresh('剑士', 0)).stages;
const WORK_PER_KILL = 60_000 * 1000;
const nextExp = lv => 100 + (lv - 1) * 40;
function speed(stats, stage) {
  const effective = stats.power * 0.6 + stats.attack * 1.8;
  return Math.round(36000 * effective / (effective + stage.need));
}

export function baseline(s, ms, expPerKill) {
  const party = { ...s, heroes: s.heroes.map(h => ({ ...h })) };
  let work = s.work[s.map];
  let kills = 0;
  while (ms > 0) {
    const rate = speed(account(party), STAGES[s.map]);
    const untilLevel = Math.min(...party.heroes.map(h => Math.ceil((nextExp(h.lv) - h.exp) / expPerKill)));
    const step = Math.min(ms, Math.ceil((untilLevel * WORK_PER_KILL - work) / rate));
    work += step * rate;
    const n = Math.floor(work / WORK_PER_KILL);
    work %= WORK_PER_KILL;
    ms -= step;
    kills += n;
    if (ms > 0) gainExp(party, n * expPerKill);
  }
  return { kills, work };
}

export function fixture(count, map, full = true) {
  const s = fresh('剑士', 0);
  s.map = s.unlocked = map;
  s.work[map] = 23_456_789;
  if (!full) return s;
  s.heroes = ['剑士', '魔法师', '弓箭手', '剑士'].slice(0, count).map((job, i) =>
    ({ job, lv: 1 + 17 * i, exp: 119 * i }));
  let seed = 7851;
  const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  s.bag = [];
  for (const [owner, hero] of s.heroes.entries()) {
    const taken = new Set();
    while (taken.size < 8) {
      const item = drop(s, 'boss', rng);
      if (taken.has(item.slot) || (item.job && item.job !== hero.job)) continue;
      taken.add(item.slot);
      s.bag.push({ ...item, bound: true, owner });
    }
  }
  while (s.bag.length < 120) s.bag.push(drop(s, 'idle', rng));
  return s;
}

const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
function batch(fn, args, loops, expected) {
  const cpu = process.threadCpuUsage?.();
  const start = performance.now();
  let sum = 0;
  for (let n = 0; n < loops; n++) {
    const r = fn(...args);
    sum += r.kills + r.work;
  }
  const ms = performance.now() - start;
  const used = cpu && process.threadCpuUsage(cpu);
  assert.equal(sum, (expected.kills + expected.work) * loops);
  return { loops, ms, cpu: used ? (used.user + used.system) / 1000 : 0 };
}

function measure(args, functions) {
  const expected = baseline(...args);
  for (let i = 0; i < 12; i++) {
    for (const fn of functions) assert.deepEqual(fn(...args), expected);
  }
  // 自动校准批大小，避免单次调用短于计时精度。各轮交替先后，双方均预热并采样 11 次。
  const loops = functions.map(fn => {
    let n = 1;
    for (;;) {
      const { ms } = batch(fn, args, n, expected);
      if (ms >= 8) return Math.max(n, Math.ceil(30 * n / ms));
      n *= 2;
    }
  });
  const samples = functions.map(() => []);
  for (let r = 0; r < 11; r++) {
    for (let j = 0; j < functions.length; j++) {
      const i = (j + r) % functions.length;
      samples[i].push(batch(functions[i], args, loops[i], expected));
    }
  }
  return samples.map(group => ({
    median: median(group.map(x => 1000 * x.ms / x.loops)),
    cpu: 1000 * group.reduce((a, x) => a + x.cpu, 0) / group.reduce((a, x) => a + x.loops, 0),
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const onlyOriginal = process.argv.includes('--baseline');
  console.log(process.version, process.platform, '12 小时 · 预热 12 次，交替采样 11 轮中位数 (μs/次) · CPU 列为累计线程时间均值 (μs/次)');
  for (const [count, map, full] of [[1, 0, false], [1, 8, true], [4, 8, true], [4, 44, true]]) {
    const s = fixture(count, map, full);
    for (const factor of [1, 100]) {
      const args = [s, 43_200_000 * factor, 20 + map * 6];
      const [old, current] = measure(args, onlyOriginal ? [baseline] : [baseline, simulate]);
      const { kills, work } = baseline(...args);
      const label = count + ' 人/' + s.bag.length + ' 件/关卡下标 ' + map + '/' + factor + ' 倍';
      const stats = x => x.median.toFixed(2) + (x.cpu ? ' (CPU ' + x.cpu.toFixed(2) + ')' : '');
      console.log(label, { kills, work }, stats(old),
        current ? '→ ' + stats(current) + '  缩短 ' + (old.median - current.median).toFixed(2)
          + ' μs  ' + (old.median / current.median).toFixed(2) + '×' : '');
    }
  }
}
