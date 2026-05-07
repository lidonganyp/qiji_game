import type { ClassDefinition, PlayerAttrs } from "../../../shared/types/class.types.js";
import type { SkillConfig, SkillState, PlayerSkill, SkillCastContext } from "../../../shared/types/skill.types.js";
import type { RebirthDefinition } from "../../../shared/types/rebirth.types.js";
import type { ElementType } from "../../../shared/types/element.types.js";
import type { PetState, PetDefinition, PetInstance } from "../../../shared/types/pet.types.js";
import type { PaymentOrderView, PaymentOrderStatus } from "../../../shared/types/payment.types.js";
import type { DungeonGrade } from "../../../shared/types/dungeon.types.js";
import type { EquipmentInstance, EquipmentSlotView, PlayerAssetState } from "../../../shared/types/asset.types.js";
import {
  createPlayerClass,
  calculateAttrs,
  calculateBattleScore,
} from "../../../shared/domain/class.js";
import {
  createSkillState,
  unlockSkill,
  castSkill,
} from "../../../shared/domain/skill.js";
import {
  createRebirthState,
  canRebirth,
  attemptRebirth,
} from "../../../shared/domain/rebirth.js";
import {
  createElementState,
} from "../../../shared/domain/element.js";
import {
  createQiState,
  getQiPercentage,
  regenQi,
} from "../../../shared/domain/qi.js";
import {
  createPetState,
  addPet,
  activatePet,
} from "../../../shared/domain/pet.js";
import {
  equipItemToSlot,
  unequipItemFromSlot,
  buildEquipmentListResponse,
} from "../../../shared/domain/equipment.js";
import { createPlayerAssetState } from "../../../shared/domain/assets.js";
import { createDailyTaskState } from "../../../shared/domain/daily.js";
import { createAchievementState, createCheckInState, createBattlePassState, checkIn } from "../../../shared/domain/achieve.js";
import { createWingState } from "../../../shared/domain/wing.js";
import { createMountState } from "../../../shared/domain/mount.js";
import { createVipState, addRecharge } from "../../../shared/domain/vip.js";
import { createMailState } from "../../../shared/domain/mail.js";

const SWORD_CLASS_DEF: ClassDefinition = {
  classId: "sword_cultivator",
  name: "剑修",
  mainAttr: "strength",
  attackType: "physical",
  baseAttrs: { strength: 12, intelligence: 6, agility: 8, stamina: 10, spirit: 5, hp: 200, qi: 100 },
  growthAttrs: { strength: 3, intelligence: 1, agility: 2, stamina: 2, spirit: 1, hp: 40, qi: 10 },
  skillIds: ["skill_sword_combo", "skill_fire_rain", "skill_piercing_arrow"],
  descriptionKey: "class.sword.desc",
};

const DEFAULT_SKILL_CONFIGS: SkillConfig[] = [
  {
    skillId: "skill_sword_combo",
    classId: "sword_cultivator",
    name: "连斩",
    skillType: "basic_trigger",
    effectType: "direct_damage",
    unlockCondition: "initial",
    unlockValue: 1,
    maxLevel: 10,
    baseEffect: { damageMultiplier: 1.5, targetCount: 1 },
    perLevelGrowth: { damageMultiplier: 0.15, targetCount: 0 },
    cooldownSec: 8,
    triggerCondition: { type: "combo_threshold", value: 5 },
    descriptionKey: "skill.sword_combo.desc",
  },
  {
    skillId: "skill_fire_rain",
    classId: "sword_cultivator",
    name: "火雨术",
    skillType: "active",
    effectType: "aoe_clear",
    unlockCondition: "level",
    unlockValue: 5,
    maxLevel: 10,
    baseEffect: { damageMultiplier: 2.0, targetCount: 5, extraDropCount: 1 },
    perLevelGrowth: { damageMultiplier: 0.2, targetCount: 0, extraDropCount: 0.1 },
    cooldownSec: 15,
    triggerCondition: { type: "manual" },
    descriptionKey: "skill.fire_rain.desc",
  },
  {
    skillId: "skill_piercing_arrow",
    classId: "sword_cultivator",
    name: "穿云箭",
    skillType: "active",
    effectType: "direct_damage",
    unlockCondition: "level",
    unlockValue: 10,
    maxLevel: 10,
    baseEffect: { damageMultiplier: 3.0, critRateMod: 0.15 },
    perLevelGrowth: { damageMultiplier: 0.3, critRateMod: 0.02 },
    cooldownSec: 20,
    triggerCondition: { type: "manual" },
    descriptionKey: "skill.piercing_arrow.desc",
  },
];

