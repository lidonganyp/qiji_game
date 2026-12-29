/**
 * 素材映射表 - 将游戏数据关联到图片资源
 * 替换emoji为真实AI生成图片
 */

// 图片基础路径
// vite 的 publicDir 配置为 client/assets，因此运行时 /images 即指向 client/assets/images
const IMG_BASE = './images';

// 占位素材清单（自动生成）：真实素材到位后按同名覆盖文件即可，无需修改本文件
import { IMAGE_PATHS } from './placeholderAssets.js';

// 游戏数据（data.js 无副作用）：用于把 id / name 对齐到占位图路径
import {
  M_DATA,
  E_POOL,
  SKILLS,
  PETS,
  WING_TIERS,
  MOUNTS,
  WORLD_BOSSES,
  STAGE_BOSSES,
  CONSUMABLES,
  MATERIALS,
} from './data.js';

// ==================== 角色图片 ====================
export const CHARACTER_IMAGES = {
  sword: `${IMG_BASE}/characters/character_swordsman.png`,
  mage: `${IMG_BASE}/characters/character_mage.png`,
  archer: `${IMG_BASE}/characters/character_archer.png`,
  hybrid: `${IMG_BASE}/characters/character_hybrid.png`,
};

// ==================== 怪物图片 ====================
// 怪物占位图：client/assets/images/monsters/monster_<M_DATA 两位下标>.png
// 由 scripts/generate_placeholders.py 生成；按需加载，不进 PRELOAD_LIST
export const MONSTER_IMAGES_BY_INDEX = M_DATA.map(
  (_, index) => `${IMG_BASE}/monsters/monster_${String(index).padStart(2, '0')}.png`
);

export const MONSTER_IMAGE_BY_NAME = Object.fromEntries(
  M_DATA.map((monster, index) => [monster.name, MONSTER_IMAGES_BY_INDEX[index]])
);

// 兼容导出：历史上按 map 取区域背景图（ForgeScene 仍在用），与怪物本体图片无关
export const MONSTER_IMAGES = {
  // 森林区域
  forest: `${IMG_BASE}/maps/map_brave_forest.webp`,
  // 冰谷区域
  iceCanyon: `${IMG_BASE}/maps/map_frozen_gorge.webp`,
  // 精灵森林
  enchanted: `${IMG_BASE}/maps/map_enchanted_forest.webp`,
  // 魔渊
  demonAbyss: `${IMG_BASE}/maps/map_demon_rift.webp`,
  // 深海
  deepSea: `${IMG_BASE}/maps/map_deep_sea.webp`,
  // 亡灵沙漠
  deadDesert: `${IMG_BASE}/maps/map_dead_desert.webp`,
  // 天域
  skyRealm: `${IMG_BASE}/maps/map_sky_temple.webp`,
};

// ==================== BOSS图片 ====================
// key 与 WORLD_BOSSES / STAGE_BOSSES 的 id 对齐（boss_1..boss_5、stage_boss_1..3）
// 语义相近的沿用已有美术，其余指向脚本生成的占位图 bosses/<id>.png
const BOSS_IMAGE_OVERRIDES = {
  boss_2: 'boss_frost_colossus.png', // 冰霜巨龙
  boss_3: 'boss_rift_lord.png', // 炎魔领主
  boss_5: 'boss_sky_sovereign.png', // 天帝
};

export const BOSS_IMAGES = Object.fromEntries(
  [...WORLD_BOSSES, ...STAGE_BOSSES].map((boss) => [
    boss.id,
    `${IMG_BASE}/bosses/${BOSS_IMAGE_OVERRIDES[boss.id] || `${boss.id}.png`}`,
  ])
);

// ==================== 装备图片（按装备名索引） ====================
// slug 规则与 scripts/generate_placeholders.py 保持一致：
// equip_<slot>_<quality>_<该品质该槽位内序号>（序号按 E_POOL 顺序从 1 开始）
// 按需加载，不进 PRELOAD_LIST
const equipSlugCounters = {};
export const EQUIP_IMAGE_BY_NAME = Object.fromEntries(
  E_POOL.map((equip) => {
    const group = `${equip.slot}_${equip.quality}`;
    equipSlugCounters[group] = (equipSlugCounters[group] || 0) + 1;
    const slug = `equip_${equip.slot}_${equip.quality}_${equipSlugCounters[group]}`;
    return [equip.name, `${IMG_BASE}/items/equip/${slug}.png`];
  })
);

