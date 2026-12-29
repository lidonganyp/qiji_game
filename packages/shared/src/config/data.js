/**
 * 玄铁战纪 - 游戏数据定义
 * 包含所有怪物、装备、技能、职业、元素等核心数据
 */

// ==================== 元素系统 ====================
export const ELEMENTS = {
  fire:    { name: '火', icon: '🔥', strong: 'ice',      weak: 'water' },
  ice:     { name: '冰', icon: '❄️', strong: 'wind',     weak: 'fire' },
  thunder: { name: '雷', icon: '⚡', strong: 'water',    weak: 'earth' },
  wind:    { name: '风', icon: '🌪️', strong: 'earth',    weak: 'ice' },
  dark:    { name: '暗', icon: '🌑', strong: 'holy',     weak: 'holy' },
  holy:    { name: '光', icon: '✨', strong: 'dark',     weak: 'dark' },
  earth:   { name: '土', icon: '🪨', strong: 'thunder',  weak: 'wind' },
  water:   { name: '水', icon: '💧', strong: 'fire',     weak: 'thunder' },
};

// ==================== 怪物数据 ====================
// 22个怪物，分布在7个区域
export const M_DATA = [
  // 森林 (Forest) - 等级 1-10
  { name: '野狼',     emoji: '🐺', baseHp: 80,    basePower: 12,  desc: '森林中常见的野兽',     element: 'wind',  map: 'forest',     level: 1 },
  { name: '树精',     emoji: '🌳', baseHp: 120,   basePower: 15,  desc: '被暗能量腐蚀的古树',   element: 'earth', map: 'forest',     level: 5 },
  { name: '毒蛛',     emoji: '🕷️', baseHp: 100,   basePower: 18,  desc: '喷射毒液的巨型蜘蛛',   element: 'dark',  map: 'forest',     level: 8 },

  // 冰谷 (Ice Canyon) - 等级 15-25
  { name: '冰霜巨狼', emoji: '🐺', baseHp: 250,   basePower: 35,  desc: '浑身覆盖寒冰的巨狼',   element: 'ice',   map: 'iceCanyon',  level: 15 },
  { name: '雪女',     emoji: '👻', baseHp: 200,   basePower: 42,  desc: '以冰霜之力迷惑旅人',   element: 'ice',   map: 'iceCanyon',  level: 20 },
  { name: '寒冰守卫', emoji: '🛡️', baseHp: 350,   basePower: 30,  desc: '守护冰谷入口的石像',   element: 'ice',   map: 'iceCanyon',  level: 25 },

  // 精灵森林 (Enchanted Forest) - 等级 30-45
  { name: '暗影精灵', emoji: '🧝', baseHp: 380,   basePower: 55,  desc: '堕落的精灵战士',       element: 'dark',  map: 'enchanted',  level: 30 },
  { name: '花妖',     emoji: '🌸', baseHp: 300,   basePower: 65,  desc: '以美丽外表诱捕猎物',   element: 'wind',  map: 'enchanted',  level: 35 },
  { name: '树人长老', emoji: '🌲', baseHp: 500,   basePower: 50,  desc: '千年古树化身的巨人',   element: 'earth', map: 'enchanted',  level: 40 },
  { name: '独角兽',   emoji: '🦄', baseHp: 420,   basePower: 72,  desc: '被黑暗力量污染的圣兽', element: 'holy',  map: 'enchanted',  level: 45 },

  // 魔渊 (Demon Abyss) - 等级 50-70
  { name: '小恶魔',   emoji: '👿', baseHp: 550,   basePower: 85,  desc: '魔渊中最弱的恶魔',     element: 'fire',  map: 'demonAbyss', level: 50 },
  { name: '炎魔',     emoji: '🔥', baseHp: 700,   basePower: 100, desc: '操控地狱之火的恶魔',   element: 'fire',  map: 'demonAbyss', level: 60 },
  { name: '堕天使',   emoji: '😈', baseHp: 850,   basePower: 120, desc: '自天界堕落的天使',     element: 'dark',  map: 'demonAbyss', level: 70 },

  // 深海 (Deep Sea) - 等级 75-90
  { name: '海妖',     emoji: '🧜', baseHp: 900,   basePower: 135, desc: '以歌声迷惑水手的海妖', element: 'water', map: 'deepSea',    level: 75 },
  { name: '巨鲨',     emoji: '🦈', baseHp: 1100,  basePower: 150, desc: '深海中的顶级掠食者',   element: 'water', map: 'deepSea',    level: 80 },
  { name: '海龙',     emoji: '🐉', baseHp: 1300,  basePower: 170, desc: '统治深海的远古巨龙',   element: 'water', map: 'deepSea',    level: 90 },

  // 亡灵沙漠 (Dead Desert) - 等级 95-110
  { name: '沙漠蝎',   emoji: '🦂', baseHp: 1400,  basePower: 185, desc: '剧毒的沙漠巨蝎',       element: 'earth', map: 'deadDesert', level: 95 },
  { name: '亡灵骑士', emoji: '💀', baseHp: 1600,  basePower: 200, desc: '不死亡灵组成的骑士',   element: 'dark',  map: 'deadDesert', level: 100 },
  { name: '沙暴巨灵', emoji: '🏜️', baseHp: 1800,  basePower: 220, desc: '掌控沙暴的远古巨灵',   element: 'wind',  map: 'deadDesert', level: 110 },

  // 天域 (Sky Realm) - 等级 115-130
  { name: '天兵',     emoji: '⚔️', baseHp: 2000,  basePower: 245, desc: '天界守卫军的士兵',     element: 'holy',  map: 'skyRealm',   level: 115 },
  { name: '雷兽',     emoji: '🦁', baseHp: 2300,  basePower: 270, desc: '驾驭雷霆的神兽',       element: 'thunder', map: 'skyRealm', level: 120 },
  { name: '凤凰',     emoji: '🦅', baseHp: 2800,  basePower: 300, desc: '涅槃重生的不死神鸟',   element: 'fire',  map: 'skyRealm',   level: 130 },
];