const DEFAULT_REBIRTH_DEFS: RebirthDefinition[] = [
  {
    rebirthLevel: 1,
    name: "筑基",
    levelRequirement: 30,
    equipRequirement: "none",
    pillCost: 5,
    attrBonus: 50,
    comboLimit: 20,
    unlockMaps: ["M02"],
    successRate: 0.8,
    expMultiplier: 1.1,
  },
  {
    rebirthLevel: 2,
    name: "金丹",
    levelRequirement: 60,
    equipRequirement: "rare",
    pillCost: 15,
    attrBonus: 120,
    comboLimit: 35,
    unlockMaps: ["M03"],
    successRate: 0.6,
    expMultiplier: 1.25,
  },
  {
    rebirthLevel: 3,
    name: "元婴",
    levelRequirement: 90,
    equipRequirement: "epic",
    pillCost: 30,
    attrBonus: 200,
    comboLimit: 50,
    unlockMaps: ["M04"],
    successRate: 0.4,
    expMultiplier: 1.5,
  },
];

const DEFAULT_PET_DEFS: PetDefinition[] = [
  {
    petId: "pet_black_crystal_beast",
    name: "黑晶兽",
    quality: "purple",
    chopAtkBonus: 15,
    damageReduction: 5,
    chopEfficiency: 10,
    qiRegenBonus: 0,
    comboLimitBonus: 5,
    dropQualityMinBonus: 0,
    atkBonus: 20,
    critRateBonus: 0.03,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 30,
  },
  {
    petId: "pet_flame_fox",
    name: "炎狐",
    quality: "orange",
    chopAtkBonus: 25,
    damageReduction: 3,
    chopEfficiency: 15,
    qiRegenBonus: 2,
    comboLimitBonus: 10,
    dropQualityMinBonus: 5,
    atkBonus: 35,
    critRateBonus: 0.05,
    allAttrBonus: 5,
    rareDropBonus: 0.1,
    maxLevel: 50,
  },
];

interface MapInfo {
  id: string;
  name: string;
  levelRange: string;
  drops: string;
  unlocked: boolean;
  artPath: string;
}

interface DungeonInfo {
  id: string;
  name: string;
  type: string;
  tickets: number;
  maxTickets: number;
  unlocked: boolean;
  unlockCondition: string;
  artPath: string;
}

interface GuildMember {
  name: string;
  level: number;
  online: boolean;
  role: string;
}

interface SmithOrder {
  id: string;
  name: string;
  material: string;
  materialCount: number;
  hasMaterial: boolean;
  reward: string;
  rewardAmount: number;
  canDeliver: boolean;
  type: "normal" | "guild";
}

interface ShopProduct {
  id: string;
  name: string;
  price: number;
  description: string;
  artPath: string;
  purchased: boolean;
}

export interface RuntimeEquipItem {
  equipId: string;
  name: string;
  slot: string;
  quality: string;
  stats: string;
  battleScore: number;
  equipped: boolean;
  refineLevel: number;
  artPath: string;
}

export interface RuntimeInventoryItem {
  itemId: string;
  name: string;
  count: number;
  maxCount: number;
  description: string;
  type: "consumable" | "material" | "pet_egg" | "chest";
  artPath: string;
}

export interface RuntimeSkill {
  skillId: string;
  name: string;
  level: number;
  maxLevel: number;
  classReq: string;
  learned: boolean;
  description: string;
  effectType: string;
  artPath: string;
}

export class GameRuntime {
  private _roleId = "role_sandbox_001";
  private _playerLevel = 1;
  private _playerName = "玄铁客";
  private _classDef: ClassDefinition = SWORD_CLASS_DEF;
  private _skillConfigs: SkillConfig[] = DEFAULT_SKILL_CONFIGS;
  private _rebirthDefs: RebirthDefinition[] = DEFAULT_REBIRTH_DEFS;
  private _skillState: SkillState = createSkillState();
  private _assetState: PlayerAssetState;
  private _qiPercent = 100;
  private _combatPower = 1280;

  private _equipment: RuntimeEquipItem[] = [];
  private _inventory: RuntimeInventoryItem[] = [];
  private _skills: RuntimeSkill[] = [];

  private _currentMap = "勇者之森";
  private _autoBattle = false;
  private _bossTracked = false;
  private _dropsFiltered = false;
  private _preloadedMaps = new Set<string>();

  private _dungeonTickets = 3;
  private _dungeonRuns = 0;
  private _dungeonActive = false;
  private _dungeonReminder = false;
  private _dungeonConditionsViewed = false;
  private _dungeonRewardPreview = false;

  private _guildContribution = 1280;
  private _guildCheckedIn = false;
  private _guildChatOpen = false;
  private _guildMembersOpen = false;
  private _guildTargetTracked = false;
  private _guildExchangePending = false;

  private _shopLingshi = 32;
  private _shopOrderStatus: PaymentOrderStatus | "none" = "none";
  private _shopMonthlyViewed = false;
  private _shopGrowthFundActive = false;
  private _shopPaymentLedger = 0;
  private _shopReconcileChecked = false;
  private _currentOrderId = "";

  private _smithCompleted = 0;
  private _smithMaterialTracked = false;
  private _smithAccepted = false;
  private _smithOrdersRefreshed = 0;
  private _smithFilter = "全部";

