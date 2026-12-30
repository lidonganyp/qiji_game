import { randomUUID } from 'node:crypto';
import { CATALOG_REGIONS, rollCatalogDrop } from '../../../../packages/shared/src/idleCatalog.js';

// 横屏挂机版。存档只记原始状态，面板、穿戴预览和战斗都使用同一套属性计算。
export const BAG_MAX = 120;
const CAP_LIMIT = 500;
export const used = s => s.bag.reduce((sum, i) => sum + (i.owner === -1), 0);
export const space = s => (s.capacity ?? BAG_MAX) - used(s);
function expansion(s) {
  const size = s.capacity ?? BAG_MAX;
  return size >= CAP_LIMIT ? null : { size, next: Math.min(size + 20, CAP_LIMIT), gold: 100000, dia: 50 };
}
export const BOOST_OFFERS = Object.freeze([[2, 20], [5, 60], [10, 120], [20, 240]].map(([multiplier, cost]) =>
  Object.freeze({ multiplier, cost, durationMs: 60 * 60_000 })));
const OFFLINE_MS = 60_000;
const MAX_OFFLINE_MS = 12 * 60 * 60_000;
const UNLOCK_AT = [0, 12, 50];

// 单档沿用原存档。多档只保留各自剩余时长，汇总时间表示下一次倍率变化。
const layers = boost => boost?.layers ?? (boost ? [boost] : []);
function combine(active) {
  if (active.length < 2) return active[0] ?? null;
  return { multiplier: active.reduce((n,b)=>n+b.multiplier,0),
    remainingMs: Math.min(...active.map(b=>b.remainingMs)), layers: active };
}
function consumeBoost(s, ms) {
  let boostMs=0, boostedWork=0;
  const segments=[];
  while(s.boost && boostMs<ms) {
    const duration=Math.min(ms-boostMs,s.boost.remainingMs);
    segments.push({ms:duration,multiplier:s.boost.multiplier});
    boostedWork+=duration*s.boost.multiplier;
    boostMs+=duration;
    const remaining=layers(s.boost).map(b=>({...b,remainingMs:b.remainingMs-duration}));
    s.boost=combine(remaining.filter(b=>b.remainingMs>0));
  }
  return {boostMs,boostedWork,segments};
}

// 原第四位完整归档。原主角在第四位时先调到第三位，连同装备和未结算助战快照一起调整。
export function migrateRoster(s) {
  if (s.heroes.length<=UNLOCK_AT.length) return false;
  const archive=s.main===3?2:3;
  const [hero]=s.heroes.splice(archive,1);
  s.beforeAssist?.heroes.splice(archive,1);
  s.reserve={hero,gear:s.bag.filter(i=>i.owner===archive)};
  s.bag=s.bag.filter(i=>i.owner!==archive);
  for(const i of s.bag)if(i.owner>archive)i.owner--;
  if(s.main>archive)s.main--;
  if(s.pending)s.pending.roster=Math.min(s.pending.roster??3,3);
  s.bagRevision=randomUUID();
  return true;
}