// ==================== 装备品质图片 ====================
export const EQUIP_QUALITY_IMAGES = {
  white: `${IMG_BASE}/items/equip_white_sword.png`,
  green: `${IMG_BASE}/items/equip_green_sword.png`,
  blue: `${IMG_BASE}/items/equip_blue_sword.png`,
  purple: `${IMG_BASE}/items/equip_purple_sword.png`,
  orange: `${IMG_BASE}/items/equip_orange_sword.png`,
};

// ==================== 装备槽位图标 ====================
export const SLOT_IMAGES = {
  weapon: `${IMG_BASE}/items/item_orange_weapon.png`,
  armor: `${IMG_BASE}/items/equip_white_sword.png`, // 暂用武器替代
  helmet: `${IMG_BASE}/items/equip_white_sword.png`,
  gloves: `${IMG_BASE}/items/equip_white_sword.png`,
  boots: `${IMG_BASE}/items/equip_white_sword.png`,
  leggings: `${IMG_BASE}/items/equip_white_sword.png`,
  ring: `${IMG_BASE}/items/item_spirit_stone.png`,
  necklace: `${IMG_BASE}/items/item_refine_stone.png`,
};

// ==================== 道具图片 ====================
export const ITEM_IMAGES = {
  spirit_stone: `${IMG_BASE}/items/item_spirit_stone.png`,
  refine_stone: `${IMG_BASE}/items/item_refine_stone.png`,
  treasure_chest: `${IMG_BASE}/items/item_treasure_chest.png`,
  orange_weapon: `${IMG_BASE}/items/item_orange_weapon.png`,
  // 以下为占位素材（docs/assets/placeholder-manifest.json），同名替换即可
  jade_premium: IMAGE_PATHS.item_jade_premium,
  blessing_oil: IMAGE_PATHS.item_blessing_oil,
  inherit_stone: IMAGE_PATHS.item_inherit_stone,
  orange_armor: IMAGE_PATHS.item_orange_armor,
  wing_shard: IMAGE_PATHS.item_wing_shard,
  pet_egg: IMAGE_PATHS.item_pet_egg,
};

// ==================== 消耗品 / 材料图片 ====================
// 占位图：client/assets/images/items/item_<key>.png（scripts/generate_placeholders.py 生成）
export const CONSUMABLE_IMAGES = Object.fromEntries(
  Object.keys(CONSUMABLES).map((key) => [key, `${IMG_BASE}/items/item_${key}.png`])
);

export const MATERIAL_IMAGES = Object.fromEntries(
  Object.keys(MATERIALS).map((key) => [key, `${IMG_BASE}/items/item_${key}.png`])
);

// ==================== 宠物 / 翅膀 / 坐骑图片 ====================
// 占位图：client/assets/images/{pets,wings,mounts}/...（scripts/generate_placeholders.py 生成）
export const PET_IMAGES = Object.fromEntries(
  PETS.map((pet) => [pet.id, `${IMG_BASE}/pets/${pet.id}.png`])
);

export const WING_IMAGES = Object.fromEntries(
  WING_TIERS.map((wing) => [`tier_${wing.tier}`, `${IMG_BASE}/wings/wing_tier_${wing.tier}.png`])
);

export const MOUNT_IMAGES = Object.fromEntries(
  MOUNTS.map((mount) => [mount.id, `${IMG_BASE}/mounts/${mount.id}.png`])
);

// ==================== 技能图片 ====================
// 已有美术沿用原文件；缺失的用脚本生成的 skills/skill_<key>.png 占位图补齐 6 个技能
const SKILL_IMAGE_OVERRIDES = {
  slash: 'skill_ground_slash.png', // 裂地斩
  heal: 'skill_heal.png',
  fireball: 'skill_fireball.png',
  shield: 'skill_shield.png',
  thunder: 'skill_thunder.png',
};