  private _tideActive = false;
  private _tideWave = 0;
  private _tideWeaknessOpen = false;
  private _tideRewardPreview = false;
  private _tideTeamRecommended = false;
  private _tideClearCount = 0;

  private _petState: PetState = createPetState();
  private _activePetName = "未孵化";
  private _petEggs = 1;

  private _inheritConfirmed = false;
  private _recommendApplied = false;
  private _equipmentSorted = false;
  private _inventorySorted = false;
  private _inventoryFilter = "全部";
  private _sourceTarget = "未定位";
  private _skillClass = "剑修";
  private _skillPlanSaved = false;

  private _battleLog: string[] = [];
  private _todayLayers = 0;
  private _todayDrops = 0;
  private _maxCombo = 0;

  private _maps: MapInfo[] = [];
  private _dungeons: DungeonInfo[] = [];
  private _guildMembers: GuildMember[] = [];
  private _smithOrders: SmithOrder[] = [];
  private _shopProducts: ShopProduct[] = [];

  constructor() {
    this._assetState = createPlayerAssetState(this._roleId);
    this.initSkillState();
    this.initEquipment();
    this.initInventory();
    this.initSkills();
    this.initMaps();
    this.initDungeons();
    this.initGuildMembers();
    this.initSmithOrders();
    this.initShopProducts();
    this.recalcCombatPower();
  }

  private initSkillState() {
    this._skillState = unlockSkill(this._skillState, this._skillConfigs[0], Date.now());
  }

  private initEquipment() {
    this._equipment = [
      {
        equipId: "equip_sword_001",
        name: "玄铁长剑 +3",
        slot: "main_weapon",
        quality: "orange",
        stats: "攻击 +128  暴击 +3%",
        battleScore: 320,
        equipped: true,
        refineLevel: 3,
        artPath: "art/generated/items/item_orange_weapon",
      },
      {
        equipId: "equip_armor_001",
        name: "精铁胸甲 +1",
        slot: "armor",
        quality: "orange",
        stats: "生命 +420  防御 +36",
        battleScore: 280,
        equipped: false,
        refineLevel: 1,
        artPath: "art/generated/items/item_orange_armor",
      },
      {
        equipId: "equip_inherit_stone",
        name: "继承保护石",
        slot: "off_weapon",
        quality: "purple",
        stats: "换装保留强化等级",
        battleScore: 0,
        equipped: false,
        refineLevel: 0,
        artPath: "art/generated/items/item_inherit_stone",
      },
    ];
  }

  private initInventory() {
    this._inventory = [
      { itemId: "item_blessing_oil", name: "祝福油", count: 12, maxCount: 99, description: "用于淬炼成功率保护", type: "consumable", artPath: "art/generated/items/item_blessing_oil" },
      { itemId: "item_refine_stone", name: "淬炼石", count: 38, maxCount: 99, description: "装备 +1 至 +15 消耗材料", type: "material", artPath: "art/generated/items/item_refine_stone" },
      { itemId: "item_pet_egg", name: "宠物蛋", count: 1, maxCount: 10, description: "可孵化战斗助战宠物", type: "pet_egg", artPath: "art/generated/items/item_pet_egg" },
      { itemId: "item_treasure_chest", name: "宝箱", count: 3, maxCount: 20, description: "随机品质装备或材料", type: "chest", artPath: "art/generated/items/item_treasure_chest" },
      { itemId: "item_spirit_stone", name: "灵石", count: 32, maxCount: 9999, description: "通用货币", type: "material", artPath: "art/generated/items/item_spirit_stone" },
      { itemId: "item_wing_shard", name: "翅膀碎片", count: 5, maxCount: 50, description: "集齐可合成翅膀", type: "material", artPath: "art/generated/items/item_wing_shard" },
    ];
  }

  private initSkills() {
    this._skills = this._skillConfigs.map((config) => {
      const owned = this._skillState.skills.find((s) => s.skillId === config.skillId);
      const classMap: Record<string, string> = {
        skill_sword_combo: "剑修",
        skill_fire_rain: "魔修",
        skill_piercing_arrow: "弓修",
      };
      const artMap: Record<string, string> = {
        skill_sword_combo: "art/generated/skills/skill_sword_combo",
        skill_fire_rain: "art/generated/skills/skill_fire_rain",
        skill_piercing_arrow: "art/generated/skills/skill_piercing_arrow",
      };
      return {
        skillId: config.skillId,
        name: config.name,
        level: owned?.level ?? 0,
        maxLevel: config.maxLevel,
        classReq: classMap[config.skillId] ?? "剑修",
        learned: !!owned && owned.level > 0,
        description: this.getSkillDesc(config),
        effectType: config.effectType,
        artPath: artMap[config.skillId] ?? "art/generated/icons/icon_forge",
      };
    });
  }

