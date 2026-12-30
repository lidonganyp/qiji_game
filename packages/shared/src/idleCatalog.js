// 横屏挂机版共用数据。编号写入存档，地区、阶位和图标的顺序固定，只在末尾追加地区。
// 每行依次为地区、套装、主题基色与六阶的专属名称。
const regions = [
  ['暮松林',   '森语', 135, '晨露 苔痕 松针 鹿影 古树 月桂'],
  ['寒霜圣殿', '霜星', 202, '初雪 冰花 雪隼 寒镜 极光 永冬'],
  ['熔岩遗迹', '熔日',  18, '炭火 赤铜 烬石 焰纹 裂地 焚天'],
  ['翡翠树庭', '翠羽', 163, '嫩叶 翠枝 莺歌 繁花 灵雀 圣树'],
  ['幽烛地牢', '冥烛', 268, '残灯 灰骨 锁魂 暗鸦 狱火 冥王'],
  ['沉星海都', '潮汐', 187, '浪花 贝光 珊瑚 鲸歌 海眼 深渊'],
  ['落金沙海', '流金',  44, '细沙 风蚀 铜蝎 蜃楼 沙暴 烈阳'],
  ['云端神域', '穹光', 220, '轻云 风铃 白隼 虹桥 雷鸣 天门'],
  ['赤月要塞', '血月', 350, '铁锈 残旗 狼牙 战鼓 赤骑 破军'],
  ['齿轮港湾', '机枢',  30, '铆钉 黄铜 齿轮 飞梭 蒸汽 雷轨'],
  ['紫晶深窟', '晶魂', 283, '碎晶 玛瑙 晶簇 紫萤 棱镜 星髓'],
  ['千灯古城', '流焰',   6, '烛芯 纸灯 绯绸 灯花 龙灯 万华'],
  ['雾隐龙泽', '泽龙', 175, '细雨 青苇 水镜 蛟鳞 云涌 龙吟'],
  ['永夜王庭', '夜誓', 248, '暮纱 暗纹 黑曜 月蚀 王冠 永寂'],
  ['星陨天穹', '星陨', 310, '微芒 星砂 彗尾 天河 星冕 创世'],
];

export const CATALOG_REGIONS = Object.freeze(regions.map(([name, set]) => Object.freeze({ name, set })));
export const TIER_NAMES = Object.freeze(['初铸', '精制', '铭文', '秘锻', '圣铸', '神话']);
const hueOffset = [-22, -10, 0, 14, 30, 55];

// 索引对应 items.webp 的前 12 格。最后一列是该装备相对同阶基准的百分比。
const types = [
  ['圣剑', '武器', '剑士',   'attack',  104],
  ['圣铠', '铠甲', '',       'defense', 104],
  ['之翼', '翅膀', '',       'hp',      103],
  ['战盔', '头盔', '',       'defense',  98],
  ['护手', '护手', '',       'attack',   96],
  ['战靴', '战靴', '',       'defense',  96],
  ['指环', '戒指', '',       'attack',  100],
  ['吊坠', '项链', '',       'hp',       98],
  ['长弓', '武器', '弓箭手', 'attack',  106],
  ['法杖', '武器', '魔法师', 'attack',  106],
  ['巨剑', '武器', '剑士',   'attack',  108],
  ['战铠', '铠甲', '',       'defense', 108],
  ['腿甲', '裤子', '',       'defense', 100],
];
const statWeight = { attack: 4, defense: 2, hp: 0.5 };
const numberOf = (region, tier, icon) => {
  // 旧编号 1..1080 永久保留，腿甲使用独立的编号段。
  const index = region * TIER_NAMES.length + tier;
  return icon === 12 ? 1081 + index : index * 12 + icon + 1;
};

// base 与 value 描述未强化、无词条的蓝装下限。等级表示图鉴进度，与实例强化等级 lv 独立。
export const CATALOG = Object.freeze(regions.flatMap(([, set, color, themes], region) => {
  const stages = Object.freeze([region * 3, region * 3 + 1, region * 3 + 2]);
  return themes.split(' ').flatMap((theme, tier) => {
    const level = region * TIER_NAMES.length + tier + 1;
    const hue = (color + hueOffset[tier] + 360) % 360;
    const points = 1000 + (level - 1) * 155;
    return types.map(([suffix, slot, job, stat, percent], icon) => {
      const base = 4 * Math.round(points * percent / 400);
      return Object.freeze({
        catalogId: numberOf(region, tier, icon), name: set + '·' + theme + suffix, region, tier, level,
        set, icon, slot, job, base, stat, value: base / statWeight[stat], theme, hue, stages,
      });
    });
  });
}).sort((a,b) => a.catalogId - b.catalogId));