export const SHOP = [
  ['food','宠粮',100,20000,10,5], ['stone','强化石',50,25000,12,3],
  ['gem','宝石',10,30000,15,4], ['luck','幸运宝石',5,50000,25,0],
  ['ward','强化保护符',2,80000,40,1], ['spirit','升品石',1,100000,50,2],
].map(([key,name,count,gold,dia,icon])=>({key,name,count,gold,dia,icon}));
const JOBS = ['剑士', '魔法师', '弓箭手'];
const JOB_STATS = {
  剑士: { attack: 760, defense: 440, hp: 1680, icon: 10 },
  魔法师: { attack: 890, defense: 250, hp: 1400, icon: 9 },
  弓箭手: { attack: 840, defense: 320, hp: 1520, icon: 8 },
};
const PETS = [
  { name: '星霜幼龙', attack: 140, defense: 60, hp: 360 },
  { name: '赤焰灵狐', attack: 210, defense: 20, hp: 160 },
  { name: '翡翠狮鹫', attack: 90, defense: 150, hp: 640 },
];
const MONSTERS = [
  ['赤晶银狼', '古树守卫', '翠晶魔蛛'],
  ['冰原白熊', '冰晶傀儡', '寒冰幼龙'],
  ['熔金元素', '烈焰猎犬', '熔岩魔将'],
  ['荆冠花妖', '玉角巨鹿', '月羽枭兽'],
  ['腐骨卫兵', '幽灯鬼面', '蝠翼狱卒'],
  ['赤礁巨蟹', '潮汐海妖', '蓝鳞鲨卫'],
  ['琥珀毒蝎', '砂岩魔像', '金面胡狼'],
  ['云翎狮鹫', '天门重卫', '风暴翼蛇'],
  ['血棘魔犬', '赤翼血妖', '断枪骑士'],
  ['锯齿机蛛', '铜壳重炮', '铁钩船长'],
  ['紫晶蝠', '棱镜巨蜥', '矿脉巨灵'],
  ['灯笼鬼', '墨甲傀儡', '灼尾妖狐'],
  ['毒沼蟾', '泥岩潜兽', '青鳍蛟龙'],
  ['银面影侍', '咒刃女爵', '夜鸦主教'],
  ['星尘魔眼', '虚空巨镰', '灭界天使'],
];
const STAGES = CATALOG_REGIONS.flatMap(({ name, set }, region) =>
  MONSTERS[region].map((monster, i) => {
    const index = region * 3 + i;
    return {
      name, no: i + 1, monster, set,
      need: [9000, 15500, 24000, 32000, 47000, 64000, 85000, 115000, 150000][index]
        ?? 150000 + (index - 8) * 17000,
      goal: [8, 12, 15, 18, 23, 30, 38, 48, 60][index] ?? 60 + (index - 8) * 6,
      loot: ['武器', '铠甲', '翅膀'][i],
    };
  })
);
// 保留旧存档的进度、物品、未领取批次。只补齐后续区域。
function extendStages(s) {
  for (const key of ['clears','work']) {
    while (s[key].length < STAGES.length) s[key].push(0);
  }
  if (s.unlocked < STAGES.length - 1 && s.clears[s.unlocked] >= STAGES[s.unlocked].goal) {
    s.unlocked++;
  }
}
const SLOT = ['武器', '铠甲', '翅膀', '头盔', '护手', '战靴', '戒指', '项链', '武器', '武器', '武器', '铠甲', '裤子'];
const SUFFIX = ['圣剑', '圣铠', '之翼', '战盔', '护手', '战靴', '指环', '吊坠', '长弓', '法杖', '巨剑', '战铠', '腿甲'];
const UPGRADE_RATE = [100, 100, 100, 100, 98, 95, 92, 90, 86, 85, 80, 65, 50, 40, 30];
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function createHero(job) {
  if (!JOBS.includes(job)) throw new Error('请选择剑士、魔法师或弓箭手');
  return { job, lv: 1, exp: 0 };
}

function gear({ icon, set, quality, base, lv, bonus, owner = -1 }) {
  const job = icon === 0 ? '剑士' : JOBS.find(j => JOB_STATS[j].icon === icon) || '';
  const label = { attack: '攻击', defense: '防御', hp: '生命' }[bonus.key];
  return {
    id: randomUUID(), name: set + SUFFIX[icon], icon, slot: SLOT[icon], job, set, quality,
    lv, add: 0, gem: 0, base, bonus,
    affix: (quality === 'orange' ? '卓越 · ' : '') + label + ' +' + bonus.value,
    bound: owner >= 0, owner,
  };
}

export function fresh(job, now = Date.now()) {
  const hero = createHero(job);
  const icon = JOB_STATS[job].icon;
  return {
    last: now, map: 0, unlocked: 0, kills: 0, boost: null, fastPick: null,
    clears: STAGES.map(() => 0), work: STAGES.map(() => 0), pending: null,
    heroes: [hero], main: 0,
    gold: 268000, dia: 360, boundDia: 160, stone: 90, gem: 12, food: 18, luck: 5, ward: 2, spirit: 1,
    pets: PETS.map(p => ({ name: p.name, lv: 1 })), pet: 0,
    bag: [
      gear({ icon: job === '剑士' ? 0 : icon, set: '星辉', quality: 'orange', lv: 9, base: 2100,
        bonus: { key: 'attack', value: 90 } }),
      gear({ icon: 2, set: '星辉', quality: 'purple', lv: 5, base: 1460, bonus: { key: 'hp', value: 320 } }),
      gear({ icon: 1, set: '星辉', quality: 'purple', lv: 6, base: 1520, bonus: { key: 'defense', value: 90 } }),
      gear({ icon, set: '森语', quality: 'purple', lv: 6, base: 1840, bonus: { key: 'attack', value: 60 } }),
    ],
  };
}

/** 每种已拥有职业权重 4，未拥有的权重 1。重复职业和切换展示位均不改权重。 */
export function drop(s, source = 'idle', rng = Math.random) {
  const boss = source === 'boss';
  const entry = rollCatalogDrop(s.map, s.heroes, source, rng);
  const { base } = entry;
  const key = pick(['attack', 'defense', 'hp'], rng);
  const affixPower = Math.ceil(base * (0.05 + rng() * 0.12));
  const value = Math.ceil(affixPower / STAT_WEIGHT[key]);
  const lv = (boss ? 5 : 0) + Math.floor(rng() * 5);
  return { ...gear({ ...entry, lv, bonus: { key, value } }), ...entry };
}

