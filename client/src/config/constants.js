/**
 * 游戏常量定义
 */

// 画布尺寸（竖屏，适配手机）
export const SCREEN_W = 750;
export const SCREEN_H = 1334;

// 颜色主题
export const COLORS = {
  BG_DARK: 0x0a0a1a,
  BG_CARD: 0x151530,
  BG_PANEL: 0x1a1a3a,
  GOLD: 0xffc832,
  GOLD_DIM: 0x997a1e,
  WHITE: 0xffffff,
  GRAY: 0x888888,
  RED: 0xff4444,
  GREEN: 0x44ff88,
  BLUE: 0x4488ff,
  PURPLE: 0xaa44ff,
  ORANGE: 0xff8844,
  CYAN: 0x44ffff,

  // 品质颜色
  QUALITY_WHITE: 0xcccccc,
  QUALITY_GREEN: 0x44cc44,
  QUALITY_BLUE: 0x4488ff,
  QUALITY_PURPLE: 0xaa44ff,
  QUALITY_ORANGE: 0xff8800,
};

// 品质映射（命名与文档 §7.2 颜色口径一致；不新增"金"档，金品质不参与装备掉落）
export const QUALITY = {
  white: { label: '白品', color: COLORS.QUALITY_WHITE, glow: 0x444444 },
  green: { label: '绿品', color: COLORS.QUALITY_GREEN, glow: 0x22aa22 },
  blue: { label: '蓝品', color: COLORS.QUALITY_BLUE, glow: 0x2244aa },
  purple: { label: '紫品', color: COLORS.QUALITY_PURPLE, glow: 0x6622aa },
  orange: { label: '橙品', color: COLORS.QUALITY_ORANGE, glow: 0xaa6600 },
};

// 装备槽位
export const SLOT_LABELS = {
  weapon: '武器',
  armor: '铠甲',
  helmet: '头盔',
  gloves: '手套',
  boots: '靴子',
  leggings: '护腿',
  ring: '戒指',
  necklace: '项链',
};

// 战斗常量
export const COMBAT = {
  MAX_TURNS: 20,
  BASE_CRIT_RATE: 0.15,
  // 文档 docs/game-design-balance.md §4：暴击伤害 = 基础伤害 × (1.5 + 暴击伤害加成)
  CRIT_DMG_MULT: 1.5,
  PLAYER_DMG_VAR: [0.8, 1.2],
  MONSTER_DMG_VAR: [0.6, 1.0],
  // 减伤公式：1 - def / (def + DEF_K)
  DEF_K: 1000,
  // 元素克制系数（文档 docs/02-角色装备与养成系统.md §11.2：强克 ×1.3 / 弱势 ×0.7）
  ELEMENT_STRONG_MULT: 1.3,
  ELEMENT_WEAK_MULT: 0.7,
  WIN_HP_RECOVER: 0.5,
  LOSE_HP_RECOVER: 0.3,
  // 失败后生命下限（占最大生命比例）：避免"越输越打不过"的死亡螺旋
  LOSE_HP_FLOOR: 0.5,
  // 非战斗状态每秒恢复最大生命的 1%（文档未定义自然回血，此为实现口径）
  HP_REGEN_RATE: 0.01,
  QI_COST: 5,
  QI_REFUND_WIN: 5,
  // 真气自然恢复（docs/02 §13.3：每秒恢复真气上限的 2%）
  QI_REGEN_RATE: 0.02,
};

// 属性收益（来源：docs/02-角色装备与养成系统.md §4.2「每点收益」）
export const ATTR = {
  ATK_PER_STR: 4.5,      // 力量：物攻 +4.5
  MATK_PER_INT: 4.5,     // 智力：魔攻 +4.5
  // 弓修混合伤害口径（2026-12-28 用户裁定，docs/02 §4.2 未给敏捷伤害收益）：
  // 弓修伤害 = (物攻 + 魔攻) / 2 + 敏捷 × 4.5
  ATK_PER_AGI: 4.5,
  CRIT_PER_AGI: 0.003,   // 敏捷：会心率 +0.3%
  PDEF_PER_VIT: 1,       // 体力：物防 +1
  MDEF_PER_VIT: 1,       // 体力：魔防 +1
  QI_REGEN_PER_SPI: 0.5, // 精神：真气恢复 +0.5/秒（展示用）
};

// 等级/经验曲线
export const GAME = {
  EXP_BASE: 100,
  EXP_GROWTH: 1.15,
};

// 离线收益（来源：docs/02-角色装备与养成系统.md §24.4）
export const OFFLINE = {
  RATE: 0.25,            // 基础离线效率 = 在线效率 × 25%
  MAX_HOURS: 8,          // 离线时长上限（月卡 24 小时，未实现）
  MIN_MINUTES: 5,        // 低于 5 分钟不结算
  // 无在线统计时的兜底基准（每小时），MVP 近似值
  GOLD_PER_HOUR_BASE: 50,
  EXP_PER_HOUR_BASE: 20,
};