  private getSkillDesc(config: SkillConfig): string {
    const map: Record<string, string> = {
      skill_sword_combo: "连击 5 次后触发，造成多段伤害",
      skill_fire_rain: "清怪效率提升，适合魔潮试炼",
      skill_piercing_arrow: "优先攻击精英目标",
    };
    return map[config.skillId] ?? config.descriptionKey;
  }

  private initMaps() {
    this._maps = [
      { id: "map_brave_forest", name: "勇者之森", levelRange: "Lv.1-10", drops: "灵石、基础装备", unlocked: true, artPath: "art/generated/maps/map_brave_forest" },
      { id: "map_frozen_gorge", name: "冰封峡谷", levelRange: "Lv.11-20", drops: "寒冰词条、淬炼石", unlocked: false, artPath: "art/generated/maps/map_frozen_gorge" },
      { id: "map_demon_rift", name: "魔渊裂隙", levelRange: "Lv.21-30", drops: "橙装、翅膀碎片", unlocked: false, artPath: "art/generated/maps/map_demon_rift" },
      { id: "map_death_sandsea", name: "死亡沙海", levelRange: "Lv.31-40", drops: "传说材料、宝石", unlocked: false, artPath: "art/generated/maps/map_death_sandsea" },
      { id: "map_deepsea_ruins", name: "深海遗迹", levelRange: "Lv.41-50", drops: "远古装备、灵石", unlocked: false, artPath: "art/generated/maps/map_deepsea_ruins" },
      { id: "map_sky_temple", name: "天空神殿", levelRange: "Lv.51-60", drops: "神器碎片、仙玉", unlocked: false, artPath: "art/generated/maps/map_sky_temple" },
      { id: "map_underground_mine", name: "地下矿脉", levelRange: "Lv.61+", drops: "矿石、精炼材料", unlocked: false, artPath: "art/generated/maps/map_underground_mine" },
    ];
  }

  private initDungeons() {
    this._dungeons = [
      { id: "dungeon_blood_shadow", name: "血石城门", type: "blood_shadow", tickets: 2, maxTickets: 3, unlocked: true, unlockCondition: "", artPath: "art/generated/items/item_wing_shard" },
      { id: "dungeon_demon_abyss", name: "恶魔广场", type: "demon_abyss", tickets: 1, maxTickets: 3, unlocked: true, unlockCondition: "12:00 开场", artPath: "art/generated/icons/icon_tide_trial" },
      { id: "dungeon_red_flame", name: "赤色要塞", type: "red_flame", tickets: 0, maxTickets: 2, unlocked: false, unlockCondition: "完成一转", artPath: "art/generated/guild/guild_season_badge" },
    ];
  }

  private initGuildMembers() {
    this._guildMembers = [
      { name: "铁血战神", level: 45, online: true, role: "会长" },
      { name: "剑影流光", level: 38, online: true, role: "副会长" },
      { name: "寒冰使者", level: 32, online: true, role: "精英" },
      { name: "烈焰行者", level: 28, online: false, role: "成员" },
      { name: "暗夜猎手", level: 25, online: true, role: "成员" },
      { name: "风语者", level: 22, online: false, role: "成员" },
    ];
  }

  private initSmithOrders() {
    this._smithOrders = [
      { id: "smith_order_001", name: "白银护符订单", material: "淬炼石", materialCount: 2, hasMaterial: true, reward: "灵石", rewardAmount: 80, canDeliver: true, type: "normal" },
      { id: "smith_order_002", name: "骑士长剑订单", material: "橙装胚", materialCount: 1, hasMaterial: false, reward: "灵石", rewardAmount: 200, canDeliver: false, type: "normal" },
      { id: "smith_order_003", name: "行会委托", material: "灵石", materialCount: 10, hasMaterial: true, reward: "贡献", rewardAmount: 50, canDeliver: false, type: "guild" },
    ];
  }

  private initShopProducts() {
    this._shopProducts = [
      { id: "shop_first_charge", name: "首充宝箱", price: 6, description: "灵石×100、宝石×5、橙装外观", artPath: "art/generated/items/item_treasure_chest", purchased: false },
      { id: "shop_monthly_card", name: "月卡", price: 30, description: "自动连击+每日材料×30天", artPath: "art/generated/store/store_monthly_card", purchased: false },
      { id: "shop_growth_fund", name: "成长基金", price: 68, description: "按等级领取灵石和淬炼石", artPath: "art/generated/store/store_growth_fund_card", purchased: false },
    ];
  }

  private recalcCombatPower() {
    const playerClass = createPlayerClass(this._classDef, this._playerLevel);
    const basePower = calculateBattleScore(playerClass.attrs, this._classDef);
    const equipBonus = this._equipment.filter((e) => e.equipped).reduce((sum, e) => sum + e.battleScore, 0);
    const petBonus = this._petState.activePetId ? 50 : 0;
    this._combatPower = Math.floor(basePower + equipBonus + petBonus);
  }