const STAT_WEIGHT = { attack: 4, defense: 2, hp: 0.5 };
const score = ({ attack, defense, hp }) =>
  Math.round(attack * STAT_WEIGHT.attack + defense * STAT_WEIGHT.defense + hp * STAT_WEIGHT.hp);

function itemStats(i, lv = i.lv) {
  const points = Math.round(i.base * (1 + lv * 0.1 + i.add * 0.05 + i.gem * 0.1));
  const stats = { attack: 0, defense: 0, hp: 0 };
  if (['武器', '护手', '戒指'].includes(i.slot)) stats.attack = Math.round(points / 4);
  else if (['铠甲', '头盔', '战靴', '裤子'].includes(i.slot)) stats.defense = Math.round(points / 2);
  else stats.hp = points * 2;
  stats[i.bonus.key] += i.bonus.value;
  return { ...stats, power: score(stats) };
}

function upgradeCost(i) {
  if (i.lv >= UPGRADE_RATE.length) return { gold: 0, stone: 0, rate: 0 };
  return { gold: 1200 * (i.lv + 1), stone: 1 + Math.floor(i.lv / 3), rate: UPGRADE_RATE[i.lv] };
}

export function itemView(i) {
  const stats = itemStats(i);
  return {
    ...i, ...stats, cost: upgradeCost(i),
    preview: itemStats(i, Math.min(i.lv + 1, UPGRADE_RATE.length)).power,
    addRate: i.add < 10 ? Math.min(100, 130 - 10 * i.add) : 0,
    addCost: i.add < 10 ? (i.add + 1) * 1000 : 0,
    gemCost: i.gem < 5 ? i.gem + 1 : 0,
    sell: i.quality === 'orange'
      ? { gold: 0, dia: Math.max(1, Math.floor(stats.power / 500)) }
      : { gold: Math.floor(stats.power / 2), dia: 0 },
  };
}

function addStats(target, stats) {
  target.attack += stats.attack;
  target.defense += stats.defense;
  target.hp += stats.hp;
}

const nextExp = lv => 100 + (lv - 1) * 40;

export function gainExp(s, amount, count = s.heroes.length) {
  for (const hero of s.heroes.slice(0, count)) {
    hero.exp += amount;
    while (hero.exp >= nextExp(hero.lv)) {
      hero.exp -= nextExp(hero.lv);
      hero.lv++;
    }
  }
}

const PAIR_ATTACK = 120;
function heroView(h, equipment) {
  const base = JOB_STATS[h.job];
  const stats = {
    attack: base.attack + (h.lv - 1) * 18,
    defense: base.defense + (h.lv - 1) * 12,
    hp: base.hp + (h.lv - 1) * 80,
  };
  const counts = new Map();
  for (const i of equipment) {
    addStats(stats, itemStats(i));
    counts.set(i.set, (counts.get(i.set) || 0) + 1);
  }
  const sets = Array.from(counts, ([name, count]) => {
    const attack = Math.floor(count / 2) * PAIR_ATTACK;
    stats.attack += attack;
    return { name, count, power: attack * STAT_WEIGHT.attack };
  });
  return { ...h, ...stats, sets, next: nextExp(h.lv), power: score(stats) };
}

function petView(p, index) {
  const rank = p.rank ?? 1;
  const tier = 1 + ((rank - 1) * 100 + p.lv - 1) * 0.14;
  const base = PETS[index];
  const stats = {
    attack: Math.round(base.attack * tier),
    defense: Math.round(base.defense * tier),
    hp: Math.round(base.hp * tier),
  };
  return {
    ...p, rank, promoteCost: p.lv === 100 && rank < 10 ? rank : 0, ...stats, power: score(stats),
    cost: p.lv < 100 ? p.lv * 2 : 0,
    boundCost: p.lv < 100 ? 20 : 0,
  };
}

export function account(s) {
  const heroes = s.heroes.map((h, n) => heroView(h, s.bag.filter(i => i.owner === n)));
  const pets = s.pets.map(petView);
  const stats = { attack: 0, hp: 0, defense: 0 };
  for (const hero of heroes) addStats(stats, hero);
  addStats(stats, pets[s.pet]);
  const power = heroes.reduce((total, hero) => total + hero.power, pets[s.pet].power);
  return { heroes, pets, ...stats, power };
}

