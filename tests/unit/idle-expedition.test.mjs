import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG } from '../../packages/shared/src/idleCatalog.js';
import * as normal from '../../apps/server/src/game/idle.js';

const fresh=()=>{
  const s=normal.fresh('剑士',0);
  normal.act(s,{type:'equip',id:s.bag[0].id});
  return s;
};
const hour=3600000;
const rng=()=>.67;
const compare=state=>JSON.parse(JSON.stringify(state,(k,v)=>k==='id'?undefined:v));

test('9 关旧档补齐 45 关，已通关开放新章，未领取的物品、时长与装备不动',()=>{
  for(const cleared of [false,true]){
    const s=fresh();
    s.map=s.unlocked=8;
    normal.advance(s,hour,rng);
    const batch=structuredClone(s.pending),gear=structuredClone(s.bag);
    s.clears=s.clears.slice(0,9);
    s.work=s.work.slice(0,9);
    s.clears[8]=cleared?60:23;
    normal.advance(s,2*hour);
    assert.equal(s.unlocked,cleared?9:8);
    assert.equal(s.clears.length,45);
    assert.equal(s.work.length,45);
    assert.deepEqual(s.bag,gear);
    assert.deepEqual(s.pending,batch);
    normal.act(s,{type:'claim',id:batch.id},2*hour);
    assert.equal(s.unlocked,9);
    normal.act(s,{type:'map',map:9});
    assert.equal(normal.view(s).stage.name,'翡翠树庭');
  }
});

function buy(s, multiplier = 20) {
  const offer = normal.view(s).boostOffers.find(o => o.multiplier === multiplier);
  normal.act(s, { type: 'boost', ...offer }, s.last);
  return offer;
}

function seeded() {
  let seed = 491;
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2 ** 32;
}

test('四档钻石加速校验服务器报价、时长、余额与叠加，旧存档默认常速', () => {
  const s = fresh();
  delete s.boost;
  delete s.fastPick;
  assert.equal(normal.view(s).gameSpeed, 1);
  assert.equal(normal.view(s).boost, null);
  const offers = normal.view(s).boostOffers;
  assert.deepEqual(offers, [[2,20], [5,60], [10,120], [20,240]].map(([multiplier, cost]) =>
    ({ multiplier, cost, durationMs: hour })));
  const reject = (state, data, message) => {
    const before = structuredClone(state);
    assert.throws(() => normal.act(state, { type: 'boost', ...data }, state.last), message);
    assert.deepEqual(state, before);
  };
  for (const offer of offers) {
    const state = structuredClone(s);
    for (const patch of [{ cost: 0 }, { cost: undefined }, { multiplier: 100 },
      { multiplier: String(offer.multiplier) }, { durationMs: hour - 1 }, { durationMs: hour * 2 }]) {
      reject(state, { ...offer, ...patch }, /方案/);
    }
    state.dia = offer.cost - 1;
    state.boundDia = 10000;
    reject(state, offer, /流通钻石不足/);
    state.dia++;
    buy(state, offer.multiplier);
    assert.equal(state.dia, 0);
    assert.equal(state.boundDia, 10000);
    assert.equal(state.gold, s.gold);
    assert.deepEqual(state.boost, { multiplier: offer.multiplier, remainingMs: hour });
    assert.equal(normal.view(state).gameSpeed, offer.multiplier);
    state.dia = 10000;
    reject(state, offer, /叠加/);
  }
  normal.advance(s, hour, rng);
  reject(s, offers[0], /先领取/);
});

test('四档在线加速按真实时间扣减，首关、中段与末关的战斗进度等于对应的常速时长', () => {
  for (const map of [0, 8, 24, 44]) {
    for (const multiplier of [2, 5, 10, 20]) {
      const s = fresh();
      s.map = s.unlocked = map;
      s.work[map] = 59_999_999;
      const a = structuredClone(s);
      buy(a, multiplier);
      const duration = 35_678;
      normal.advance(a, duration, rng);
      normal.advance(s, duration * multiplier, rng);
      const expected = s.pending;
      assert.ok(expected.kills > 0);
      assert.equal(a.kills, expected.kills);
      assert.equal(a.work[map], expected.work);
      assert.equal(a.clears[map], expected.kills);
      normal.act(s, { type: 'claim', id: expected.id }, s.last);
      for (const key of ['stone', 'gem', 'food', 'heroes']) assert.deepEqual(a[key], s[key]);
      assert.equal(a.bag.length - 4, Math.floor(a.kills / 150));
      assert.equal(a.fastPick?.seen ?? 0, Math.floor(a.kills / 6) % 25);
      assert.equal(a.boost.remainingMs, hour - duration);
    }
  }
});