  get roleId() { return this._roleId; }
  get playerName() { return this._playerName; }
  get playerLevel() { return this._playerLevel; }
  get combatPower() { return this._combatPower; }
  get qiPercent() { return this._qiPercent; }
  get lingshi() { return this._shopLingshi; }
  get currentMap() { return this._currentMap; }
  get autoBattle() { return this._autoBattle; }
  get equipment() { return this._equipment; }
  get inventory() { return this._inventory; }
  get skills() { return this._skills; }
  get maps() { return this._maps; }
  get dungeons() { return this._dungeons; }
  get guildMembers() { return this._guildMembers; }
  get smithOrders() { return this._smithOrders; }
  get shopProducts() { return this._shopProducts; }
  get battleLog() { return this._battleLog; }
  get todayLayers() { return this._todayLayers; }
  get todayDrops() { return this._todayDrops; }
  get maxCombo() { return this._maxCombo; }
  get petEggs() { return this._petEggs; }
  get activePetName() { return this._activePetName; }
  get dungeonTickets() { return this._dungeonTickets; }
  get dungeonRuns() { return this._dungeonRuns; }

  featureStateSummary(pageKey: string): string {
    switch (pageKey) {
      case "equipment":
        return `战力 ${this._combatPower} / 胸甲 ${this._equipment.find((e) => e.equipId === "equip_armor_001")?.equipped ? "已穿戴" : "未穿戴"}`;
      case "inventory":
        return `祝福油 ${this._inventory.find((i) => i.itemId === "item_blessing_oil")?.count ?? 0} / 宠物 ${this._activePetName} / 筛选 ${this._inventoryFilter}`;
      case "skill":
        return `职业 ${this._skillClass} / 火雨术 ${this._skills.find((s) => s.skillId === "skill_fire_rain")?.learned ? "已学" : "未学"} / 方案 ${this._skillPlanSaved ? "已保存" : "未保存"}`;
      case "map":
        return `当前 ${this._currentMap} / 自动战斗 ${this._autoBattle ? "开启" : "关闭"} / 产出筛选 ${this._dropsFiltered ? "已开" : "关闭"}`;
      case "dungeon":
        return `门票 ${this._dungeonTickets} / 次数 ${this._dungeonRuns} / 状态 ${this._dungeonActive ? "进行中" : "待进入"}`;
      case "guild":
        return `贡献 ${this._guildContribution} / 聊天 ${this._guildChatOpen ? "已打开" : "关闭"} / 签到 ${this._guildCheckedIn ? "已完成" : "未完成"}`;
      case "shop":
        return `灵石 ${this._shopLingshi} / 订单 ${this.shopOrderStatusLabel()} / 流水 ${this._shopPaymentLedger}`;
      case "smith":
        return `交付 ${this._smithCompleted} / 刷新 ${this._smithOrdersRefreshed} / 筛选 ${this._smithFilter}`;
      case "tide":
        return `波次 ${this._tideWave} / 结算 ${this._tideClearCount} / 阵容 ${this._tideTeamRecommended ? "已推荐" : "未推荐"}`;
      default:
        return "状态已更新";
    }
  }

  applyEffect(effect: string): string {
    switch (effect) {
      case "equipment.detail": return this.equipDetail();
      case "equipment.equipArmor": return this.equipArmor();
      case "equipment.inherit": return this.equipInherit();
      case "equipment.recommend": return this.equipRecommend();
      case "equipment.sort": return this.equipSort();

      case "inventory.useOil": return this.useOil();
      case "inventory.source": return this.invSource();
      case "inventory.hatch": return this.hatchPet();
      case "inventory.batchSort": return this.batchSort();
      case "inventory.filterMaterial": return this.filterMaterial();

      case "skill.preview": return this.skillPreview();
      case "skill.learnFireRain": return this.learnFireRain();
      case "skill.switchClass": return this.switchClass();
      case "skill.savePlan": return this.savePlan();
      case "skill.reset": return this.resetSkills();

      case "map.enter": return this.mapEnter();
      case "map.preload": return this.mapPreload();
      case "map.trackBoss": return this.trackBoss();
      case "map.switch": return this.mapSwitch();
      case "map.filterDrops": return this.filterDrops();

      case "dungeon.enterItem": return this.dungeonEnter();
      case "dungeon.reminder": return this.dungeonReminder();
      case "dungeon.conditions": return this.dungeonConditions();
      case "dungeon.start": return this.dungeonStart();
      case "dungeon.rewards": return this.dungeonRewards();

      case "guild.members": return this.guildMembersAction();
      case "guild.trackTarget": return this.guildTrackTarget();
      case "guild.exchange": return this.guildExchange();
      case "guild.checkIn": return this.guildCheckIn();
      case "guild.chat": return this.guildChat();

      case "shop.buy": return this.shopBuy();
      case "shop.viewMonthly": return this.shopViewMonthly();
      case "shop.activateFund": return this.shopActivateFund();
      case "shop.pay": return this.shopPay();
      case "shop.reconcile": return this.shopReconcile();

      case "smith.deliver": return this.smithDeliver();
      case "smith.trackMaterial": return this.smithTrackMaterial();
      case "smith.accept": return this.smithAccept();
      case "smith.refresh": return this.smithRefresh();
      case "smith.filter": return this.smithFilter();

      case "tide.startWave": return this.tideStartWave();
      case "tide.weakness": return this.tideWeakness();
      case "tide.rewards": return this.tideRewards();
      case "tide.startTrial": return this.tideStartTrial();
      case "tide.team": return this.tideTeam();

      default: return "未知操作";
    }
  }