export function power(s) {
  return account(s).power;
}

// 每分钟击杀数以千分之一为单位。未完成的击杀进度分关保存，不能带去更高关卡。
const WORK_PER_KILL = 60_000 * 1000;
function speed(stats, stage) {
  const effective = stats.power * 0.6 + stats.attack * 1.8;
  return Math.round(36000 * effective / (effective + stage.need));
}

export function view(s, bagStart = 0, stats = account(s)) {
  const stage = STAGES[s.map];
  const main = stats.heroes[s.main];
  // 同一部位的所有候选共用当前装备和套装计数。先替换属性再统一取整，保留奇数生命词条。
  const worn = new Map(), counts = new Map();
  if (bagStart < s.bag.length) {
    for (const set of main.sets) counts.set(set.name, set.count);
    for (const i of s.bag) if (i.owner === s.main) worn.set(i.slot, { set: i.set, ...itemStats(i) });
  }
  const bag = s.bag.slice(bagStart).map(i => {
    const item = itemView(i);
    if (i.owner === -1 && (!i.job || i.job === main.job)) {
      const old = worn.get(i.slot);
      let bonus = 0;
      if (old?.set !== i.set) {
        if (old && counts.get(old.set) % 2 === 0) bonus -= PAIR_ATTACK;
        if (counts.get(i.set) % 2 === 1) bonus += PAIR_ATTACK;
      }
      item.delta = score({
        attack: main.attack + item.attack - (old?.attack ?? 0) + bonus,
        defense: main.defense + item.defense - (old?.defense ?? 0),
        hp: main.hp + item.hp - (old?.hp ?? 0),
      }) - main.power;
    }
    return item;
  });
  return {
    ...s, ...stats, reserve:s.reserve?.hero, shop:SHOP, bag, bagUsed: used(s), bagMax: s.capacity ?? BAG_MAX, expansion: expansion(s),
    luck: s.luck ?? 0, ward: s.ward ?? 0, spirit: s.spirit ?? 0, stage, stages: STAGES, unlockAt: UNLOCK_AT,
    progress: s.clears[s.map], fraction: s.work[s.map] / WORK_PER_KILL,
    boost: s.boost ?? null, boostOffers: BOOST_OFFERS, gameSpeed: s.boost?.multiplier ?? 1,
    killsPerMin: Math.round(speed(stats, stage) * (s.boost?.multiplier ?? 1) / 100) / 10,
    pending: s.pending && { ...s.pending, ...lootPlan(s, s.pending.items).preview, items: s.pending.items.map(itemView) },
  };
}

// 与 heroView 每级的基础成长一致。挂机期间装备、套装与出战宠物不变。
const LEVEL_ATTACK = 18;
const LEVEL_POWER = score({ attack: LEVEL_ATTACK, defense: 12, hp: 80 });

// 宠物的战斗属性只由种类、品阶和等级决定，按与面板相同的公式预计算 3 种宠物的首品 100 级属性。
const PET_STATS = PETS.map((pet, i) => Array.from({ length: 100 }, (_, level) =>
  petView({ name: pet.name, lv: level + 1 }, i)));

// 单人预演不用生成穿戴清单和套装展示数据，只累计装备属性，每凑齐一对计入套装加成。
function soloStats(s) {
  const hero = s.heroes[0];
  const base = JOB_STATS[hero.job];
  const stats = { attack: base.attack, defense: base.defense, hp: base.hp };
  const unpaired = new Set();
  for (const item of s.bag) {
    if (item.owner !== 0) continue;
    addStats(stats, itemStats(item));
    if (unpaired.delete(item.set)) stats.attack += PAIR_ATTACK;
    else unpaired.add(item.set);
  }
  const active = s.pets[s.pet];
  const pet = (active.rank ?? 1) === 1 ? PET_STATS[s.pet][active.lv - 1] : petView(active, s.pet);
  return {
    power: score(stats) + (hero.lv - 1) * LEVEL_POWER + pet.power,
    attack: stats.attack + (hero.lv - 1) * LEVEL_ATTACK + pet.attack,
  };
}