export const SKILL_IMAGES = {
  ...Object.fromEntries(
    Object.keys(SKILLS).map((key) => [
      key,
      `${IMG_BASE}/skills/${SKILL_IMAGE_OVERRIDES[key] || `skill_${key}.png`}`,
    ])
  ),
  // 以下为占位素材（docs/assets/placeholder-manifest.json），同名替换即可
  piercing_arrow: IMAGE_PATHS.skill_piercing_arrow,
  chaos_slash: IMAGE_PATHS.skill_chaos_slash,
};

// ==================== UI背景 ====================
export const UI_IMAGES = {
  share_card_bg: `${IMG_BASE}/ui/ui_share_card_bg.png`,
  reward_popup_bg: `${IMG_BASE}/ui/ui_reward_popup_bg.png`,
  equip_card_bg: `${IMG_BASE}/ui/ui_equip_card_bg.png`,
  // 以下为占位素材（docs/assets/placeholder-manifest.json），同名替换即可
  nav_icons_sheet: IMAGE_PATHS.ui_nav_icons_sheet,
  refine_success_bg: IMAGE_PATHS.ui_refine_success_bg,
};

// ==================== 图标 ====================
export const ICON_IMAGES = {
  forge: `${IMG_BASE}/icons/icon_forge.png`,
  legendary_drop: `${IMG_BASE}/icons/icon_legendary_drop.png`,
  build_crit: `${IMG_BASE}/icons/icon_build_crit.png`,
  build_leech: `${IMG_BASE}/icons/icon_build_leech.png`,
  build_fire: `${IMG_BASE}/icons/icon_build_fire.png`,
  build_counter: `${IMG_BASE}/icons/icon_build_counter.png`,
  // 以下为占位素材（docs/assets/placeholder-manifest.json），同名替换即可
  world_tree: IMAGE_PATHS.icon_world_tree,
  tide_trial: IMAGE_PATHS.icon_tide_trial,
  smith_order: IMAGE_PATHS.icon_smith_order,
  world_boss: IMAGE_PATHS.icon_world_boss,
};

// ==================== 地图背景 ====================
export const MAP_IMAGES = {
  forest: `${IMG_BASE}/maps/map_brave_forest.webp`,
  iceCanyon: `${IMG_BASE}/maps/map_frozen_gorge.webp`,
  enchanted: `${IMG_BASE}/maps/map_enchanted_forest.webp`,
  demonAbyss: `${IMG_BASE}/maps/map_demon_rift.webp`,
  deepSea: `${IMG_BASE}/maps/map_deep_sea.webp`,
  deadDesert: `${IMG_BASE}/maps/map_dead_desert.webp`,
  skyRealm: `${IMG_BASE}/maps/map_sky_temple.webp`,
};

// ==================== 预加载列表 ====================
// 游戏启动时需要预加载的图片（每一项都必须真实存在，tests/e2e/doc-alignment.spec.js 会逐个校验）
// 怪物图（MONSTER_IMAGES_BY_INDEX / MONSTER_IMAGE_BY_NAME）与装备图（EQUIP_IMAGE_BY_NAME）
// 以及消耗品图（CONSUMABLE_IMAGES）按需加载，不进本列表
export const PRELOAD_LIST = [
  // 角色
  ...Object.values(CHARACTER_IMAGES),
  // Boss
  ...Object.values(BOSS_IMAGES),
  // 图标
  ...Object.values(ICON_IMAGES),
  // 技能
  ...Object.values(SKILL_IMAGES),
  // UI
  ...Object.values(UI_IMAGES),
  // 道具
  ...Object.values(ITEM_IMAGES),
  // 装备品质
  ...Object.values(EQUIP_QUALITY_IMAGES),
  // 宠物
  ...Object.values(PET_IMAGES),
  // 翅膀
  ...Object.values(WING_IMAGES),
  // 坐骑
  ...Object.values(MOUNT_IMAGES),
  // 材料
  ...Object.values(MATERIAL_IMAGES),
  // 地图背景
  ...Object.values(MAP_IMAGES),
];