export function catalogItem(catalogId) {
  return Number.isInteger(catalogId) ? CATALOG[catalogId - 1] : undefined;
}

// 三关各有一个重点部位，占 11 份中的 4 份，其他七个部位各占 1 份。
// 先按职业分配武器概率，再由剑士的两种武器平分。两种铠甲与腿甲等概率。
const slotIcons = [[10, 0, 9, 8], [11, 1, 12], [2], [3], [4], [5], [6], [7]];
const stageTiers = [
  [42, 28, 16,  8,  4,  2],
  [31, 26, 20, 13,  7,  3],
  [20, 24, 22, 17, 11,  6],
];
const bossTiers = [6, 12, 19, 25, 23, 15];
const tiersFor = (map, source) => source === 'boss' ? bossTiers : stageTiers[map % 3];
const total = weights => weights.reduce((sum, n) => sum + n, 0);

function iconWeights(slot, heroes) {
  if (slot !== 0) return slotIcons[slot].map(() => 1);
  const weight = job => heroes.some(h => (h.job ?? h) === job) ? 4 : 1;
  const swords = weight('剑士');
  return [swords, swords, 2 * weight('魔法师'), 2 * weight('弓箭手')];
}

function draw(weights, rng) {
  let remaining = rng() * total(weights);
  for (let i = 0; i < weights.length; i++) {
    remaining -= weights[i];
    if (remaining < 0) return i;
  }
  return weights.length - 1;
}

// 条件概率：此关已掉落一件装备，命中指定编号的机会。品质独立于编号。
export function catalogChance(catalogId, map, heroes = [], source = 'idle') {
  const item = catalogItem(catalogId);
  if (!item?.stages.includes(map)) return 0;
  const slot = slotIcons.findIndex(icons => icons.includes(item.icon));
  const weights = iconWeights(slot, heroes);
  const iconRate = weights[slotIcons[slot].indexOf(item.icon)] / total(weights);
  const tiers = tiersFor(map, source);
  return (slot === map % 3 ? 4 : 1) / 11 * iconRate * tiers[item.tier] / total(tiers);
}

export function qualityRates(map, source = 'idle') {
  if (!Number.isInteger(map) || map < 0 || map >= regions.length * 3) throw new RangeError('无此关卡');
  if (source === 'boss') return { blue: 0, purple: 0.58, orange: 0.42 };
  const orange = Math.min(1400, 350 + map * 25);
  const purpleOrBetter = Math.min(5200, 3000 + map * 50);
  return { blue: (10000 - purpleOrBetter) / 10000, purple: (purpleOrBetter - orange) / 10000, orange: orange / 10000 };
}

export function rollCatalogDrop(map, heroes, source = 'idle', rng = Math.random) {
  // 保持旧版前三次抽取顺序：品质、部位、武器职业或铠甲造型。
  const rates = qualityRates(map, source);
  const roll = rng();
  const quality = roll < rates.orange ? 'orange' : roll < rates.orange + rates.purple ? 'purple' : 'blue';
  const index = Math.floor(rng() * 11);
  const slot = index < slotIcons.length ? index : map % 3;
  const icons = slotIcons[slot];
  const icon = icons.length === 1 ? icons[0] : icons[draw(iconWeights(slot, heroes), rng)];
  const tier = draw(tiersFor(map, source), rng);
  const region = Math.floor(map / 3);
  const catalogId = numberOf(region, tier, icon);
  const item = catalogItem(catalogId);
  const qualityBonus = { blue: 0, purple: 600, orange: 1300 }[quality];
  const base = item.base + qualityBonus + (source === 'boss' ? 950 : 0) + Math.floor(rng() * 400);
  return {
    catalogId, region, tier, level: item.level, name: item.name, set: item.set,
    icon, slot: item.slot, job: item.job, quality, base,
  };
}