// 预演只记录下次升级的累计经验线，不改变角色或背包。每次跨线仅更新影响速度的两项数值。
export function simulate(s, ms, expPerKill) {
  const stage = STAGES[s.map];
  const solo = s.heroes.length === 1;
  const { power, attack } = solo ? soloStats(s) : account(s);
  const stats = { power, attack };
  let lv = s.heroes[0].lv;
  let next = nextExp(lv) - s.heroes[0].exp;
  let levels;
  if (!solo) {
    levels = s.heroes.map(h => ({ lv: h.lv, threshold: nextExp(h.lv) - h.exp }));
    for (const h of levels) next = Math.min(next, h.threshold);
  }
  // 挂机时间乘以倍率后，每毫秒至多 36000 进度，累计值仍在整数精确范围内。
  let work = s.work[s.map];
  while (ms > 0) {
    const rate = speed(stats, stage);
    const untilLevel = Math.ceil(next / expPerKill);
    const step = Math.ceil((untilLevel * WORK_PER_KILL - work) / rate);
    if (step >= ms) {
      work += ms * rate;
      break;
    }
    // 每毫秒进度小于一次击杀，向上取整只留下进度余量，不会跨过额外一次击杀。
    work += step * rate;
    ms -= step;
    const gained = untilLevel * expPerKill;
    let ups = 0;
    if (solo) {
      // 单角色每次都由同一人触发升级，不需要重新寻找最早的经验线。
      do {
        next += nextExp(++lv);
        ups++;
      } while (next <= gained);
    } else {
      next = Infinity;
      for (let i = 0; i < levels.length; i++) {
        const h = levels[i];
        while (h.threshold <= gained) {
          h.threshold += nextExp(++h.lv);
          ups++;
        }
        next = Math.min(next, h.threshold);
      }
    }
    stats.attack += ups * LEVEL_ATTACK;
    stats.power += ups * LEVEL_POWER;
  }
  const kills = Math.floor(work / WORK_PER_KILL);
  return { kills, work: work - kills * WORK_PER_KILL };
}

// 在线加速期间每满 25 次新掉落，保留同批战力最高的一件。未满一批的候选随存档保存。
// 只比较新掉落，绝不扫描玩家背包、市场、手动领奖或从其他玩家处购买的装备。
function selectFastLoot(s, count, rng) {
  const items = [];
  let candidate = s.fastPick?.item, seen = s.fastPick?.seen ?? 0;
  let best = candidate && itemView(candidate);
  let gold = 0, dia = 0;
  for (let index = 0; index < count; index++) {
    const item = drop(s, 'idle', rng);
    const incoming = itemView(item);
    const replace = !best || incoming.power > best.power;
    if (best) {
      const { sell } = replace ? best : incoming;
      gold += sell.gold;
      dia += sell.dia;
    }
    if (replace) {
      candidate = item;
      best = incoming;
    }
    if (++seen === 25) {
      items.push(candidate);
      seen = 0;
      candidate = null;
      best = null;
    }
  }
  return { items, gold, dia, nextPick: seen ? {seen,item:candidate} : null };
}

/** 离线使用离开时的阵容和关卡，先固定全部收益和装备实例，领取时不重抽。 */
function rewards(s, elapsed, rng) {
  const ms = Math.min(elapsed, MAX_OFFLINE_MS);
  const map = s.map;
  const expPerKill = 20 + map * 6;
  const multiplier = s.boost?.multiplier ?? 1;
  const {boostMs,boostedWork,segments}=consumeBoost(s,ms);
  // 按真实时长扣减，升级只取决于累计战斗进度，整段可合并模拟。
  const { kills, work } = simulate(s, ms - boostMs + boostedWork, expPerKill);
  const every = (n, count = kills) => Math.floor((s.kills + count) / n) - Math.floor(s.kills / n);
  const offline = elapsed >= OFFLINE_MS;
  // 只有在线轮询恰好跨过到期时刻才额外计算前缀，按完成击杀的时点划分掉落。
  let fastCount = 0;
  if (!offline && boostMs > 0) {
    const boostedKills = boostMs === ms ? kills : simulate(s, boostedWork, expPerKill).kills;
    fastCount = every(6, boostedKills);
  }
  const fast = fastCount ? selectFastLoot(s, fastCount, rng) : null;
  // 离线一批最多 24 件独立随机装备，其余击杀仍结算经验、材料和金币。
  const ordinary = offline ? Math.min(24, every(6)) : every(6) - fastCount;
  const items = fast?.items ?? [];
  for (let i = 0; i < ordinary; i++) items.push(drop(s, 'idle', rng));
  // 候选独立于待领背包。先更新，避免整理满包时收下已经被结算的旧候选。
  if (fast) s.fastPick = fast.nextPick;
  return {
    ...(segments.length>1?{segments}:{}),
    elapsed, ms, boostMs, multiplier, map, kills, work, roster: s.heroes.length,
    gold: kills * (180 + map * 65) + (fast?.gold ?? 0), exp: kills * expPerKill,
    stone: every(3), gem: every(10), food: every(5), luck: every(80), ward: every(180), spirit: every(500),
    ...(fast ? { dia: fast.dia, salvageGold: fast.gold } : {}),
    items,
  };
}