test('加速分段与整段结果一致，只筛选加速期间的新装备，回收收入逐笔相符', () => {
  const s = fresh(), end = 59_999;
  const price = buy(s).cost;
  const t = structuredClone(s);
  const old = structuredClone(s.bag);
  normal.advance(s, end, rng);
  for (let n = 0; n < end; n += 1729) normal.advance(t, Math.min(n + 1729, end), rng);
  assert.deepEqual(compare(s), compare(t));
  const drops = Math.floor(s.kills / 6);
  const recycled = drops - Math.ceil(drops / 25);
  const sell = normal.itemView(normal.drop(s, 'idle', rng)).sell;
  assert.equal(s.gold, 268000 + s.kills * 180 + recycled * sell.gold);
  assert.equal(s.dia, 360 - price + recycled * sell.dia);
  assert.deepEqual(s.bag.slice(0, 4), old);
  assert.equal(s.pending, null);
  assert.ok(s.fastPick.seen > 0 && s.fastPick.seen < 25);
  const id = s.fastPick.item.id;
  const keep = { type: 'keepPick', id };
  normal.act(s, keep);
  assert.equal(s.bag.at(-1).id, id);
  assert.throws(() => normal.act(s, keep), /候选/);
});

test('第25件到账时只保留本组最高战力的装备，其余24件按系统单价入账', () => {
  const s = fresh();
  buy(s);
  const draw = seeded();
  const group = Array.from({ length: 25 }, () => normal.drop(s, 'idle', draw));
  group.sort((a,b) => normal.itemView(b).power - normal.itemView(a).power);
  const [best, ...others] = group;
  const { dia, gold } = s;
  const stream = seeded();
  normal.advance(s, 23_000, stream);
  assert.equal(s.fastPick.seen, 24);
  normal.advance(s, 24_000, stream);
  assert.equal(s.fastPick, null);
  assert.equal(s.bag.length, 5);
  assert.deepEqual(compare(s.bag.at(-1)), compare(best));
  const sum = key => others.reduce((total, i) => total + normal.itemView(i).sell[key], 0);
  assert.equal(s.dia, dia + sum('dia'));
  assert.equal(s.gold, gold + s.kills * 180 + sum('gold'));
});

test('在线跨过期时刻，只将前缀实际完成的掉落计入候选，常速后缀直接进包', () => {
  const s = fresh();
  buy(s);
  const left = 13_457;
  normal.advance(s, hour - left, rng);
  normal.act(s, { type: 'claim', id: s.pending.id }, s.last);
  assert.equal(s.boost.remainingMs, left);
  const split = structuredClone(s);
  const end = hour + 43_210;
  const startKills = s.kills;
  const before = s.bag.length;
  const accelerated = normal.simulate(s, left * 20, 20).kills;
  const filtered = Math.floor((startKills + accelerated) / 6) - Math.floor(startKills / 6);
  normal.advance(s, end, seeded());
  const stream = seeded();
  for (const now of [hour - 1, hour, hour + 1, end]) {
    normal.advance(split, now, stream);
    if (now === hour - 1) assert.equal(split.boost.remainingMs, 1);
    else assert.equal(normal.view(split).gameSpeed, 1);
  }
  assert.deepEqual(compare(s), compare(split));
  assert.equal(s.boost, null);
  const ordinary = Math.floor(s.kills / 6) - Math.floor((startKills + accelerated) / 6);
  assert.ok(ordinary > 0 && filtered > 0);
  assert.equal(s.bag.length, before + Math.floor(filtered / 25) + ordinary);
  assert.equal(s.fastPick.seen, filtered % 25);
  const pick = s.fastPick.item.id;
  normal.advance(s, end + 32000, rng);
  assert.equal(s.fastPick.item.id, pick);
  normal.act(s, { type: 'keepPick', id: pick });
  assert.equal(s.bag.at(-1).id, pick);
  buy(s, 2);
  assert.equal(s.boost.remainingMs, hour);
});