// ==================== 装备池 ====================
// 42 件装备，覆盖 5 个可掉落品质与 8 个槽位。
// baseId：英文小写下划线，按槽位前缀（wpn_/arm_/hlm_/glv_/bts_/leg_/rng_/nck_），作为视觉与存档的稳定标识。
// setId：套装稳定标识；setName 仅用于中文显示（旧存档兼容）。
export const E_POOL = [
  // ===== 初始装备 (白色/凡品) - 战力25-30 =====
  { baseId: 'wpn_iron_sword',    name: '铁剑',       slot: 'weapon',    weaponType: 'sword', quality: 'white',  basePower: 28, icon: '⚔️',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'arm_cloth_robe',    name: '布衣',       slot: 'armor',     quality: 'white',  basePower: 25, icon: '👕',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'hlm_leather_cap',   name: '皮帽',       slot: 'helmet',    quality: 'white',  basePower: 25, icon: '🎩',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'glv_coarse_gloves', name: '粗布手套',   slot: 'gloves',    quality: 'white',  basePower: 25, icon: '🧤',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'bts_straw_shoes',   name: '草鞋',       slot: 'boots',     quality: 'white',  basePower: 25, icon: '👢',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'leg_leather_leggings', name: '皮护腿',  slot: 'leggings',  quality: 'white',  basePower: 25, icon: '🦿',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'rng_copper_ring',   name: '铜戒指',     slot: 'ring',      quality: 'white',  basePower: 26, icon: '💍',  affixes: [], tier: 1, setId: null, setName: null },
  { baseId: 'nck_hemp_necklace', name: '麻绳项链',   slot: 'necklace',  quality: 'white',  basePower: 26, icon: '📿',  affixes: [], tier: 1, setId: null, setName: null },

  // ===== 绿色/良品装备 - 战力45-60 =====
  { baseId: 'wpn_fine_steel_sword', name: '精钢长剑', slot: 'weapon',   weaponType: 'sword', quality: 'green',  basePower: 55, icon: '⚔️',  affixes: ['atk+5'], tier: 2, setId: null, setName: null },
  { baseId: 'arm_chainmail',     name: '锁子甲',     slot: 'armor',     quality: 'green',  basePower: 50, icon: '🛡️',  affixes: ['def+5'], tier: 2, setId: null, setName: null },
  { baseId: 'hlm_iron_helm',     name: '铁盔',       slot: 'helmet',    quality: 'green',  basePower: 48, icon: '⛑️',  affixes: ['hp+50'], tier: 2, setId: null, setName: null },
  { baseId: 'glv_iron_gloves',   name: '铁手套',     slot: 'gloves',    quality: 'green',  basePower: 45, icon: '🧤',  affixes: ['atk+3'], tier: 2, setId: null, setName: null },
  { baseId: 'bts_iron_boots',    name: '铁靴',       slot: 'boots',     quality: 'green',  basePower: 46, icon: '👢',  affixes: ['def+3'], tier: 2, setId: null, setName: null },
  { baseId: 'leg_iron_leggings', name: '铁护腿',     slot: 'leggings',  quality: 'green',  basePower: 47, icon: '🦿',  affixes: ['def+4'], tier: 2, setId: null, setName: null },
  { baseId: 'rng_silver_ring',   name: '银戒指',     slot: 'ring',      quality: 'green',  basePower: 50, icon: '💍',  affixes: ['crit+2'], tier: 2, setId: null, setName: null },
  { baseId: 'nck_jade_necklace', name: '翡翠项链',   slot: 'necklace',  quality: 'green',  basePower: 48, icon: '📿',  affixes: ['hp+30'], tier: 2, setId: null, setName: null },

  // ===== 勇者青铜套装 (蓝色/优品) - 战力80-100 =====
  { baseId: 'wpn_bronze_valor_sword', name: '勇者青铜剑', slot: 'weapon', weaponType: 'sword', quality: 'blue', basePower: 95, icon: '⚔️', affixes: ['atk+10', 'crit+3'], tier: 3, setId: 'bronze_valor', setName: '勇者青铜' },
  { baseId: 'arm_bronze_valor_armor', name: '勇者青铜铠', slot: 'armor', quality: 'blue', basePower: 88, icon: '🛡️', affixes: ['def+12', 'hp+80'], tier: 3, setId: 'bronze_valor', setName: '勇者青铜' },
  { baseId: 'hlm_bronze_valor_helm', name: '勇者青铜盔', slot: 'helmet', quality: 'blue', basePower: 82, icon: '⛑️', affixes: ['hp+100', 'def+5'], tier: 3, setId: 'bronze_valor', setName: '勇者青铜' },
  { baseId: 'bts_bronze_valor_boots', name: '勇者青铜靴', slot: 'boots', quality: 'blue', basePower: 80, icon: '👢', affixes: ['def+8', 'atk+5'], tier: 3, setId: 'bronze_valor', setName: '勇者青铜' },

  // ===== 精钢套装 (紫色/极品) - 战力150-200 =====
  { baseId: 'wpn_steel_guard_greatsword', name: '精钢巨剑', slot: 'weapon', weaponType: 'sword', quality: 'purple', basePower: 190, icon: '⚔️', affixes: ['atk+20', 'crit+5', 'critDmg+10'], tier: 4, setId: 'steel_guard', setName: '精钢' },
  { baseId: 'arm_steel_guard_armor', name: '精钢战甲', slot: 'armor', quality: 'purple', basePower: 175, icon: '🛡️', affixes: ['def+25', 'hp+200', 'dmgReduce+3'], tier: 4, setId: 'steel_guard', setName: '精钢' },
  { baseId: 'hlm_steel_guard_helm', name: '精钢战盔', slot: 'helmet', quality: 'purple', basePower: 160, icon: '⛑️', affixes: ['hp+250', 'def+15'], tier: 4, setId: 'steel_guard', setName: '精钢' },
  { baseId: 'glv_steel_guard_gauntlets', name: '精钢护手', slot: 'gloves', quality: 'purple', basePower: 155, icon: '🧤', affixes: ['atk+15', 'crit+4'], tier: 4, setId: 'steel_guard', setName: '精钢' },
  { baseId: 'bts_steel_guard_boots', name: '精钢战靴', slot: 'boots', quality: 'purple', basePower: 158, icon: '👢', affixes: ['def+18', 'hp+150'], tier: 4, setId: 'steel_guard', setName: '精钢' },
  { baseId: 'leg_steel_guard_leggings', name: '精钢护腿', slot: 'leggings', quality: 'purple', basePower: 162, icon: '🦿', affixes: ['def+20', 'hp+180'], tier: 4, setId: 'steel_guard', setName: '精钢' },

  // ===== 龙王之怒套装 (橙色/仙品) - 战力300-400 =====
  { baseId: 'wpn_dragon_wrath_sword', name: '龙牙剑', slot: 'weapon', weaponType: 'sword', quality: 'orange', basePower: 380, icon: '🐉', affixes: ['atk+40', 'crit+8', 'critDmg+20', 'fireDmg+15'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'arm_dragon_wrath_armor', name: '龙鳞甲', slot: 'armor', quality: 'orange', basePower: 350, icon: '🛡️', affixes: ['def+50', 'hp+500', 'dmgReduce+8', 'fireRes+10'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'hlm_dragon_wrath_helm', name: '龙角盔', slot: 'helmet', quality: 'orange', basePower: 320, icon: '👑', affixes: ['hp+600', 'def+30', 'crit+5'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'glv_dragon_wrath_gloves', name: '龙爪手套', slot: 'gloves', quality: 'orange', basePower: 310, icon: '🧤', affixes: ['atk+30', 'crit+8', 'lifeSteal+3'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'bts_dragon_wrath_boots', name: '龙胫靴', slot: 'boots', quality: 'orange', basePower: 315, icon: '👢', affixes: ['def+35', 'hp+400', 'atk+15'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'leg_dragon_wrath_leggings', name: '龙筋护腿', slot: 'leggings', quality: 'orange', basePower: 325, icon: '🦿', affixes: ['def+40', 'hp+450', 'dmgReduce+5'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'rng_dragon_wrath_ring', name: '龙心戒指', slot: 'ring', quality: 'orange', basePower: 340, icon: '💍', affixes: ['atk+25', 'crit+10', 'critDmg+15'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },
  { baseId: 'nck_dragon_wrath_necklace', name: '龙魂项链', slot: 'necklace', quality: 'orange', basePower: 335, icon: '📿', affixes: ['hp+400', 'atk+20', 'lifeSteal+5'], tier: 5, setId: 'dragon_wrath', setName: '龙王之怒' },

  // ===== 不灭至尊套装 (橙色/仙品顶级) - 战力500-650 =====
  { baseId: 'wpn_immortal_sovereign_sword', name: '不灭天剑', slot: 'weapon', weaponType: 'sword', quality: 'orange', basePower: 620, icon: '⚔️', affixes: ['atk+80', 'crit+12', 'critDmg+30', 'allDmg+10'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'arm_immortal_sovereign_armor', name: '不灭圣铠', slot: 'armor', quality: 'orange', basePower: 580, icon: '🛡️', affixes: ['def+80', 'hp+1000', 'dmgReduce+12', 'thorns+5'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'hlm_immortal_sovereign_helm', name: '不灭神冠', slot: 'helmet', quality: 'orange', basePower: 550, icon: '👑', affixes: ['hp+1200', 'def+50', 'crit+8', 'qiRegen+3'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'glv_immortal_sovereign_gloves', name: '不灭战手套', slot: 'gloves', quality: 'orange', basePower: 540, icon: '🧤', affixes: ['atk+60', 'crit+10', 'lifeSteal+8'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'bts_immortal_sovereign_boots', name: '不灭天靴', slot: 'boots', quality: 'orange', basePower: 545, icon: '👢', affixes: ['def+55', 'hp+800', 'atk+30', 'dmgReduce+5'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'leg_immortal_sovereign_leggings', name: '不灭胫甲', slot: 'leggings', quality: 'orange', basePower: 560, icon: '🦿', affixes: ['def+65', 'hp+900', 'dmgReduce+8'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'rng_immortal_sovereign_ring', name: '不灭至尊戒', slot: 'ring', quality: 'orange', basePower: 600, icon: '💍', affixes: ['atk+50', 'crit+15', 'critDmg+25', 'allDmg+8'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
  { baseId: 'nck_immortal_sovereign_necklace', name: '不灭圣链', slot: 'necklace', quality: 'orange', basePower: 590, icon: '📿', affixes: ['hp+800', 'atk+40', 'lifeSteal+10', 'qiRegen+5'], tier: 6, setId: 'immortal_sovereign', setName: '不灭至尊' },
];

// ==================== 套装数据 ====================
// 键为 setId；name 继续用于中文显示。
// 效果来源：docs/02 §7.8（勇者青铜 / 龙王之怒 / 不灭至尊）。
// 「精钢」在 §7.8 十套表中没有条目，按 2026-12-28 用户裁定保留本文件原有效果作为过渡口径。
// 档位按实际件数裁剪：勇者青铜只有 4 件，只保留 2/4 档（原 6 件档不可达，已移除）。
// effects 字段说明：
//   atkPct/matkPct 物攻/魔攻加成；defPct 防御加成；hpPct 生命加成；hp 固定生命；
//   allAttrPct 五维加成（可叠加）；dmgPct 伤害加成；dmgReduce 减伤；
//   critPct 会心率；critDmgPct 会心伤害；doubleDmgChance 双倍伤害概率；
//   thornsChance/thornsMult 反弹概率与反弹比例；comboRefineStone 10 连击额外淬炼石。
export const EQUIP_SETS = {
  bronze_valor: {
    id: 'bronze_valor',
    name: '勇者青铜',
    icon: '🛡️',
    // 4 件套：仅保留 2/4 档
    bonus: {
      2: { desc: '物攻+8%', effects: { atkPct: 0.08 } },
      4: { desc: '防御+12%', effects: { defPct: 0.12 } },
    },
  },
  steel_guard: {
    id: 'steel_guard',
    name: '精钢',
    icon: '⚔️',
    bonus: {
      2: { desc: '防御力+20%', effects: { defPct: 0.20 } },
      4: { desc: '减伤+10%，生命值+500', effects: { dmgReduce: 0.10, hp: 500 } },
      6: { desc: '受到攻击时15%概率反弹50%伤害', effects: { thornsChance: 0.15, thornsMult: 0.5 } },
    },
  },
  dragon_wrath: {
    id: 'dragon_wrath',
    name: '龙王之怒',
    icon: '🐉',
    bonus: {
      2: { desc: '物攻+12%', effects: { atkPct: 0.12 } },
      4: { desc: '会心伤害+25%', effects: { critDmgPct: 0.25 } },
      6: { desc: '10%概率触发双倍伤害', effects: { doubleDmgChance: 0.10 } },
    },
  },
  immortal_sovereign: {
    id: 'immortal_sovereign',
    name: '不灭至尊',
    icon: '👑',
    bonus: {
      2: { desc: '全属性+15%', effects: { allAttrPct: 0.15 } },
      4: { desc: '全属性+10%（叠加）', effects: { allAttrPct: 0.10 } },
      6: { desc: '伤害+25%，所受伤害-20%', effects: { dmgPct: 0.25, dmgReduce: 0.20 } },
    },
  },
};

// 旧存档/旧代码兼容：中文套装名 → setId
export const SET_ID_BY_NAME = Object.fromEntries(
  Object.values(EQUIP_SETS).map(set => [set.name, set.id])
);

// ==================== 技能数据 ====================
export const SKILLS = {
  slash: {
    id: 'slash',
    name: '裂地斩',
    icon: '⚔️',
    desc: '挥出强力一斩，造成150%攻击力伤害',
    qiCost: 10,
    dmgMult: 1.5,
    healPct: 0,
    critBuff: 0,
    shieldPct: 0,
    unlockLayer: 1,
  },
  heal: {
    id: 'heal',
    name: '回春术',
    icon: '💚',
    desc: '回复30%最大生命值',
    qiCost: 15,
    dmgMult: 0,
    healPct: 0.3,
    critBuff: 0,
    shieldPct: 0,
    unlockLayer: 3,
  },
  crit: {
    id: 'crit',
    name: '会心一击',
    icon: '🎯',
    desc: '提升25%暴击率，持续3回合',
    qiCost: 12,
    dmgMult: 0,
    healPct: 0,
    critBuff: 0.25,
    shieldPct: 0,
    unlockLayer: 5,
  },
  fireball: {
    id: 'fireball',
    name: '烈焰弹',
    icon: '🔥',
    desc: '发射烈焰弹，造成200%攻击力伤害',
    qiCost: 20,
    dmgMult: 2.0,
    healPct: 0,
    critBuff: 0,
    shieldPct: 0,
    unlockLayer: 8,
  },
  shield: {
    id: 'shield',
    name: '金刚护体',
    icon: '🛡️',
    desc: '获得相当于40%最大生命值的护盾',
    qiCost: 18,
    dmgMult: 0,
    healPct: 0,
    critBuff: 0,
    shieldPct: 0.4,
    unlockLayer: 12,
  },
  thunder: {
    id: 'thunder',
    name: '天雷引',
    icon: '⚡',
    desc: '召唤天雷轰击敌人，造成300%攻击力伤害',
    qiCost: 30,
    dmgMult: 3.0,
    healPct: 0,
    critBuff: 0,
    shieldPct: 0,
    unlockLayer: 15,
  },
};

// ==================== 构筑选择 ====================
// docs/01 §3.1.3 + §2.2：四类共 24 项（攻击 8 / 防御 5 / 掉落 6 / 淬炼 5），
// 只影响当日（refreshDaily 时清零），界面为三选一并带推荐标记。
// 名称来源：docs/01 §3.1.3 示例与 docs/09 §4.7；其余为补足 24 项的新增文案（待确认）。
export const CONSTRUCTION_CHOICES = [
  // 攻击类（8）
  { id: 'swordChain',    name: '剑气连斩', icon: '⚔️', desc: '攻击力+10%',        category: 'attack',  effectField: 'atkBonus',    effectValue: 0.10, maxCap: 1.0 },
  { id: 'fireSpread',    name: '火雨扩散', icon: '🔥', desc: '火系伤害+10%',      category: 'attack',  effectField: 'fireBonus',   effectValue: 0.10, maxCap: 1.0 },
  { id: 'piercingArrow', name: '穿透箭',   icon: '🏹', desc: '暴击率+5%',         category: 'attack',  effectField: 'critBonus',   effectValue: 0.05, maxCap: 0.5 },
  { id: 'chaosSlash',    name: '混沌斩',   icon: '🌀', desc: '暴击伤害+15%',      category: 'attack',  effectField: 'critDmgBonus', effectValue: 0.15, maxCap: 1.5 },
  { id: 'thunderSpin',   name: '雷霆回旋', icon: '⚡', desc: '攻击力+8%',         category: 'attack',  effectField: 'atkBonus',    effectValue: 0.08, maxCap: 1.0 },
  { id: 'skySplitter',   name: '裂空斩',   icon: '🗡️', desc: '暴击伤害+10%',      category: 'attack',  effectField: 'critDmgBonus', effectValue: 0.10, maxCap: 1.5 },
  { id: 'bloodFury',     name: '嗜血狂攻', icon: '🩸', desc: '生命偷取+3%',       category: 'attack',  effectField: 'lifeSteal',   effectValue: 0.03, maxCap: 0.3 },
  { id: 'galeCombo',     name: '疾风连击', icon: '🌪️', desc: '攻击力+6%',         category: 'attack',  effectField: 'atkBonus',    effectValue: 0.06, maxCap: 1.0 },

  // 防御类（5）
  { id: 'ironShield',    name: '玄铁护盾', icon: '🛡️', desc: '受到伤害减少5%',    category: 'defense', effectField: 'dmgReduce',   effectValue: 0.05, maxCap: 0.5 },
  { id: 'lifeDrain',     name: '生命汲取', icon: '💚', desc: '每回合回复3%生命',  category: 'defense', effectField: 'hpRegen',     effectValue: 0.03, maxCap: 0.3 },
  { id: 'thornArmor',    name: '荆棘之甲', icon: '🌵', desc: '反弹5%受到的伤害',  category: 'defense', effectField: 'thornsDmg',   effectValue: 0.05, maxCap: 0.5 },
  { id: 'stoneBody',     name: '磐石之躯', icon: '🪨', desc: '受到伤害减少4%',    category: 'defense', effectField: 'dmgReduce',   effectValue: 0.04, maxCap: 0.5 },
  { id: 'everSpring',    name: '生生不息', icon: '🌿', desc: '每回合回复2%生命',  category: 'defense', effectField: 'hpRegen',     effectValue: 0.02, maxCap: 0.3 },

  // 掉落类（6）
  { id: 'blueBias',      name: '蓝装倾向', icon: '💙', desc: '高品质掉落率+5%',  category: 'loot',    effectField: 'qualityBonus', effectValue: 0.05, maxCap: 0.5 },
  { id: 'purpleBias',    name: '紫装倾向', icon: '💜', desc: '高品质掉落率+8%',  category: 'loot',    effectField: 'qualityBonus', effectValue: 0.08, maxCap: 0.5 },
  { id: 'materialBias',  name: '材料倾向', icon: '🔮', desc: '掉落率+8%',        category: 'loot',    effectField: 'lootBonus',   effectValue: 0.08, maxCap: 0.8 },
  { id: 'bossExtra',     name: 'BOSS额外掉落', icon: '👹', desc: '掉落率+10%',     category: 'loot',    effectField: 'lootBonus',   effectValue: 0.10, maxCap: 0.8 },
  { id: 'treasureSense', name: '寻宝直觉', icon: '🔍', desc: '掉落率+5%',        category: 'loot',    effectField: 'lootBonus',   effectValue: 0.05, maxCap: 0.8 },
  { id: 'goldPot',       name: '聚宝盆',   icon: '💰', desc: '金币获取+15%',      category: 'loot',    effectField: 'goldBonus',   effectValue: 0.15, maxCap: 1.5 },

  // 淬炼类（5）
  { id: 'blessingSpark', name: '祝福火花', icon: '✨', desc: '淬炼失败保护+10%',  category: 'refine',  effectField: 'refineSave',  effectValue: 0.10, maxCap: 1.0 },
  { id: 'failRefund',    name: '失败返还', icon: '🔁', desc: '淬炼失败保护+8%',   category: 'refine',  effectField: 'refineSave',  effectValue: 0.08, maxCap: 1.0 },
  { id: 'luckyWarmup',   name: '幸运预热', icon: '🍀', desc: '高品质掉落率+3%',  category: 'refine',  effectField: 'qualityBonus', effectValue: 0.03, maxCap: 0.5 },
  { id: 'smithBless',    name: '匠神庇佑', icon: '🔨', desc: '淬炼失败保护+10%',  category: 'refine',  effectField: 'refineSave',  effectValue: 0.10, maxCap: 1.0 },
  { id: 'flameHeart',    name: '烈焰之心', icon: '🔥', desc: '火系伤害+10%',      category: 'refine',  effectField: 'fireBonus',   effectValue: 0.10, maxCap: 1.0 },
];

// ==================== 职业初始属性与成长（权威源：docs/02 §4.2 / §4.3） ====================
// attrs: 五维初始值；hp/qi: 初始生命/初始真气；points: 每级属性点（分配界面未实现）
// growth: 每级自动成长（与 §4.3 表一致）
export const CLASS_BASE = {
  sword: {
    name: '剑修', icon: '⚔️',
    attrs: { str: 25, int: 8, agi: 10, vit: 18, spi: 12 },
    hp: 360, qi: 120, points: 5,
    growth: { str: 2.0, int: 0.3, agi: 0.5, vit: 1.8, spi: 1.0, hp: 36, qi: 10 },
  },
  mage: {
    name: '魔修', icon: '🔮',
    attrs: { str: 10, int: 26, agi: 12, vit: 12, spi: 15 },
    hp: 240, qi: 150, points: 5,
    growth: { str: 0.5, int: 2.2, agi: 0.8, vit: 1.2, spi: 1.5, hp: 24, qi: 15 },
  },
  archer: {
    name: '弓修', icon: '🏹',
    attrs: { str: 12, int: 10, agi: 25, vit: 15, spi: 14 },
    hp: 300, qi: 140, points: 5,
    growth: { str: 0.8, int: 0.5, agi: 2.0, vit: 1.5, spi: 1.2, hp: 30, qi: 12 },
  },
  hybrid: {
    name: '魔剑仙', icon: '⚡',
    attrs: { str: 20, int: 20, agi: 20, vit: 20, spi: 20 },
    hp: 300, qi: 150, points: 7,
    growth: { str: 1.5, int: 1.5, agi: 1.5, vit: 1.5, spi: 1.5, hp: 30, qi: 15 },
  },
};

// ==================== 宠物（守护灵）系统 ====================
// 数值与效果来源：docs/02 §9.1；获取方式按 2026-12-28 用户裁定就近映射到现有系统（映射待确认）。
// source: achievement:<id> / daily:<id> / dungeon:<id> / boss / shop / rebirth:<n>；null 表示暂不投放。
export const PETS = [
  { id: 'pet_black_crystal', name: '黑晶魔灵', icon: '👾', quality: 'blue',   effects: { atkPct: 0.05 },                              desc: '攻击力+5%',                              source: 'achievement:ach_first_kill' },
  { id: 'pet_holy_wing',     name: '圣翼之灵', icon: '🕊️', quality: 'blue',   effects: { dmgReduce: 0.05 },                           desc: '所受伤害-5%',                             source: 'achievement:ach_kill_100' },
  { id: 'pet_thunder_beast', name: '雷角兽',   icon: '🐂', quality: 'purple', effects: { dmgPct: 0.05, qiRegenPct: 0.10 },             desc: '伤害+5%，真气恢复+10%',                   source: 'dungeon:dungeon_exp' },
  { id: 'pet_frost_dragon',  name: '极寒龙魂', icon: '🐉', quality: 'purple', effects: { slowChance: 0.10, slowMult: 0.7, slowTurns: 3 }, desc: '攻击10%概率减速敌人（敌人伤害-30%，3回合）', source: 'dungeon:dungeon_material' },
  { id: 'pet_shadow_soul',   name: '暗影之魂', icon: '👤', quality: 'orange', effects: { comboCap: 5, dropQualityFloor: 1 },           desc: '连击上限+5，掉落品质下限+1档',            source: 'shop' },
  { id: 'pet_flame_spirit',  name: '烈焰战灵', icon: '🔥', quality: 'orange', effects: { atkPct: 0.12, critPct: 0.05 },                desc: '物攻+12%，会心率+5%',                     source: 'boss' },
  { id: 'pet_chaos_demon',   name: '混沌魔灵', icon: '🌀', quality: 'gold',   effects: { allAttrPct: 0.10, rareDropPct: 0.15 },      desc: '全属性+10%，稀有道具掉率+15%',             source: null },
];

// ==================== 翅膀系统 ====================
// 属性来源：docs/02 §8.2；名称来源：§8.1（按职业区分）；进阶消耗：§8.3。
// 砍伐效率（chopEff）在本作按"产出效率"落地：金币与经验产出 +X%（口径待确认）。
export const WING_TIERS = [
  { tier: 1, quality: 'blue',   dmgReduce: 0.05, dmgPct: 0.03, chopEff: 0.03, critPct: 0,    hp: 500 },
  { tier: 2, quality: 'purple', dmgReduce: 0.10, dmgPct: 0.06, chopEff: 0.05, critPct: 0.03, hp: 1200 },
  { tier: 3, quality: 'orange', dmgReduce: 0.15, dmgPct: 0.10, chopEff: 0.08, critPct: 0.05, hp: 2500 },
  { tier: 4, quality: 'orange', dmgReduce: 0.22, dmgPct: 0.15, chopEff: 0.12, critPct: 0.08, hp: 5000 },
];

export const WING_NAMES = {
  sword:  ['玄铁之翼', '龙鳞翼', '龙魂圣翼', '不灭战翼'],
  mage:   ['灵风之翼', '暗晶翼', '混沌魔翼', '深渊魔翼'],
  archer: ['灵巧之翼', '风之翼', '箭灵圣翼', '苍穹之翼'],
  hybrid: ['双相轻翼', '混元翼', '双生之翼', '混沌双生翼'],
};

// 进阶：消耗灵韵之羽（wingFeathers）+ 金币；三→四阶失败不降阶，祝福值 +20，满 100 必成
export const WING_UPGRADES = [
  { from: 1, to: 2, feathers: 50,  gold: 50000,  rate: 1.0, blessingPerFail: 0 },
  { from: 2, to: 3, feathers: 120, gold: 150000, rate: 0.8, blessingPerFail: 0 },
  { from: 3, to: 4, feathers: 300, gold: 500000, rate: 0.5, blessingPerFail: 20 },
];
export const WING_BLESSING_MAX = 100;
// 一阶翅膀获取（文档未定义一阶获取方式，按 2026-12-28 用户裁定映射为灵韵之羽 + 金币，待确认）
export const WING_ACQUIRE = { from: 0, to: 1, feathers: 20, gold: 5000, rate: 1.0, blessingPerFail: 0 };

// ==================== 坐骑系统 ====================
// 数值与效果来源：docs/02 §10.1；获取方式按用户裁定就近映射（映射待确认）。
export const MOUNTS = [
  { id: 'mount_unicorn',       name: '独角兽',   icon: '🦄', quality: 'blue',   effects: { offlineRate: 0.05 },                        desc: '离线收益+5%',                              source: 'rebirth:1' },
  { id: 'mount_ghost_horse',   name: '鬼马',     icon: '🐎', quality: 'purple', effects: { dungeonExtra: 1, offlineEquipDrop: 0.05 }, desc: '每日额外+1副本次数，离线装备掉落+5%',      source: 'shop' },
  { id: 'mount_fire_qilin',    name: '玄火麒麟', icon: '🦁', quality: 'orange', effects: { chopEff: 0.08, qiCostReduce: 0.10 },        desc: '产出效率+8%，真气消耗-10%',                source: 'boss' },
  { id: 'mount_nether_wolf',   name: '幽冥战狼', icon: '🐺', quality: 'orange', effects: { critDmgPct: 0.20, comboBuffer: 1 },         desc: '会心伤害+20%，连击缓冲+1秒',               source: 'boss' },
  { id: 'mount_thunder_qilin', name: '天雷麒麟', icon: '⚡', quality: 'gold',   effects: { chopEff: 0.12, allAttrPct: 0.05 },         desc: '产出效率+12%，全属性+5%',                  source: null },
];

// ==================== 世界BOSS ====================
export const WORLD_BOSSES = [
  { id: 'boss_1', name: '骷髅王',     icon: '💀', level: 120, hp: 50000,    atk: 200,  def: 80,  element: 'dark',  rewards: { gold: 5000,   exp: 2000,  dropQuality: 'purple' } },
  { id: 'boss_2', name: '冰霜巨龙',   icon: '🐉', level: 220, hp: 150000,   atk: 400,  def: 150, element: 'ice',   rewards: { gold: 15000,  exp: 6000,  dropQuality: 'purple' } },
  { id: 'boss_3', name: '炎魔领主',   icon: '👹', level: 320, hp: 400000,   atk: 700,  def: 250, element: 'fire',  rewards: { gold: 40000,  exp: 15000, dropQuality: 'orange' } },
  { id: 'boss_4', name: '深渊魔王',   icon: '😈', level: 420, hp: 1000000,  atk: 1200, def: 400, element: 'dark',  rewards: { gold: 100000, exp: 40000, dropQuality: 'orange' } },
  { id: 'boss_5', name: '天帝',       icon: '👑', level: 520, hp: 3000000,  atk: 2500, def: 800, element: 'holy',  rewards: { gold: 300000, exp: 100000, dropQuality: 'orange' } },
];

// ==================== 熔炉阶段 BOSS ====================
// docs/01 §3.1.2：每 10 层一个阶段，阶段末配置 BOSS。
// 名称为新增文案（文档未定义阶段 BOSS 名称，待确认）；血量/攻击倍率见 constants.FORGE。
export const STAGE_BOSSES = [
  { id: 'stage_boss_1', stage: 1, layer: 10, name: '熔岩巨像', icon: '🗿', element: 'fire', desc: '第一阶段镇守者' },
  { id: 'stage_boss_2', stage: 2, layer: 20, name: '寒霜督军', icon: '🥶', element: 'ice',  desc: '第二阶段镇守者' },
  { id: 'stage_boss_3', stage: 3, layer: 30, name: '熔炉之主', icon: '👑', element: 'dark', desc: '第三阶段镇守者' },
];

// ==================== 每日副本 ====================
// 次数口径：docs/10 D14；drops 为宠物掉落（获取方式映射，待确认）
export const DUNGEONS = [
  { id: 'dungeon_gold',     name: '金币秘境',   icon: '💰', desc: '大量金币掉落',           level: 10,  dailyLimit: 3, rewards: { gold: 2000 } },
  { id: 'dungeon_exp',      name: '经验试炼',   icon: '📈', desc: '海量经验值',             level: 10,  dailyLimit: 3, rewards: { exp: 1000 }, drops: [{ type: 'pet', id: 'pet_thunder_beast', chance: 0.15 }] },
  { id: 'dungeon_material', name: '材料深渊',   icon: '🔮', desc: '淬炼石、元素石与灵韵之羽', level: 30,  dailyLimit: 2, rewards: { refineStones: 5, elementStones: 3, wingFeathers: 5 }, drops: [{ type: 'pet', id: 'pet_frost_dragon', chance: 0.15 }] },
  { id: 'dungeon_equip',    name: '装备秘藏',   icon: '⚔️', desc: '高品质装备掉落',         level: 50,  dailyLimit: 1, rewards: { minQuality: 'blue' } },
];

// ==================== 成就系统 ====================
// rewards 支持：gold / jade / refineStones / wingFeathers / tribulationPills / pet / mount
export const ACHIEVEMENTS = [
  { id: 'ach_first_kill',   name: '初出茅庐',   icon: '⚔️', desc: '击杀第一只怪物',     condition: { type: 'kills', value: 1 },      rewards: { gold: 100, pet: 'pet_black_crystal' } },
  { id: 'ach_kill_100',     name: '百人斩',     icon: '💀', desc: '累计击杀100只怪物',  condition: { type: 'kills', value: 100 },    rewards: { gold: 1000, jade: 10, pet: 'pet_holy_wing' } },
  { id: 'ach_kill_1000',    name: '千人斩',     icon: '🗡️', desc: '累计击杀1000只怪物', condition: { type: 'kills', value: 1000 },   rewards: { gold: 5000, jade: 50 } },
  { id: 'ach_level_30',     name: '小有所成',   icon: '📈', desc: '达到30级',           condition: { type: 'level', value: 30 },     rewards: { gold: 2000, jade: 20 } },
  { id: 'ach_level_80',     name: '一方强者',   icon: '💪', desc: '达到80级',           condition: { type: 'level', value: 80 },     rewards: { gold: 10000, jade: 100 } },
  { id: 'ach_orange_equip', name: '仙品入手',   icon: '✨', desc: '获得第一件橙色装备', condition: { type: 'orangeEquip', value: 1 }, rewards: { gold: 3000, jade: 30 } },
  { id: 'ach_forge_10',     name: '熔炉探索者', icon: '🔥', desc: '熔炉推进到第10层',   condition: { type: 'forgeLayer', value: 10 }, rewards: { gold: 5000, refineStones: 10 } },
  { id: 'ach_forge_30',     name: '熔炉征服者', icon: '🏆', desc: '通关熔炉第30层阶段BOSS', condition: { type: 'forgeLayer', value: 31 }, rewards: { gold: 20000, jade: 200, tribulationPills: 3 } },
  { id: 'ach_boss_first',   name: '屠龙勇士',   icon: '🐉', desc: '首次击杀世界BOSS',   condition: { type: 'bossKill', value: 1 },   rewards: { gold: 10000, jade: 100, wingFeathers: 5 } },
  { id: 'ach_rebirth_1',    name: '筑基重生',   icon: '🔄', desc: '完成第一次转生',     condition: { type: 'rebirth', value: 1 },    rewards: { gold: 20000, jade: 150 } },
];

// ==================== 每日任务 ====================
export const DAILY_QUESTS = [
  { id: 'daily_kill',       name: '清剿怪物',   icon: '⚔️', desc: '击杀20只怪物',           condition: { type: 'kills', value: 20 },    rewards: { gold: 500, exp: 200 } },
  { id: 'daily_forge',      name: '熔炉探索',   icon: '🔥', desc: '推进熔炉3层',            condition: { type: 'forgeAdv', value: 3 },  rewards: { gold: 300, refineStones: 2 } },
  { id: 'daily_equip',      name: '装备收集',   icon: '🛡️', desc: '获得3件装备',            condition: { type: 'equipDrop', value: 3 }, rewards: { gold: 400, exp: 150 } },
  { id: 'daily_refine',     name: '淬炼大师',   icon: '🔨', desc: '淬炼装备2次',            condition: { type: 'refine', value: 2 },    rewards: { gold: 300, refineStones: 3 } },
  { id: 'daily_dungeon',    name: '副本挑战',   icon: '🏰', desc: '通关任意副本1次',        condition: { type: 'dungeon', value: 1 },   rewards: { gold: 600, exp: 300, jade: 5 } },
  { id: 'daily_boss',       name: '挑战强者',   icon: '👹', desc: '挑战世界BOSS 1次',       condition: { type: 'bossTry', value: 1 },   rewards: { gold: 800, wingFeathers: 3 } },
];

// ==================== 道具与材料 ====================
// 消耗品独立存放（不进背包，避免与装备槽位白名单冲突）
export const CONSUMABLES = {
  shop_hp_potion:    { name: '生命药水', icon: '🧪', desc: '回复50%最大生命值',       use: { hpPct: 0.5 } },
  shop_qi_potion:    { name: '灵气药水', icon: '💧', desc: '回复50点灵气',            use: { qi: 50 } },
  shop_lucky_charm:  { name: '幸运符',   icon: '🍀', desc: '下次掉落必定提升一个品质', use: { luckyNext: true } },
  shop_exp_scroll:   { name: '经验卷轴', icon: '📜', desc: '立即获得500经验',         use: { exp: 500 } },
  shop_revive_token: { name: '复活令',   icon: '💫', desc: '战斗失败时不损失进度',     use: { revive: true } },
  shop_gold_bag:     { name: '钱袋',     icon: '💰', desc: '获得2000金币',            use: { gold: 2000 } },
};

export const MATERIALS = {
  refineStones:     { name: '淬炼石',         icon: '💎' },
  elementStones:    { name: '元素石',         icon: '🔮' },
  soulStoneShards:  { name: '灵魂淬炼石碎片', icon: '🔷' },
  soulStones:       { name: '灵魂淬炼石',     icon: '💠' },
  skyStoneShards:   { name: '天淬晶石碎片',   icon: '🔶' },
  skyStones:        { name: '天淬晶石',       icon: '🔸' },
  lingyunShards:    { name: '灵韵石碎片',     icon: '🟣' },
  lingyunStones:    { name: '灵韵石',         icon: '🟪' },
  wingFeathers:     { name: '灵韵之羽',       icon: '🪶' },
  tribulationPills: { name: '渡劫丹',         icon: '💊' },
};

// 分解权威表（docs/02 §7.9）；EquipScene / LootScene 必须共用本表
export const DECOMPOSE_TABLE = {
  white:  { refineStones: 1 },
  green:  { refineStones: 3 },
  blue:   { refineStones: 6, soulStoneShards: 1 },
  purple: { soulStones: 2, skyStoneShards: 1 },
  orange: { skyStones: 1, lingyunShards: 2, refundChance: 0.05, refundRatio: 0.2 },
};
// 分解 +7 以上装备时，30% 概率返还部分淬炼消耗材料（docs/02 §7.9）
export const DECOMPOSE_HIGH_REFINE = { minRefine: 7, refundChance: 0.3, refundRatio: 0.5 };
// 灵韵石碎片合成：10 个碎片 = 1 个灵韵石
export const LINGYUN_SHARDS_PER_STONE = 10;

// ==================== 转生系统 ====================
// 来源：docs/02 §6.1 / §6.2 / §6.3。
// 门槛口径：2026-12-28 用户裁定——原"150/300/450/600 级"与经验曲线（100×1.15^(L-1)）数学上不可达
// （到 150 级需约 1e11 经验），改为「熔炉层数 + 全套装备淬炼/品质 + 渡劫丹」。
// 首版熔炉封顶 30 层，因此层数门槛统一为 30（通关第 30 层阶段 BOSS），四转靠装备与渡劫丹区分。
export const REBIRTH_BASE = { name: '凡人', comboCap: 10, expMult: 1.0 };
export const REBIRTH_STAGES = [
  { rebirth: 1, name: '筑基重生', forgeLayer: 30, equipRefine: 10, equipQuality: 'purple', pills: 3,  points: 100,  comboCap: 20, expMult: 1.2, rate: 0.95 },
  { rebirth: 2, name: '金丹大成', forgeLayer: 30, equipRefine: 12, equipQuality: 'purple', pills: 6,  points: 250,  comboCap: 35, expMult: 1.5, rate: 0.85 },
  { rebirth: 3, name: '元婴飞升', forgeLayer: 30, equipRefine: 13, equipQuality: 'orange', pills: 12, points: 500,  comboCap: 50, expMult: 2.0, rate: 0.70 },
  { rebirth: 4, name: '化神圆满', forgeLayer: 30, equipRefine: 15, equipQuality: 'orange', pills: 24, points: 1000, comboCap: 80, expMult: 3.0, rate: 0.50 },
];
// 连击硬上限（docs/02 §6.1）
export const COMBO_HARD_CAP = 100;
export const EQUIP_SLOTS = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];

// ==================== 装备词条流派（docs/01 §3.1.3.1，P0 四流派） ====================
// 激活条件：装备词条 / 套装效果 / 当日构筑三类来源中，至少 2 类命中该流派。
export const BUILD_TAGS = [
  { id: 'crit',   name: '暴击流', icon: '🎯', desc: '会心率、会心伤害',     affixKeys: ['crit', 'critDmg'],       setKeys: ['critPct', 'critDmgPct'],           buildFields: ['critBonus', 'critDmgBonus'] },
  { id: 'leech',  name: '吸血流', icon: '🩸', desc: '生命汲取、击杀回复',   affixKeys: ['lifeSteal'],               setKeys: ['lifeSteal'],                       buildFields: ['lifeSteal', 'hpRegen'] },
  { id: 'fire',   name: '火雨流', icon: '🔥', desc: '火系扩散、范围伤害',   affixKeys: ['fireDmg', 'allDmg'],      setKeys: ['elemDmgPct'],                      buildFields: ['fireBonus'] },
  { id: 'thorns', name: '反伤流', icon: '🛡️', desc: '减伤、反击、护盾',     affixKeys: ['thorns', 'dmgReduce'],    setKeys: ['dmgReduce', 'thornsChance'],       buildFields: ['dmgReduce', 'thornsDmg'] },
];

// ==================== 商店物品 ====================
// category: consumable（进 consumables 计数）/ material（进对应材料字段）/ pet / mount
export const SHOP_ITEMS = [
  { id: 'shop_hp_potion',     name: '生命药水',   icon: '🧪', desc: '回复50%最大生命值',         price: 100,  currency: 'gold', category: 'consumable' },
  { id: 'shop_qi_potion',     name: '灵气药水',   icon: '💧', desc: '回复50点灵气',              price: 80,   currency: 'gold', category: 'consumable' },
  { id: 'shop_refine_stone',  name: '淬炼石',     icon: '💎', desc: '用于装备淬炼（每日限购3个）', price: 1000, currency: 'gold', category: 'material', grant: 'refineStones', dailyLimit: 3 },
  { id: 'shop_element_stone', name: '元素石',     icon: '🔮', desc: '用于切换元素',              price: 300,  currency: 'gold', category: 'material', grant: 'elementStones' },
  { id: 'shop_wing_feather',  name: '灵韵之羽',   icon: '🪶', desc: '用于翅膀进阶',              price: 500,  currency: 'gold', category: 'material', grant: 'wingFeathers' },
  { id: 'shop_lucky_charm',   name: '幸运符',     icon: '🍀', desc: '下次掉落必定提升一个品质',   price: 50,   currency: 'jade', category: 'consumable' },
  { id: 'shop_exp_scroll',    name: '经验卷轴',   icon: '📜', desc: '立即获得500经验',           price: 30,   currency: 'jade', category: 'consumable' },
  { id: 'shop_revive_token',  name: '复活令',     icon: '💫', desc: '战斗失败时不损失进度',       price: 80,   currency: 'jade', category: 'consumable' },
  { id: 'shop_gold_bag',      name: '钱袋',       icon: '💰', desc: '获得2000金币',              price: 20,   currency: 'jade', category: 'consumable' },
  { id: 'shop_tribulation',   name: '渡劫丹',     icon: '💊', desc: '转生渡劫材料',              price: 200,  currency: 'jade', category: 'material', grant: 'tribulationPills' },
  { id: 'shop_pet_shadow',    name: '暗影之魂',   icon: '👤', desc: '宠物：连击上限+5，掉落品质下限+1档', price: 800, currency: 'jade', category: 'pet', grant: 'pet_shadow_soul' },
  { id: 'shop_mount_ghost',   name: '鬼马',       icon: '🐎', desc: '坐骑：每日额外+1副本次数',  price: 600,  currency: 'jade', category: 'mount', grant: 'mount_ghost_horse' },
];

// ==================== 卓越词条池（docs/02 §7.2 灵韵词条） ====================
// 掉落时由 loot.js 按 EXCELLENT.DROP_RATES（constants.js）判定是否生成卓越装备，
// 再从本池随机抽取 1~N 条，实例内以结构化词条 { key, value } 写入 affixes。
export const EXCELLENT_AFFIX_POOL = [
  { key: 'critStrike',       name: '会心一击',   min: 5,  max: 15 },
  { key: 'luckyPower',       name: '幸运之力',   min: 20, max: 50 },
  { key: 'armorPen',         name: '破甲',       min: 10, max: 30 },
  { key: 'lifeDrain',        name: '生命汲取',   min: 5,  max: 15 },
  { key: 'qiCostReduce',     name: '真气回环',   min: 10, max: 25 },
  { key: 'goldBonus',        name: '铜臭',       min: 15, max: 40 },
  { key: 'expBonus',         name: '洞察',       min: 10, max: 25 },
  { key: 'attackSpeed',      name: '迅捷',       min: 5,  max: 15 },
  { key: 'defPct',           name: '铁壁',       min: 10, max: 25 },
  { key: 'mdefPct',          name: '魔御',       min: 10, max: 25 },
  { key: 'hpPct',            name: '不灭',       min: 10, max: 25 },
  { key: 'rebirthDmgReduce', name: '转生·护体',  min: 5,  max: 15 },
  { key: 'elemDmgPct',       name: '元素·附魔',  min: 8,  max: 20 },
];

// ==================== 词条元数据（界面展示用） ====================
// name：中文名；unit：单位；format：显示格式模板（{value}/{unit} 占位）
export const AFFIX_META = {
  atk:        { name: '物攻',         unit: '',  format: '{name} +{value}{unit}' },
  matk:       { name: '魔攻',         unit: '',  format: '{name} +{value}{unit}' },
  def:        { name: '物防',         unit: '',  format: '{name} +{value}{unit}' },
  mdef:       { name: '魔防',         unit: '',  format: '{name} +{value}{unit}' },
  hp:         { name: '生命',         unit: '',  format: '{name} +{value}{unit}' },
  crit:       { name: '会心率',       unit: '%', format: '{name} +{value}{unit}' },
  critDmg:    { name: '会心伤害',     unit: '%', format: '{name} +{value}{unit}' },
  dmgReduce:  { name: '减伤',         unit: '%', format: '{name} +{value}{unit}' },
  lifeSteal:  { name: '生命偷取',     unit: '%', format: '{name} +{value}{unit}' },
  thorns:     { name: '反伤',         unit: '%', format: '{name} +{value}{unit}' },
  qiRegen:    { name: '真气恢复',     unit: '',  format: '{name} +{value}{unit}' },
  fireDmg:    { name: '火系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  iceDmg:     { name: '冰系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  thunderDmg: { name: '雷系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  windDmg:    { name: '风系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  darkDmg:    { name: '暗系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  holyDmg:    { name: '光系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  earthDmg:   { name: '土系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  waterDmg:   { name: '水系伤害',     unit: '%', format: '{name} +{value}{unit}' },
  allDmg:     { name: '全元素伤害',   unit: '%', format: '{name} +{value}{unit}' },
  fireRes:    { name: '火系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  iceRes:     { name: '冰系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  thunderRes: { name: '雷系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  windRes:    { name: '风系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  darkRes:    { name: '暗系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  holyRes:    { name: '光系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  earthRes:   { name: '土系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  waterRes:   { name: '水系抗性',     unit: '%', format: '{name} +{value}{unit}' },
  // 卓越词条（灵韵词条）
  critStrike:       { name: '会心一击',     unit: '%', format: '{name} +{value}{unit}' },
  luckyPower:       { name: '幸运之力',     unit: '%', format: '{name} +{value}{unit}' },
  armorPen:         { name: '破甲',         unit: '%', format: '{name} +{value}{unit}' },
  lifeDrain:        { name: '生命汲取',     unit: '%', format: '{name} +{value}{unit}' },
  qiCostReduce:     { name: '真气回环',     unit: '%', format: '{name} -{value}{unit}' },
  goldBonus:        { name: '铜臭',         unit: '%', format: '{name} +{value}{unit}' },
  expBonus:         { name: '洞察',         unit: '%', format: '{name} +{value}{unit}' },
  attackSpeed:      { name: '迅捷',         unit: '%', format: '{name} +{value}{unit}' },
  defPct:           { name: '铁壁',         unit: '%', format: '{name} +{value}{unit}' },
  mdefPct:          { name: '魔御',         unit: '%', format: '{name} +{value}{unit}' },
  hpPct:            { name: '不灭',         unit: '%', format: '{name} +{value}{unit}' },
  rebirthDmgReduce: { name: '转生·护体',    unit: '%', format: '{name} -{value}{unit}' },
  elemDmgPct:       { name: '元素·附魔',    unit: '%', format: '{name} +{value}{unit}' },
};

// 兼容旧引用：词条 key → 中文名
export const AFFIX_LABELS = Object.fromEntries(
  Object.entries(AFFIX_META).map(([key, meta]) => [key, meta.name])
);

/**
 * 把词条转成中文展示文本；支持字符串 'atk+5' 与结构化 { key, value }。
 * 无法解析时原样返回（对象返回 key+value 兜底）。
 */
export function formatAffix(affix) {
  const isObject = !!affix && typeof affix === 'object';
  let key;
  let value;
  if (isObject) {
    key = affix.key;
    value = Number(affix.value ?? affix.val);
  } else {
    const m = /^([a-zA-Z]+)\+(\d+(?:\.\d+)?)$/.exec(String(affix).trim());
    if (!m) return String(affix);
    key = m[1];
    value = parseFloat(m[2]);
  }
  if (!Number.isFinite(value)) return isObject ? `${key}+${affix.value}` : String(affix);
  const meta = AFFIX_META[key];
  if (!meta) return isObject ? `${key}+${value}` : String(affix);
  return meta.format
    .replace('{name}', meta.name)
    .replace('{value}', String(value))
    .replace('{unit}', meta.unit || '');
}

// ==================== 四职业列表（docs/10 D7：首发只有四职业） ====================
export const CLASS_LIST = Object.entries(CLASS_BASE).map(([id, cfg]) => ({
  id,
  name: cfg.name,
  icon: cfg.icon,
}));