// 只在溢出时处理，先回收本批蓝紫掉落，再为橙装腾出空间。绝不自动动用已培养、绑定或购买的库存。
function lootPlan(s, items, reserve = 0) {
  const overflow = Math.max(0, items.length + reserve - space(s));
  const removable = i => ['blue', 'purple'].includes(i.quality) && i.owner === -1 &&
    !i.bound && !i.locked && !i.protected && !i.purchased && !i.trained && !i.add && !i.gem;
  const cheapest = list => list.filter(removable).map(i => ({ i, gold: itemView(i).sell.gold }))
    .sort((a,b) => a.gold - b.gold);
  const fresh = overflow ? cheapest(items).slice(0, overflow) : [];
  const old = overflow > fresh.length ? cheapest(s.bag.filter(i => i.lv <= 4)).slice(0, overflow - fresh.length) : [];
  const removed = [...fresh, ...old];
  const ids = new Set(removed.map(x => x.i.id));
  const autoGold = removed.reduce((sum,x) => sum + x.gold, 0);
  const preview = { autoCount: removed.length, autoGold, missing: overflow - removed.length };
  return { preview, commit() {
    if (preview.missing) throw new Error('请腾出 ' + preview.missing + ' 格背包，全部战利品已保留');
    if (old.length) {
      s.bag = s.bag.filter(i => !ids.has(i.id));
      s.bagRevision = randomUUID();
    }
    if (preview.autoCount) {
      s.gold += autoGold;
      s.recycled = (s.recycled ?? 0) + preview.autoCount;
      s.recycleGold = (s.recycleGold ?? 0) + autoGold;
    }
    for (const item of items) if (!ids.has(item.id)) s.bag.push(item);
  }};
}

// 挑战奖励抽取前先留足空位，避免消耗次数后丢失奖励。
export function reserveLoot(s, count) {
  return lootPlan(s, [], count);
}

function applyRewards(s, batch, plan) {
  if (batch.items.length) (plan ?? lootPlan(s, batch.items)).commit();
  s.kills += batch.kills;
  s.clears[batch.map] += batch.kills;
  s.work[batch.map] = batch.work;
  if (s.clears[batch.map] >= STAGES[batch.map].goal) {
    s.unlocked = Math.max(s.unlocked, Math.min(batch.map + 1, STAGES.length - 1));
  }
  gainExp(s, batch.exp, batch.roster);
  for (const key of ['gold', 'stone', 'gem', 'food']) s[key] += batch[key];
  if ('nextPick' in batch) s.fastPick = batch.nextPick; // 旧存档的候选随原批次交割
  if (batch.dia) s.dia += batch.dia;
  for (const key of ['luck','ward','spirit']) if (batch[key]) s[key] = (s[key] ?? 0) + batch[key];
}

export function advance(s, now = Date.now(), rng = Math.random) {
  s.boost ??= null;
  if (s.clears.length < STAGES.length || s.work.length < STAGES.length) extendStages(s);
  const elapsed = now - s.last;
  if (elapsed <= 0) return;
  s.last = now;
  if (s.pending) return;
  const batch = rewards(s, elapsed, rng);
  const plan = elapsed < OFFLINE_MS && batch.items.length ? lootPlan(s, batch.items) : null;
  if (elapsed >= OFFLINE_MS || plan?.preview.missing) {
    s.pending = { ...batch, id: randomUUID(), reason: elapsed >= OFFLINE_MS ? 'offline' : 'full' };
    return;
  }
  applyRewards(s, batch, plan);
}

function upgrade(s, item, rng, protect) {
  const cost = upgradeCost(item);
  if (!cost.rate) throw new Error('强化已满级');
  if (s.gold < cost.gold || s.stone < cost.stone) throw new Error('金币或强化石不足');
  if (protect) {
    if (item.lv < 10 || !s.ward) throw new Error('强化保护符不足或无需使用');
    s.ward--;
  }
  s.gold -= cost.gold;
  s.stone -= cost.stone;
  if (rng() * 100 < cost.rate) {
    item.trained = true;
    item.lv++;
    return '强化成功 · ' + item.name + ' +' + item.lv;
  }
  if (!protect && item.lv >= 10 && rng() < 0.35) {
    item.lv--;
    return '强化失败 · 降至 +' + item.lv;
  }
  return '强化失败 · 保持 +' + item.lv;
}