test('加速时满包冻结计时，腾空后可收候选，领取不会复制造成重复入账', () => {
  const s = fresh();
  buy(s);
  normal.advance(s, 3_000, rng);
  while (s.bag.length <= normal.BAG_MAX) s.bag.push(normal.drop(s,'idle',()=>0));
  const start = structuredClone(s);
  normal.advance(s, 62_999, () => .02);
  const reward = structuredClone(s.pending);
  assert.equal(reward.reason, 'full');
  assert.ok(reward.items.length > 0 && reward.items.length < normal.BAG_MAX - 4);
  assert.equal(s.gold, start.gold);
  assert.equal(s.dia, start.dia);
  assert.ok(reward.dia > 0);
  assert.equal(s.boost.remainingMs, hour - 62_999);
  const keep = { type: 'keepPick', id: s.fastPick.item.id };
  assert.throws(() => normal.act(s, keep), /背包/);
  normal.advance(s, hour);
  assert.deepEqual(s.pending, reward);
  assert.equal(s.boost.remainingMs, hour - 62_999);
  for (const i of reward.items) assert.ok(i.catalogId > 0);
  s.bag.splice(4, reward.items.length + 1);
  normal.act(s, keep);
  const take = { type: 'claim', id: reward.id };
  normal.act(s, take, hour);
  assert.equal(s.fastPick, null);
  assert.equal(s.bag.filter(i => i.id === keep.id).length, 1);
  assert.equal(s.dia, start.dia + reward.dia);
  assert.equal(s.gold, start.gold + reward.gold);
  assert.throws(() => normal.act(s, take, hour), /领取/);
  assert.equal(normal.used(s), normal.BAG_MAX);
});

test('离线仅加速剩余时长，保留真实12小时和24件上限，同一批冻结，领取后恢复常速', () => {
  const s = fresh();
  buy(s);
  normal.advance(s, 16 * hour, rng);
  const old = structuredClone(s.pending);
  assert.equal(old.elapsed, 16 * hour);
  assert.equal(old.ms, 12 * hour);
  assert.equal(old.boostMs, hour);
  assert.equal(old.multiplier, 20);
  assert.equal(s.boost, null);
  assert.equal(old.items.length, 24);
  const expected = normal.simulate(s, (20 + 11) * hour, 20);
  assert.equal(old.kills, expected.kills);
  assert.equal(old.work, expected.work);
  normal.advance(s, 36 * hour, rng);
  assert.deepEqual(s.pending, old);
  normal.act(s, { type: 'claim', id: old.id }, 36 * hour);
  assert.equal(s.last, 36 * hour);
  normal.advance(s, 37 * hour, rng);
  assert.equal(s.pending.ms, hour);
  assert.equal(s.pending.boostMs, 0);
  assert.notEqual(s.pending.id, old.id);
});

test('部分离线加速跨重登保留剩余时间和候选，待领期间不再扣时', () => {
  let s = fresh();
  buy(s, 10);
  normal.advance(s, 10_000, rng);
  const pick = structuredClone(s.fastPick);
  normal.advance(s, 10_000 + hour / 3, rng);
  const frozen = structuredClone(s.pending);
  assert.equal(frozen.boostMs, hour / 3);
  assert.deepEqual(s.fastPick, pick);
  const rest = hour - 10_000 - hour / 3;
  assert.equal(s.boost.remainingMs, rest);
  s = JSON.parse(JSON.stringify(s));
  normal.advance(s, 20 * hour, rng);
  normal.act(s, { type: 'keepPick', id: pick.item.id });
  assert.equal(s.boost.remainingMs, rest);
  assert.deepEqual(s.pending, frozen);
  normal.act(s, { type: 'claim', id: frozen.id }, 20 * hour);
  assert.equal(s.fastPick, null);
  normal.advance(s, 20 * hour + 1234, rng);
  assert.equal(s.boost.remainingMs, rest - 1234);
});