// 掉落常量
// 品质权重来源：docs/02-角色装备与养成系统.md §7.2（白60% 绿20% 蓝10% 紫8% 橙2%，金不可掉落）
const QUALITY_WEIGHTS = { white: 0.60, green: 0.20, blue: 0.10, purple: 0.08, orange: 0.02 };

export const LOOT = {
  BASE_DROP_RATE: 0.3,
  LAYER_DROP_BONUS: 0.05,
  QUALITY_WEIGHTS,
  // 兼容旧字段名，与 QUALITY_WEIGHTS 指向同一份权重，避免出现两套口径
  QUALITY_RATES: QUALITY_WEIGHTS,
  // 保底按"战斗次数"计（不是掉落次数）
  PITY_PURPLE: 50,
  PITY_ORANGE: 200,
};

// 熔炉难度/奖励公式（来源：docs/game-design-balance.md §7）
export const FORGE = {
  // 怪物 HP 基数倍率：用于对齐文档"普通战斗 3-5 回合"节奏的实现口径（不改文档数值）
  // 2026-12-28 用户裁定：由 4 调为 2（无头模拟显示 4 会让多数玩家卡在 17-20 层）
  MONSTER_HP_TURN_BASE: 2,
  // 选怪映射：每 5 层换一只更强的怪，按层数递增不回头，超出后固定用最后一只
  MONSTER_LAYERS_PER_TIER: 5,
  // 奖励公式基数
  GOLD_BASE: 30,
  EXP_BASE: 20,
  // 首版层数上限（docs/01 §3.1.2：首版开放 1-30 层，每 10 层一个阶段，阶段末配置 BOSS）
  MAX_LAYER: 30,
  LAYERS_PER_STAGE: 10,
  // 阶段 BOSS 血量/攻击相对同层普通怪的倍率（阶段末 BOSS 战，docs/01 §3.1.2）
  // 数值由无头模拟校准：保证"正常养成 + 可回退刷层"能在 20 回合内通关
  STAGE_BOSS_HP_MULT: 1.6,
  STAGE_BOSS_ATK_MULT: 1.15,
};

// 背包与装备上限（与 server.js 的 MAX_INVENTORY / 槽位白名单保持一致）
export const INVENTORY = {
  MAX: 200,
};

// 构筑三选一（docs/01 §3.1.3：8 秒未选择自动选推荐项；新手前 3 次自动选推荐）
export const CONSTRUCTION = {
  CHOICE_COUNT: 3,
  AUTO_PICK_SECONDS: 8,
  NEWBIE_AUTO_RECOMMEND_TIMES: 3,
};

// 淬炼常量（权威表：docs/02-角色装备与养成系统.md §7.4）
// 数组下标 = 当前淬炼等级，取值 = 升到"下一级"时的配置
export const REFINE = {
  MAX_LEVEL: 15,
  // 升到 +1..+15 的成功率
  SUCCESS_RATES: [100, 100, 100, 100, 100, 100, 80, 80, 80, 50, 50, 50, 20, 20, 20],
  // 升到 +1..+15 消耗的淬炼石
  STONE_COSTS: [1, 2, 3, 5, 8, 12, 18, 25, 35, 50, 70, 100, 150, 220, 320],
  // 升到 +1..+15 消耗的金币
  GOLD_COSTS: [50, 100, 200, 400, 800, 1500, 2800, 4500, 7000, 12000, 20000, 35000, 60000, 100000, 180000],
  // 各等级累计属性增幅（%），下标 = 淬炼等级
  POWER_PCT: [100, 105, 110, 118, 126, 135, 145, 158, 172, 188, 210, 235, 265, 310, 370, 450],
  // 失败处理区间
  FAIL_BACK_TO_6: [7, 8, 9],
  FAIL_DOWN_ONE: [10, 11, 12],
  FAIL_BACK_TO_12: [13, 14, 15],
  // 祝福值：+10 以上每次失败 +2，阈值按当前等级查表，满值后下一次必成
  BLESSING_PER_FAIL: 2,
  BLESSING_THRESHOLDS: { 10: 30, 11: 50, 12: 80, 13: 120, 14: 180, 15: 260 },
};


// 字体样式
export const FONT = {
  TITLE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 28, fill: '#ffc832', fontWeight: 'bold' },
  SUBTITLE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 20, fill: '#ffffff' },
  BODY: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: '#cccccc' },
  SMALL: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#888888' },
  DAMAGE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 36, fill: '#ffffff', fontWeight: 'bold', stroke: '#000000', strokeThickness: 4 },
  CRIT: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 52, fill: '#ffc832', fontWeight: 'bold', stroke: '#000000', strokeThickness: 5 },
  HEAL: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 30, fill: '#44ff88', fontWeight: 'bold', stroke: '#000000', strokeThickness: 3 },
  GOLD: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 24, fill: '#ffc832', fontWeight: 'bold' },
};

// 动画时长（毫秒）
export const ANIM = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 600,
  DAMAGE_FLOAT: 1000,
  SCREEN_TRANSITION: 300,
  LOOT_REVEAL: 800,
};