function equip(s, item, index) {
  if (!Number.isInteger(index) || !s.heroes[index]) throw new Error('角色未解锁');
  if (item.owner !== -1) throw new Error('这件装备已穿戴，请先卸下');
  if (item.job && item.job !== s.heroes[index].job) throw new Error('仅限' + item.job + '穿戴');
  const worn = s.bag.find(i => i.owner === index && i.slot === item.slot);
  if (worn) worn.owner = -1;
  item.bound = true;
  item.owner = index;
  return '已穿戴并绑定 ' + item.name;
}

export function act(s, a, now = Date.now(), rng = Math.random) {
  switch (a.type) {
    case 'shopBuy': {
      const entry=SHOP.find(x=>x.key===a.key);
      if(!entry || !['gold','dia'].includes(a.currency) || !Number.isInteger(a.packs) ||
          a.packs<1 || a.packs>100 || entry[a.currency]*a.packs!==a.cost)
        throw new Error('商品或价格已变更，请重新选择');
      if(s[a.currency]<a.cost)throw new Error(a.currency==='dia'?'流通钻石不足':'金币不足');
      const total=entry.count*a.packs;
      s[a.currency]-=a.cost;
      s[entry.key]=(s[entry.key]??0)+total;
      return '购买成功 · '+entry.name+' +'+total;
    }
    case 'swapReserve': {
      if(!s.reserve || !Number.isInteger(a.index) || !s.heroes[a.index])throw new Error('未找到替换角色');
      if(s.pending)throw new Error('请先领取挂机收益');
      const index=a.index;
      const next={hero:s.heroes[index],gear:s.bag.filter(i=>i.owner===index)};
      s.heroes[index]=s.reserve.hero;
      s.bag=s.bag.filter(i=>i.owner!==index);
      for(const i of s.reserve.gear){i.owner=index;s.bag.push(i);}
      s.reserve=next;
      return '出战阵容已更新';
    }
    case 'expand': {
      const offer = expansion(s);
      if (!offer || a.size !== offer.size || !['gold','dia'].includes(a.currency) || a.cost !== offer[a.currency])
        throw new Error('扩容方案已变化或已达上限');
      if (s[a.currency] < a.cost) throw new Error(a.currency === 'gold' ? '金币不足' : '流通钻石不足');
      s[a.currency] -= a.cost;
      s.capacity = offer.next;
      return '背包已扩至 ' + s.capacity + ' 格';
    }
    case 'boost': {
      const offer = BOOST_OFFERS.find(o => o.multiplier === a.multiplier);
      if (!offer || offer.cost !== a.cost || offer.durationMs !== a.durationMs)
        throw new Error('加速方案已更新，请重新确认');
      if (s.pending) throw new Error('请先领取挂机收益');
      const active=layers(s.boost);
      if (active.some(b=>b.multiplier===offer.multiplier)) throw new Error('同档加速不能叠加');
      if (!Number.isSafeInteger(s.dia) || s.dia < offer.cost) throw new Error('流通钻石不足');
      s.dia -= offer.cost;
      s.boost = combine([...active,{ multiplier: offer.multiplier, remainingMs: offer.durationMs }]);
      return '已开启 ' + offer.multiplier + ' 倍挂机加速，持续 60 分钟';
    }
    case 'keepPick':
      if (!s.fastPick || s.fastPick.item.id !== a.id || (s.pending && 'nextPick' in s.pending))
        throw new Error('候选已更新，请重新查看');
      if (space(s) <= 0) throw new Error('请先腾出一格背包');
      s.bag.push(s.fastPick.item);
      s.fastPick = null;
      return '已收下当前候选装备';
    case 'salvage': {
      // 只处理确认窗口列出的物品，避免将等待确认期间新入包的掉落一并卖出。
      const quality = a.quality === undefined ? 'blue' : a.quality;
      if (!['blue', 'purple', 'orange'].includes(quality)) throw new Error('请选择一种有效的回收品质');
      if (!Array.isArray(a.ids) || a.ids.length < 1 || a.ids.length > 24 ||
          a.ids.some(id => typeof id !== 'string' || !id)) throw new Error('每次选择 1 至 24 件装备');
      const ids = new Set(a.ids);
      if (ids.size !== a.ids.length) throw new Error('请勿重复选择同一件装备');
      const chosen = s.bag.filter(i => ids.has(i.id));
      if (chosen.length !== ids.size || new Set(chosen.map(i => i.id)).size !== ids.size ||
          chosen.some(i => i.owner !== -1 || i.locked || i.protected || i.quality !== quality)) {
        throw new Error('装备状态已更新，请重新选择');
      }
      const currency = quality === 'orange' ? 'dia' : 'gold';
      const total = chosen.reduce((sum, i) => sum + itemView(i).sell[currency], 0);
      if (total !== a.quote) throw new Error('回收价格已更新，请重新确认');
      s[currency] += total;
      s.bag = s.bag.filter(i => !ids.has(i.id));
      return '回收 ' + chosen.length + ' 件 · ' + (currency === 'dia' ? '钻石' : '金币') + ' +' + total;
    }
    case 'claim':
      if (!s.pending || s.pending.id !== a.id) throw new Error('本批收益已领取或已失效');
      applyRewards(s, s.pending);
      s.pending = null;
      s.last = Math.max(s.last, now);
      return '战利品已入包，挂机已恢复';
    case 'map':
      if (!Number.isInteger(a.map) || a.map < 0 || a.map > s.unlocked || !STAGES[a.map]) throw new Error('关卡尚未解锁');
      s.map = a.map;
      return '已选择' + STAGES[a.map].name + '第 ' + STAGES[a.map].no + ' 关';
    case 'recruit':
      if (s.heroes.length >= UNLOCK_AT.length) throw new Error('角色已满');
      if (s.kills < UNLOCK_AT[s.heroes.length]) throw new Error('累计击杀数不足');
      s.heroes.push(createHero(a.job));
      return a.job + '已加入队伍';
    case 'main':
      if (!Number.isInteger(a.index) || !s.heroes[a.index]) throw new Error('角色未解锁');
      s.main = a.index;
      return '已切换展示角色';
    case 'pet':
    case 'promote':
    case 'feed':
    case 'feedBound': {
      if (!Number.isInteger(a.index) || !s.pets[a.index]) throw new Error('未找到宠物');
      const pet = s.pets[a.index];
      if (a.type === 'pet') {
        s.pet = a.index;
        return pet.name + '已出战';
      }
      const { cost, boundCost, rank, promoteCost } = petView(pet, a.index);
      if (a.type === 'promote') {
        if (!promoteCost) throw new Error(rank === 10 ? '已达最高品阶' : '宠物需达到 100 级');
        if ((s.spirit ?? 0) < promoteCost) throw new Error('升品石不足');
        s.spirit -= promoteCost;
        pet.lv = 1;
        pet.rank = rank + 1;
        return pet.name + '升至 ' + pet.rank + ' 品';
      }
      if (!cost) throw new Error('宠物已满级');
      if (a.type === 'feedBound') {
        if (s.boundDia < boundCost) throw new Error('绑定钻石不足');
        s.boundDia -= boundCost;
      } else {
        if (s.food < cost) throw new Error('宠粮不足');
        s.food -= cost;
      }
      pet.lv++;
      return pet.name + '升至 ' + pet.lv + ' 级';
    }
  }
  const index = s.bag.findIndex(i => i.id === a.id);
  if (index < 0) throw new Error('背包中没有这件装备');
  const item = s.bag[index];
  switch (a.type) {
    case 'equip':
      return equip(s, item, a.index ?? s.main);
    case 'unequip':
      if (item.owner === -1) throw new Error('该装备未穿戴');
      if (space(s) <= 0) throw new Error('背包已满，请先腾出一格');
      item.owner = -1;
      return '已卸下 ' + item.name;
    case 'upgrade':
      return upgrade(s, item, rng, a.protect === true);
    case 'add': {
      const { addCost, addRate } = itemView(item);
      if (!addCost) throw new Error('追加已满级');
      if (s.gold < addCost) throw new Error('金币不足');
      const lucky = a.lucky === true;
      if (lucky) {
        if (!s.luck || addRate === 100) throw new Error('幸运宝石不足或无需使用');
        s.luck--;
      }
      s.gold -= addCost;
      const rate = Math.min(100, addRate + (lucky ? 20 : 0));
      if (rate < 100 && rng() * 100 >= rate) return '追加失败 · 保持 +' + item.add;
      item.add++;
      return '追加成功 · ' + item.add + ' 级';
    }
    case 'gem': {
      const { gemCost } = itemView(item);
      if (!gemCost) throw new Error('镶嵌已满级');
      if (s.gem < gemCost) throw new Error('宝石不足');
      s.gem -= gemCost;
      item.gem++;
      return '镶嵌成功 · ' + item.gem + ' 级';
    }
    case 'sell': {
      if (item.owner !== -1 && a.wornBy !== item.owner) throw new Error('请先卸下装备');
      const { gold, dia } = itemView(item).sell;
      s.bag.splice(index, 1);
      s.gold += gold;
      s.dia += dia;
      return '回收成功 · ' + (gold ? gold + ' 金币' : dia + ' 钻石');
    }
    default:
      throw new Error('未知操作');
  }
}