  private equipDetail(): string {
    const sword = this._equipment.find((e) => e.equipId === "equip_sword_001")!;
    return `装备详情：${sword.name}\n${sword.stats}\n强化等级 +${sword.refineLevel}\n战力评分 ${sword.battleScore}`;
  }

  private equipArmor(): string {
    const armor = this._equipment.find((e) => e.equipId === "equip_armor_001")!;
    if (armor.equipped) return `胸甲已穿戴：当前战力 ${this._combatPower}`;
    armor.equipped = true;
    this.recalcCombatPower();
    this.addBattleLog(`穿戴 ${armor.name}，战力 +${armor.battleScore}`);
    return `胸甲已穿戴：当前战力 ${this._combatPower}`;
  }

  private equipInherit(): string {
    this._inheritConfirmed = true;
    return "继承保护已确认：强化等级和绑定状态将保留";
  }

  private equipRecommend(): string {
    if (this._recommendApplied) return `推荐替换已应用：当前战力 ${this._combatPower}`;
    this._recommendApplied = true;
    const armor = this._equipment.find((e) => e.equipId === "equip_armor_001")!;
    if (!armor.equipped) {
      armor.equipped = true;
      armor.battleScore += 128;
    }
    this.recalcCombatPower();
    this.addBattleLog(`推荐替换已应用，战力 +128`);
    return `推荐替换已应用：当前战力 ${this._combatPower}`;
  }

  private equipSort(): string {
    this._equipmentSorted = true;
    this._equipment.sort((a, b) => {
      const qOrder: Record<string, number> = { red: 6, orange: 5, purple: 4, blue: 3, green: 2, white: 1 };
      return (qOrder[b.quality] ?? 0) - (qOrder[a.quality] ?? 0) || b.battleScore - a.battleScore;
    });
    return "装备背包已按品质和部位完成排序";
  }

  private useOil(): string {
    const oil = this._inventory.find((i) => i.itemId === "item_blessing_oil")!;
    if (oil.count <= 0) return "祝福油已用完";
    oil.count = Math.max(0, oil.count - 1);
    this.addBattleLog(`使用祝福油，剩余 ${oil.count}`);
    return `祝福油已使用：剩余 ${oil.count}`;
  }

  private invSource(): string {
    this._sourceTarget = "熔炉/副本";
    return "来源已定位：熔炉掉落与副本奖励入口已标记";
  }

  private hatchPet(): string {
    if (this._petEggs <= 0) return "没有可孵化的宠物蛋";
    this._petEggs--;
    const eggItem = this._inventory.find((i) => i.itemId === "item_pet_egg");
    if (eggItem) eggItem.count = Math.max(0, eggItem.count - 1);
    this._petState = addPet(this._petState, "pet_black_crystal_beast");
    this._petState = activatePet(this._petState, "pet_black_crystal_beast");
    this._activePetName = "黑晶兽";
    this.recalcCombatPower();
    this.addBattleLog(`孵化宠物蛋，获得黑晶兽`);
    return `宠物孵化完成：当前助战 ${this._activePetName}`;
  }

  private batchSort(): string {
    this._inventorySorted = true;
    const typeOrder: Record<string, number> = { consumable: 1, material: 2, pet_egg: 3, chest: 4 };
    this._inventory.sort((a, b) => (typeOrder[a.type] ?? 9) - (typeOrder[b.type] ?? 9));
    return "背包已批量整理：材料、装备、消耗品分组完成";
  }

  private filterMaterial(): string {
    this._inventoryFilter = "材料";
    return "背包筛选已切到材料：仅显示可消耗材料";
  }

  private skillPreview(): string {
    const comboSkill = this._skills.find((s) => s.skillId === "skill_sword_combo")!;
    if (!comboSkill.learned) return "连斩未学习，无法预览";
    const config = this._skillConfigs.find((c) => c.skillId === "skill_sword_combo")!;
    const dmg = (1.5 + 0.15 * (comboSkill.level - 1)).toFixed(1);
    this.addBattleLog(`预览连斩：${dmg}x 伤害`);
    return `战报预览：剑光连破，造成 ${dmg}x 伤害，追加掉落判定`;
  }

