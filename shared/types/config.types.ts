export interface ConfigRecord {
  table: string;
  [key: string]: unknown;
}

export interface ForgeStageConfig extends ConfigRecord {
  table: "forge_stage_config";
  stageId: string;
  stageNo: number;
  mapId: string;
  monsterGroupId: string;
  bossId?: string;
  dropGroupId: string;
  choicePoolId: string;
  durationSec: number;
  entryCost?: Array<{ itemId: string; amount: number }>;
  unlockCond?: Record<string, unknown>;
  firstClearRewards?: Array<{ itemId: string; amount: number }>;
  failRule?: "keep_bound_materials" | "no_reward" | "partial_reward";
}

export interface ForgeChoiceConfig extends ConfigRecord {
  table: "forge_choice_config";
  choiceId: string;
  poolId: string;
  choiceType: "attack" | "defense" | "drop" | "refine" | "utility";
  weight: number;
  effect: Record<string, unknown>;
  textKey: string;
  recommendRule?: Record<string, unknown>;
  durationScope?: "current_run" | "today" | "tutorial_only";
}

export interface DropGroupConfig extends ConfigRecord {
  table: "drop_group_config";
  dropGroupId: string;
  entries: Array<{
    itemId: string;
    weight: number;
    minAmount?: number;
    maxAmount?: number;
    bindRule?: "bound" | "unbound" | "inherit_source";
  }>;
}

export interface RefineConfig extends ConfigRecord {
  table: "refine_config";
  refineLevel: number;
  successRate: number;
  costItems: Array<{
    itemId: string;
    amount: number;
  }>;
  costCurrency: Record<string, number>;
  failRule: "keep" | "downgrade" | "reset" | "break_protected";
  blessRequired?: number;
}

export interface ShopConfig extends ConfigRecord {
  table: "shop_config";
  productId: string;
  price: number;
  currencyType: "cny" | "xianyu" | "bound_xianyu" | "lingshi" | "guild_contribution" | "merit";
  items: Array<{
    itemId: string;
    amount: number;
  }>;
  payType: "iap" | "in_game_currency" | "free";
}

export interface ShareTemplateConfig extends ConfigRecord {
  table: "share_template_config";
  templateId: string;
  shareType: "equipment" | "refine" | "boss_first_kill" | "weekly_report" | "season";
  titleKey: string;
  bodyTemplateKey: string;
  imageAssetKey?: string;
  allowedChannels: Array<"wechat_session" | "wechat_timeline" | "in_game_chat" | "save_image">;
  sensitiveCheck?: boolean;
  maxLength?: number;
}

export interface TextConfig extends ConfigRecord {
  table: "text_config";
  textKey: string;
  locale: "zh-CN" | "zh-TW" | "en";
  value: string;
  module: string;
  version: string;
}

export interface SkillConfig extends ConfigRecord {
  table: "skill_config";
  skillId: string;
  classId: string;
  name: string;
  skillType: "basic_trigger" | "passive" | "active" | "dungeon" | "ultimate";
  effectType:
    | "direct_damage"
    | "aoe_clear"
    | "drop_enhance"
    | "survival"
    | "element_control"
    | "growth_passive";
  unlockCondition: "initial" | "level" | "rebirth" | "quest";
  unlockValue: number;
  maxLevel: number;
  baseEffect: Record<string, number>;
  perLevelGrowth: Record<string, number>;
  cooldownSec: number;
  triggerCondition: {
    type: "combo_threshold" | "boss_phase" | "hp_threshold" | "qi_threshold" | "manual" | "passive";
    value?: number;
  };
  descriptionKey: string;
}

export interface ClassConfig extends ConfigRecord {
  table: "class_config";
  classId: string;
  name: string;
  baseAttrs: Record<string, number>;
  growthAttrs: Record<string, number>;
  mainAttr: "strength" | "intelligence" | "agility" | "stamina" | "spirit" | "all";
  skillIds: string[];
}

export interface RebirthConfig extends ConfigRecord {
  table: "rebirth_config";
  rebirthLevel: number;
  name: string;
  levelRequirement: number;
  equipRequirement: string;
  pillCost: number;
  attrBonus: number;
  comboLimit: number;
  unlockMaps: string[];
  successRate: number;
  expMultiplier: number;
}

export interface EquipmentAffixConfig extends ConfigRecord {
  table: "equipment_affix_config";
  affixId: string;
  quality: "white" | "green" | "blue" | "purple" | "orange" | "red";
  statType: string;
  minValue: number;
  maxValue: number;
  weight: number;
  buildTag: string;
  stackable: boolean;
}

export interface EquipmentBuildConfig extends ConfigRecord {
  table: "equipment_build_config";
  buildId: string;
  buildType?: "crit" | "leech" | "fire_rain" | "counter" | "loot" | "refine";
  buildNameKey: string;
  requiredAffixes: string[];
  requiredSlots?: string[];
  minAffixCount?: number;
  effects: Record<string, number>;
  shareTagKey: string;
  recommendRule?: Record<string, unknown>;
  riskControl: {
    requireEconomicSimulation: boolean;
    maxDropIncrease: number;
    allowUnboundAssetBoost: boolean;
  };
}

export interface MonsterConfig extends ConfigRecord {
  table: "monster_config";
  monsterId: string;
  monsterType: "normal" | "elite" | "boss";
  mapId: string;
  level: number;
  element: string;
  skills: string[];
  dropGroupId: string;
  hp: number;
  atk: number;
  def: number;
}