test('旧候选没有倍率时可以收下，旧待领批次已经结算的候选不可重复领取', () => {
  const s = fresh();
  delete s.boost;
  const first = normal.drop(s, 'idle', rng);
  s.fastPick = { item: first, seen: 7 };
  normal.act(s, { type: 'keepPick', id: first.id });
  assert.equal(s.bag.at(-1).id, first.id);
  const old = normal.drop(s, 'idle', rng);
  s.fastPick = { item: old, seen: 24 };
  normal.advance(s, hour, rng);
  const item = normal.drop(s, 'idle', rng);
  s.pending.nextPick = { item, seen: 1 };
  s.pending.dia = 27;
  const before = s.dia;
  assert.throws(() => normal.act(s, { type: 'keepPick', id: old.id }), /候选/);
  normal.act(s, { type: 'claim', id: s.pending.id }, hour);
  normal.act(s, { type: 'keepPick', id: item.id });
  assert.equal(s.dia, before + 27);
  assert.equal(s.bag.at(-1).id, item.id);
  assert.equal(s.fastPick, null);
});

test('图鉴资产逐条检查 SVG 编号、图集行列、轮廓和图案，排除空图与重复图标',()=>{
  const slots=new Set(),shapes=new Set();
  for(let k=1;k<=15;k++){
    const svg=readFileSync(new URL('../../apps/client/public/assets/gear/set-'+k+'.svg',import.meta.url),'utf8');
    assert.ok(svg.includes('viewBox="0 0 1664 768"'));
    for(const entry of svg.split('\n').filter(s=>s.includes('id="gear-'))){
      const id=Number(entry.match(/id="gear-(\d+)"/)[1]), item=CATALOG[id-1];
      assert.equal(item.region,k-1);
      assert.ok(entry.includes('translate('+item.icon*128+' '+item.tier*128+')'));
      assert.ok(entry.includes('<path') && entry.includes('url(#h'+item.tier+')'));
      assert.ok(!entry.includes('NaN'));
      slots.add(id);
      shapes.add(entry.slice(entry.indexOf('stroke-linejoin=')));
    }
  }
  assert.equal(slots.size,1170);
  assert.equal(shapes.size,1170);
});

test('20 倍与 10 倍按 30、10、常速三段结算，离线领取及旧单档存档保持一致',()=>{
  const s=fresh();
  s.boost={multiplier:20,remainingMs:hour/2};
  buy(s,10);
  assert.equal(s.boost.multiplier,30);
  assert.equal(s.boost.remainingMs,hour/2);
  assert.equal(s.boost.layers.length,2);
  const expected=normal.simulate(s,hour*21,20);
  normal.advance(s,2*hour,rng);
  assert.deepEqual(s.pending.segments,[{multiplier:30,ms:hour/2},{multiplier:10,ms:hour/2}]);
  assert.equal(s.pending.kills,expected.kills);
  assert.equal(s.pending.work,expected.work);
  assert.equal(s.pending.boostMs,hour);
  assert.equal(s.boost,null);
  const id=s.pending.id;
  normal.act(s,{type:'claim',id},2*hour);
  assert.equal(s.kills,expected.kills);
  assert.throws(()=>normal.act(s,{type:'claim',id}));
});

test('四档合计37倍，在线跨过多个到期点与切片一致，离线待领冻结各档时间',()=>{
  const s=fresh();
  s.dia=1000;
  for(const k of [2,5,10,20])buy(s,k);
  assert.equal(normal.view(s).gameSpeed,37);
  assert.equal(s.dia,560);
  const paused=structuredClone(s);
  normal.advance(paused,60000,rng);
  assert.ok(paused.boost.layers.every(x=>x.remainingMs===hour-60000));
  const frozen=structuredClone(paused.boost);
  normal.advance(paused,hour,rng);
  assert.deepEqual(paused.boost,frozen);
  normal.act(paused,{type:'claim',id:paused.pending.id},hour);
  normal.advance(paused,hour+2000,rng);
  assert.equal(paused.boost.remainingMs,hour-62000);
  for(let i=0;i<4;i++)s.boost.layers[i].remainingMs=10000*(i+1);
  s.boost.remainingMs=10000;
  const t=structuredClone(s);
  normal.advance(s,59999,seeded());
  const random=seeded();
  for(const end of [10000,20000,30000,40000,59999])normal.advance(t,end,random);
  for(const k of ['kills','gold','dia','boost','work','stone','gem','food'])assert.deepEqual(s[k],t[k],k);
  assert.deepEqual(s.bag.map(compare),t.bag.map(compare));
});