  private learnFireRain(): string {
    const fireRain = this._skills.find((s) => s.skillId === "skill_fire_rain")!;
    if (fireRain.learned) return "火雨术已学习";
    const config = this._skillConfigs.find((c) => c.skillId === "skill_fire_rain")!;
    this._skillState = unlockSkill(this._skillState, config, Date.now());
    fireRain.learned = true;
    fireRain.level = 1;
    this.addBattleLog(`学习火雨术`);
    return "火雨术已学习：魔潮清屏构筑已解锁";
  }

  private switchClass(): string {
    this._skillClass = this._skillClass === "弓修" ? "剑修" : "弓修";
    return `技能职业筛选已切换：${this._skillClass}`;
  }

  private savePlan(): string {
    this._skillPlanSaved = true;
    return "技能方案已保存：当前构筑可用于自动战斗";
  }

  private resetSkills(): string {
    this._skillClass = "剑修";
    this._skillPlanSaved = false;
    return "技能方案已重置：恢复剑修推荐配置";
  }

  private mapEnter(): string {
    this._currentMap = "勇者之森";
    this._autoBattle = true;
    this.addBattleLog(`进入勇者之森，自动战斗开始`);
    return "已进入勇者之森：自动战斗开始";
  }

  private mapPreload(): string {
    this._preloadedMaps.add("map_frozen_gorge");
    return "冰封峡谷已预载：切换时无需等待素材";
  }

  private trackBoss(): string {
    this._bossTracked = true;
    return "世界 BOSS 已追踪：刷新提醒开启";
  }

  private mapSwitch(): string {
    if (this._preloadedMaps.has("map_frozen_gorge")) {
      this._currentMap = "冰封峡谷";
    } else {
      this._currentMap = "魔渊裂隙";
    }
    this._autoBattle = true;
    this.addBattleLog(`切换到${this._currentMap}`);
    return `地图已切换：当前 ${this._currentMap}`;
  }

  private filterDrops(): string {
    this._dropsFiltered = true;
    return "产出筛选已应用：只显示当前地图可获得产出";
  }

  private dungeonEnter(): string {
    this._dungeonActive = true;
    this.addBattleLog(`进入血石城门`);
    return "血石城门已进入：门票校验通过";
  }

  private dungeonReminder(): string {
    this._dungeonReminder = true;
    return "副本开场提醒已设置";
  }

  private dungeonConditions(): string {
    this._dungeonConditionsViewed = true;
    return "副本条件已查看：一转后解锁赤色要塞";
  }

  private dungeonStart(): string {
    if (this._dungeonTickets <= 0) return "今日副本次数已用完";
    this._dungeonTickets--;
    this._dungeonRuns++;
    this._dungeonActive = true;
    this._todayDrops += Math.floor(Math.random() * 3) + 1;
    this.addBattleLog(`副本通关，获得灵石×${20 + this._dungeonRuns * 5}`);
    this._shopLingshi += 20 + this._dungeonRuns * 5;
    return `副本流程已启动：剩余门票 ${this._dungeonTickets}`;
  }

  private dungeonRewards(): string {
    this._dungeonRewardPreview = true;
    return "副本奖励预览已打开：宝箱、翅膀碎片和灵石可见";
  }

  private guildMembersAction(): string {
    this._guildMembersOpen = true;
    const onlineCount = this._guildMembers.filter((m) => m.online).length;
    return `行会成员列表已展开：${this._guildMembers.length} 人，${onlineCount} 人在线`;
  }

  private guildTrackTarget(): string {
    this._guildTargetTracked = true;
    return "攻城目标已追踪：赛季任务进入导航";
  }

  private guildExchange(): string {
    if (this._guildContribution < 50) return "贡献不足，无法兑换";
    this._guildContribution -= 50;
    this.addBattleLog(`行会兑换：消耗贡献 50`);
    return "行会兑换已进入确认：贡献余额校验通过";
  }

  private guildCheckIn(): string {
    if (this._guildCheckedIn) return `今日已签到：贡献 ${this._guildContribution}`;
    this._guildCheckedIn = true;
    this._guildContribution += 20;
    this.addBattleLog(`行会签到：贡献 +20`);
    return `行会签到完成：贡献 ${this._guildContribution}`;
  }

  private guildChat(): string {
    this._guildChatOpen = true;
    return "行会聊天已打开：输入框获得焦点";
  }

  private shopOrderStatusLabel(): string {
    const labels: Record<PaymentOrderStatus | "none", string> = {
      none: "无订单",
      created: "待支付",
      paid: "已支付",
      delivered: "已交付",
      risk_hold: "风控处理中",
    };
    return labels[this._shopOrderStatus];
  }

  private shopBuy(): string {
    if (this._shopOrderStatus === "created" || this._shopOrderStatus === "delivered") {
      return `当前订单状态：${this.shopOrderStatusLabel()}`;
    }
    this._shopOrderStatus = "created";
    this._currentOrderId = `order_${Date.now()}`;
    return "首充宝箱订单已创建：状态待支付";
  }

  private shopViewMonthly(): string {
    this._shopMonthlyViewed = true;
    return "月卡权益已展开：每日材料和自动连击可见";
  }

  private shopActivateFund(): string {
    this._shopGrowthFundActive = true;
    return "成长基金已激活：等级奖励进入可领取状态";
  }

  private shopPay(): string {
    if (this._shopOrderStatus === "delivered") return `支付已完成：灵石 ${this._shopLingshi}`;
    this._shopLingshi += 100;
    this._shopPaymentLedger++;
    this._shopOrderStatus = "delivered";
    this.addBattleLog(`模拟支付完成，灵石 +100`);
    return `模拟支付完成：灵石 ${this._shopLingshi}，流水 ${this._shopPaymentLedger}`;
  }

  private shopReconcile(): string {
    this._shopReconcileChecked = true;
    return `补单查询完成：订单状态 ${this.shopOrderStatusLabel()}`;
  }

  private smithDeliver(): string {
    const order = this._smithOrders.find((o) => o.canDeliver);
    if (!order) return "没有可交付的订单";
    this._smithCompleted++;
    this._shopLingshi += order.rewardAmount;
    order.canDeliver = false;
    this.addBattleLog(`交付 ${order.name}，获得${order.reward}×${order.rewardAmount}`);
    return `铁匠订单已交付：累计交付 ${this._smithCompleted}`;
  }

  private smithTrackMaterial(): string {
    this._smithMaterialTracked = true;
    return "缺少材料已追踪：掉落入口加入导航";
  }

  private smithAccept(): string {
    this._smithAccepted = true;
    const guildOrder = this._smithOrders.find((o) => o.type === "guild");
    if (guildOrder) guildOrder.canDeliver = true;
    return "行会委托已接取：订单进入进行中";
  }

  private smithRefresh(): string {
    this._smithOrdersRefreshed++;
    this._smithOrders = [
      { id: `smith_order_${Date.now()}_1`, name: "玄铁护腕订单", material: "淬炼石", materialCount: 3, hasMaterial: true, reward: "灵石", rewardAmount: 120, canDeliver: true, type: "normal" },
      { id: `smith_order_${Date.now()}_2`, name: "灵纹披风订单", material: "灵石", materialCount: 20, hasMaterial: true, reward: "贡献", rewardAmount: 30, canDeliver: true, type: "normal" },
      { id: `smith_order_${Date.now()}_3`, name: "行会委托", material: "灵石", materialCount: 15, hasMaterial: true, reward: "贡献", rewardAmount: 60, canDeliver: false, type: "guild" },
    ];
    return `订单列表已刷新：刷新次数 ${this._smithOrdersRefreshed}`;
  }

  private smithFilter(): string {
    this._smithFilter = "可完成";
    return "材料筛选已应用：仅显示可完成订单";
  }

  private tideStartWave(): string {
    this._tideActive = true;
    this._tideWave = Math.max(1, this._tideWave);
    this.addBattleLog(`魔潮第 ${this._tideWave} 波开战`);
    return "魔潮第一波已开战：技能预告已进入战斗队列";
  }

  private tideWeakness(): string {
    this._tideWeaknessOpen = true;
    return "裂隙领主弱点已展开：暴击构筑推荐生效";
  }

  private tideRewards(): string {
    this._tideRewardPreview = true;
    return "魔潮奖励预览已打开：S 评价额外奖励可见";
  }

  private tideStartTrial(): string {
    this._tideActive = true;
    this._tideWave++;
    this._tideClearCount++;
    this._todayDrops += 2;
    this._shopLingshi += 15;
    this.addBattleLog(`魔潮试炼波次 ${this._tideWave}，获得灵石×15`);
    return `魔潮试炼已推进：波次 ${this._tideWave}`;
  }

  private tideTeam(): string {
    this._tideTeamRecommended = true;
    return "阵容推荐已应用：火雨术与暴击构筑已选中";
  }

  private addBattleLog(msg: string) {
    this._battleLog.push(msg);
    if (this._battleLog.length > 20) this._battleLog.shift();
  }

  getBattleLogText(): string {
    return this._battleLog.length > 0 ? this._battleLog.slice(-3).join("\n") : "暂无战斗记录…";
  }

  getTopBarState() {
    return {
      playerName: this._playerName,
      level: this._playerLevel,
      combatPower: this._combatPower,
      lingshi: this._shopLingshi,
      qiPercent: this._qiPercent,
    };
  }

  getMapBarState() {
    return {
      currentMap: this._currentMap,
      bossStatus: this._bossTracked ? "BOSS 追踪中" : "世界BOSS 暂未出现",
    };
  }

  getForgeCardState() {
    return {
      todayLayers: this._todayLayers > 0 ? String(this._todayLayers) : "--",
      todayDrops: `${this._todayDrops}件`,
      maxCombo: this._maxCombo > 0 ? String(this._maxCombo) : "--",
    };
  }
}
