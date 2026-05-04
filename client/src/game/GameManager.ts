import type { ApiRequestMeta } from "../../../shared/types/api.types.js";
import type { CombatUnit, CombatResult, CombatInput } from "../../../shared/domain/combat.js";
import type { SkillConfig, SkillState, SkillCastContext, SkillCastEffect } from "../../../shared/types/skill.types.js";
import type { ClassDefinition, PlayerClass, PlayerAttrs } from "../../../shared/types/class.types.js";
import type { RebirthDefinition, RebirthState } from "../../../shared/types/rebirth.types.js";
import type { ElementType, ElementState, ElementDamageCalc } from "../../../shared/types/element.types.js";
import type { QiState } from "../../../shared/types/qi.types.js";
import type { EquipmentSchool, EquipmentSchoolState, SchoolBonus } from "../../../shared/types/school.types.js";
import type { DailyTaskState, DailyTaskProgress, OfflineGainState } from "../../../shared/types/daily.types.js";
import type { AchievementState, CheckInState, BattlePassState } from "../../../shared/types/achieve.types.js";
import type { PlayerAssetState } from "../../../shared/types/asset.types.js";
import type { WingState } from "../../../shared/types/wing.types.js";
import type { PetState } from "../../../shared/types/pet.types.js";
import type { MountState } from "../../../shared/types/mount.types.js";
import type { VipState } from "../../../shared/types/vip.types.js";
import type { MailState, MailType } from "../../../shared/types/mail.types.js";
import type { TradeListing } from "../../../shared/types/trade.types.js";
import type { LeaderboardState, LeaderboardType } from "../../../shared/types/leaderboard.types.js";

import {
  createDefaultCombatUnit,
  resolveCombat,
  calculateCombatPower,
  getElementWeaknessMultiplier
} from "../../../shared/domain/combat.js";

import {
  createSkillState,
  unlockSkill,
  canUpgradeSkill,
  getUpgradeCost,
  getSkillEffect,
  checkTrigger,
  castSkill,
  cleanupExpiredBuffs,
  getActiveBuffEffects
} from "../../../shared/domain/skill.js";

import {
  createPlayerClass,
  calculateAttrs,
  calculateBattleScore
} from "../../../shared/domain/class.js";

import {
  createRebirthState,
  canRebirth,
  attemptRebirth,
  getComboLimit
} from "../../../shared/domain/rebirth.js";

import {
  createElementState,
  getElementDef,
  calcElementDamage,
  addElementExp
} from "../../../shared/domain/element.js";

import {
  createQiState,
  getSkillQiCost,
  canAffordQi,
  consumeQi,
  regenQi,
  getQiPercentage
} from "../../../shared/domain/qi.js";

import {
  createSchoolState,
  calcSchoolCounts,
  getActiveBonuses
} from "../../../shared/domain/school.js";

import {
  createDailyTaskState,
  createOfflineGainState,
  updateTaskProgress,
  claimTaskReward,
  resetDailyTasks,
  calcOfflineGains
} from "../../../shared/domain/daily.js";

import {
  createAchievementState,
  createCheckInState,
  createBattlePassState,
  updateAchievement,
  setAchievementProgress,
  checkIn,
  addBattlePassExp,
  claimBattlePassReward
} from "../../../shared/domain/achieve.js";

import {
  createPlayerAssetState,
  grantRewards
} from "../../../shared/domain/assets.js";

import {
  createWingState,
  getWingsForClass,
  attemptWingUpgrade,
  getWingDefinition
} from "../../../shared/domain/wing.js";

import {
  createPetState,
  addPet,
  activatePet,
  deactivatePet,
  upgradePet,
  getActivePetBonuses
} from "../../../shared/domain/pet.js";

import {
  createMountState,
  addMount,
  activateMount,
  deactivateMount,
  upgradeMount,
  getActiveMountBonuses
} from "../../../shared/domain/mount.js";

import {
  createVipState,
  addRecharge,
  getComboLimit as getVipComboLimit
} from "../../../shared/domain/vip.js";

import {
  createMailState,
  sendMail,
  claimAllAttachments,
  deleteMail,
  getUnreadCount
} from "../../../shared/domain/mail.js";

import {
  createTradeListing,
  buyFromListing,
  cancelListing,
  expireListings,
  getDailyListLimit,
  isTradeLocked,
  validateTradePrice
} from "../../../shared/domain/trade.js";

import {
  createLeaderboardState,
  updateLeaderboard,
  queryLeaderboard
} from "../../../shared/domain/leaderboard.js";

export interface GameState {
  roleId: string;
  playerClass: PlayerClass;
  skillState: SkillState;
  rebirthState: RebirthState;
  elementState: ElementState;
  qiState: QiState;
  schoolState: EquipmentSchoolState;
  dailyTaskState: DailyTaskState;
  achievementState: AchievementState;
  checkInState: CheckInState;
  battlePassState: BattlePassState;
  assetState: PlayerAssetState;
  offlineState: OfflineGainState;
  wingState: WingState;
  petState: PetState;
  mountState: MountState;
  vipState: VipState;
  mailState: MailState;
  tradeListings: TradeListing[];
  leaderboardStates: Record<string, LeaderboardState>;
  combatUnit: CombatUnit;
  comboCount: number;
  totalChops: number;
  totalBossKills: number;
  totalDungeonClears: number;
}

export interface GameConfig {
  roleId: string;
  classDef: ClassDefinition;
  skillConfigs: SkillConfig[];
  rebirthDefs: RebirthDefinition[];
  initialLevel: number;
}

export class GameManager {
  private state: GameState;
  private skillConfigs: SkillConfig[];
  private rebirthDefs: RebirthDefinition[];
  private classDef: ClassDefinition;

  constructor(config: GameConfig) {
    this.classDef = config.classDef;
    this.skillConfigs = config.skillConfigs;
    this.rebirthDefs = config.rebirthDefs;

    const playerClass = createPlayerClass(config.classDef, config.initialLevel);
    const elementState = createElementState();
    const qiState = createQiState(playerClass.attrs.qi, 2);

    this.state = {
      roleId: config.roleId,
      playerClass,
      skillState: createSkillState(),
      rebirthState: createRebirthState(),
      elementState,
      qiState,
      schoolState: createSchoolState(),
      dailyTaskState: createDailyTaskState(),
      achievementState: createAchievementState(),
      checkInState: createCheckInState(),
      battlePassState: createBattlePassState("season_001"),
      assetState: createPlayerAssetState(config.roleId),
      offlineState: createOfflineGainState(),
      wingState: createWingState(),
      petState: createPetState(),
      mountState: createMountState(),
      vipState: createVipState(),
      mailState: createMailState(),
      tradeListings: [],
      leaderboardStates: {
        power: createLeaderboardState("power"),
        level: createLeaderboardState("level"),
        wealth: createLeaderboardState("wealth"),
        guild: createLeaderboardState("guild")
      },
      combatUnit: this.buildCombatUnit(playerClass, elementState.activeElement),
      comboCount: 0,
      totalChops: 0,
      totalBossKills: 0,
      totalDungeonClears: 0
    };
  }

  snapshot(): GameState {
    return JSON.parse(JSON.stringify(this.state));
  }

  getComboLimit(): number {
    return getComboLimit(
      this.state.rebirthState,
      getVipComboLimit(this.state.vipState),
      getActivePetBonuses(this.state.petState).comboLimitBonus,
      0
    );
  }

  addCombo(count: number): { newCombo: number; triggeredSkills: SkillCastEffect[] } {
    this.state.comboCount = Math.min(this.state.comboCount + count, this.getComboLimit());
    this.state.totalChops += count;

    this.updateDailyTask("daily_chop_100", count);
    this.updateDailyTask("daily_chop_300", count);
    if (this.state.comboCount >= 50) {
      this.updateDailyTask("daily_combo_50", 1);
    }

    this.updateAchievement("ach_total_chops", count);
    if (this.state.comboCount > 0) {
      this.setAchievementProgress("ach_max_combo", this.state.comboCount);
    }

    const triggeredSkills = this.checkAndCastSkills({
      comboCount: this.state.comboCount,
      bossHpPercent: 100,
      playerHpPercent: (this.state.combatUnit.hp / this.state.combatUnit.maxHp) * 100,
      playerQiPercent: getQiPercentage(this.state.qiState) * 100,
      isDungeon: false
    });

    return { newCombo: this.state.comboCount, triggeredSkills };
  }

  fightMonster(monster: CombatUnit, seed: string): CombatResult {
    const elementMult = getElementWeaknessMultiplier(
      this.state.elementState.activeElement,
      Object.keys(monster.elementRes)[0] ?? "none"
    );

    const adjustedMonster = { ...monster };
    if (elementMult > 1.0) {
      adjustedMonster.def = Math.floor(adjustedMonster.def * 0.7);
    }

    const input: CombatInput = {
      player: { ...this.state.combatUnit },
      monster: adjustedMonster,
      seed,
      maxTurns: 100,
      playerAttackInterval: 1,
      monsterAttackInterval: 2
    };

    const result = resolveCombat(input);
    this.state.combatUnit.hp = result.playerHpRemaining;

    if (result.winner === "player") {
      this.state.totalBossKills += 1;
      this.updateDailyTask("daily_boss_1", 1);
      this.updateDailyTask("weekly_boss_5", 1);
      this.updateAchievement("ach_boss_kills", 1);
    }

    return result;
  }

  completeDungeon(): void {
    this.state.totalDungeonClears += 1;
    this.updateDailyTask("daily_dungeon_1", 1);
    this.updateDailyTask("daily_dungeon_3", 1);
    this.updateDailyTask("weekly_dungeon_10", 1);
    this.updateAchievement("ach_dungeon_clears", 1);
  }

  unlockSkill(skillId: string): boolean {
    const config = this.skillConfigs.find((s) => s.skillId === skillId);
    if (!config) return false;

    this.state.skillState = unlockSkill(this.state.skillState, config, Date.now());
    return true;
  }

  upgradeSkill(skillId: string): { success: boolean; newLevel?: number; cost?: ReturnType<typeof getUpgradeCost> } {
    const config = this.skillConfigs.find((s) => s.skillId === skillId);
    if (!config) return { success: false };

    if (!canUpgradeSkill(this.state.skillState, config)) {
      return { success: false };
    }

    const skill = this.state.skillState.skills.find((s) => s.skillId === skillId)!;
    const cost = getUpgradeCost(config, skill.level);

    if (this.state.assetState.balances.xiwei < cost.xiwei) {
      return { success: false, cost };
    }

    this.state.assetState.balances.xiwei -= cost.xiwei;
    skill.level += 1;

    return { success: true, newLevel: skill.level, cost };
  }

  attemptRebirth(useProtection: boolean, seed: string): { success: boolean; newState: RebirthState } {
    const nextLevel = this.state.rebirthState.rebirthLevel + 1;
    const def = this.rebirthDefs.find((d) => d.rebirthLevel === nextLevel);
    if (!def) return { success: false, newState: this.state.rebirthState };

    const check = canRebirth(
      this.state.rebirthState,
      def,
      this.state.playerClass.level,
      true
    );

    if (!check.can) return { success: false, newState: this.state.rebirthState };

    const result = attemptRebirth(this.state.rebirthState, def, useProtection, seed);
    if (result.success) {
      this.state.rebirthState = result.newState;
      this.state.playerClass.rebirth = result.newState.rebirthLevel;
      this.state.playerClass.attrs = calculateAttrs(
        this.classDef,
        this.state.playerClass.level,
        result.newState.totalAttrBonus
      );
      this.state.combatUnit = this.buildCombatUnit(
        this.state.playerClass,
        this.state.elementState.activeElement
      );
      this.updateAchievement("ach_rebirth_count", 1);
    }

    return result;
  }

  switchElement(element: ElementType): boolean {
    const def = getElementDef(element);
    if (!def) return false;

    this.state.elementState.activeElement = element;
    return true;
  }

  addElementExp(element: ElementType, exp: number): ElementState {
    this.state.elementState = addElementExp(this.state.elementState, element, exp);
    return this.state.elementState;
  }

  useSkill(skillId: string, context: SkillCastContext): SkillCastEffect[] {
    const config = this.skillConfigs.find((s) => s.skillId === skillId);
    if (!config) return [];

    const owned = this.state.skillState.skills.find((s) => s.skillId === skillId);
    if (!owned || owned.level <= 0) return [];

    const qiCost = getSkillQiCost(skillId, owned.level);
    if (!canAffordQi(this.state.qiState, qiCost)) return [];

    this.state.qiState = consumeQi(this.state.qiState, qiCost);
    const result = castSkill(config, this.state.skillState, context, Date.now());
    this.state.skillState = result.state;

    return result.effects;
  }

  regenQi(elapsedSec: number): void {
    this.state.qiState = regenQi(this.state.qiState, elapsedSec);
  }

  updateEquipmentSchools(
    equipmentSchools: { equipmentId: string; schools: EquipmentSchool[] }[]
  ): void {
    const counts = calcSchoolCounts(equipmentSchools);
    const bonuses = getActiveBonuses(counts);
    this.state.schoolState = { equippedSchools: counts, activeBonuses: bonuses };
  }

  claimDailyTask(taskId: string): { success: boolean; rewards?: { exp: number; gold: number; items: { itemId: string; amount: number }[] } } {
    const result = claimTaskReward(this.state.dailyTaskState, taskId);
    if (!result.definition) return { success: false };

    this.state.dailyTaskState = result.state;
    this.addBattlePassExp(result.definition.activityPoints * 10);

    return {
      success: true,
      rewards: {
        exp: result.definition.rewardExp,
        gold: result.definition.rewardGold,
        items: result.definition.rewardItems
      }
    };
  }

  doCheckIn(): { success: boolean; reward?: { day: number; rewards: { itemId: string; amount: number }[]; isSpecial: boolean } } {
    const result = checkIn(this.state.checkInState, Date.now());
    if (!result.reward) return { success: false };

    this.state.checkInState = result.state;
    return {
      success: true,
      reward: {
        day: result.reward.day,
        rewards: result.reward.rewards,
        isSpecial: result.reward.isSpecial
      }
    };
  }

  claimBattlePassReward(level: number, passType: "free" | "premium"): { itemId: string; amount: number }[] {
    const result = claimBattlePassReward(this.state.battlePassState, level, passType);
    this.state.battlePassState = result.state;
    return result.rewards;
  }

  calcOfflineGains(nowMs: number): { expGained: number; goldGained: number; offlineSec: number } {
    return calcOfflineGains(this.state.offlineState, nowMs, 1000, 500);
  }

  tick(nowMs: number): void {
    this.state.dailyTaskState = resetDailyTasks(this.state.dailyTaskState, nowMs);
    this.state.skillState = cleanupExpiredBuffs(this.state.skillState, nowMs);
    this.state.tradeListings = expireListings(this.state.tradeListings, nowMs);
  }

  getAvailableWings() {
    return getWingsForClass(this.classDef.classId);
  }

  attemptWingUpgrade(targetWingId: string, seed: number) {
    return attemptWingUpgrade(this.state.wingState, targetWingId, seed);
  }

  equipWing(wingId: string): boolean {
    const wing = getWingDefinition(wingId);
    if (!wing) return false;
    this.state.wingState = { ...this.state.wingState, wingId, equipped: true };
    return true;
  }

  addPet(petId: string): boolean {
    const prevCount = this.state.petState.pets.length;
    this.state.petState = addPet(this.state.petState, petId);
    return this.state.petState.pets.length > prevCount;
  }

  activatePet(petId: string): boolean {
    const prev = this.state.petState.activePetId;
    this.state.petState = activatePet(this.state.petState, petId);
    return this.state.petState.activePetId !== prev;
  }

  deactivatePet(): void {
    this.state.petState = deactivatePet(this.state.petState);
  }

  upgradePet(petId: string) {
    const result = upgradePet(this.state.petState, petId);
    if (result) {
      this.state.petState = result.state;
    }
    return result;
  }

  getPetBonuses() {
    return getActivePetBonuses(this.state.petState);
  }

  addMount(mountId: string): boolean {
    const prevCount = this.state.mountState.mounts.length;
    this.state.mountState = addMount(this.state.mountState, mountId);
    return this.state.mountState.mounts.length > prevCount;
  }

  activateMount(mountId: string): boolean {
    const prev = this.state.mountState.activeMountId;
    this.state.mountState = activateMount(this.state.mountState, mountId);
    return this.state.mountState.activeMountId !== prev;
  }

  deactivateMount(): void {
    this.state.mountState = deactivateMount(this.state.mountState);
  }

  upgradeMount(mountId: string) {
    const result = upgradeMount(this.state.mountState, mountId);
    if (result) {
      this.state.mountState = result.state;
    }
    return result;
  }

  getMountBonuses() {
    return getActiveMountBonuses(this.state.mountState);
  }

  addRecharge(amount: number) {
    const result = addRecharge(this.state.vipState, amount);
    this.state.vipState = result.state;
    return result;
  }

  getVipComboLimit(): number {
    return getVipComboLimit(this.state.vipState);
  }

  sendPlayerMail(
    mailType: MailType,
    senderName: string,
    subject: string,
    body: string,
    attachments: { itemId: string; amount: number }[],
    nowMs: number
  ) {
    const result = sendMail(this.state.mailState, mailType, senderName, subject, body, attachments, nowMs);
    this.state.mailState = result.state;
    return result;
  }

  claimAllAttachments() {
    const result = claimAllAttachments(this.state.mailState);
    this.state.mailState = result.state;
    return result;
  }

  deleteMail(mailId: string): boolean {
    const prevCount = this.state.mailState.mails.length;
    this.state.mailState = deleteMail(this.state.mailState, mailId);
    return this.state.mailState.mails.length < prevCount;
  }

  getUnreadCount(): number {
    return getUnreadCount(this.state.mailState);
  }

  createTradeListing(
    listingId: string,
    sellerRoleId: string,
    itemId: string,
    itemName: string,
    quantity: number,
    price: number,
    currency: "xianyu_unbound" | "lingshi",
    nowMs: number,
    options?: {
      referencePrice?: number;
      accountCreatedAt?: number;
      activeListingsToday?: number;
    }
  ): { success: true; listing: TradeListing } | { success: false; reason: string } {
    if (sellerRoleId !== this.state.roleId) {
      return { success: false, reason: "seller_role_mismatch" };
    }
    if (this.state.tradeListings.some((listing) => listing.listingId === listingId)) {
      return { success: false, reason: "duplicate_listing_id" };
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return { success: false, reason: "invalid_quantity" };
    }
    if (!Number.isInteger(price) || price <= 0) {
      return { success: false, reason: "invalid_price" };
    }
    if (options?.accountCreatedAt !== undefined && isTradeLocked(options.accountCreatedAt, nowMs)) {
      return { success: false, reason: "trade_locked" };
    }
    if (options?.referencePrice !== undefined) {
      const priceCheck = validateTradePrice(price, options.referencePrice);
      if (!priceCheck.valid) {
        return { success: false, reason: priceCheck.reason ?? "invalid_price" };
      }
    }

    const listedToday = options?.activeListingsToday
      ?? this.state.tradeListings.filter((listing) => listing.sellerRoleId === sellerRoleId && listing.status === "active").length;
    if (listedToday >= getDailyListLimit(this.state.vipState.vipLevel)) {
      return { success: false, reason: "daily_list_limit_reached" };
    }

    const listing = createTradeListing(listingId, sellerRoleId, itemId, itemName, quantity, price, currency, nowMs);
    if (!listing) {
      return { success: false, reason: "invalid_listing" };
    }
    this.state.tradeListings.push(listing);
    return { success: true, listing };
  }

  buyFromListing(listingId: string, buyerRoleId: string) {
    const listing = this.state.tradeListings.find((l) => l.listingId === listingId);
    if (!listing) return { success: false, tax: 0, reason: "not_found" as const };
    const result = buyFromListing(listing, buyerRoleId);
    if (result.success) {
      this.state.tradeListings = this.state.tradeListings.map((l) =>
        l.listingId === listingId ? { ...l, status: "sold" as const } : l
      );
    }
    return result;
  }

  cancelTradeListing(listingId: string, roleId: string) {
    const listing = this.state.tradeListings.find((l) => l.listingId === listingId);
    if (!listing) return { success: false, reason: "not_found" as const };
    const result = cancelListing(listing, roleId);
    if (result.success) {
      this.state.tradeListings = this.state.tradeListings.map((l) =>
        l.listingId === listingId ? { ...l, status: "cancelled" as const } : l
      );
    }
    return result;
  }

  updateLeaderboard(
    type: LeaderboardType,
    roleId: string,
    roleName: string,
    value: number,
    guildName?: string
  ) {
    const state = this.state.leaderboardStates[type];
    if (!state) return null;
    const result = updateLeaderboard(state, roleId, roleName, value, guildName);
    this.state.leaderboardStates[type] = result.state;
    return result;
  }

  queryLeaderboard(type: LeaderboardType, roleId: string, page: number, pageSize: number) {
    const state = this.state.leaderboardStates[type];
    if (!state) return { entries: [], myRank: 0, myValue: 0, total: 0, page: 1 };
    return queryLeaderboard(state, roleId, page, pageSize);
  }

  private buildCombatUnit(playerClass: PlayerClass, activeElement: ElementType): CombatUnit {
    const attrs = playerClass.attrs;
    const isMagical = this.classDef.attackType === "magical";
    const isHybrid = this.classDef.attackType === "hybrid";

    const atk = isMagical
      ? 0
      : isHybrid
        ? Math.floor(attrs.strength * 2.25)
        : Math.floor(attrs.strength * 4.5);

    const matk = isMagical
      ? Math.floor(attrs.intelligence * 4.5)
      : isHybrid
        ? Math.floor(attrs.intelligence * 2.25)
        : 0;

    return createDefaultCombatUnit({
      hp: attrs.hp,
      maxHp: attrs.hp,
      atk,
      matk,
      def: Math.floor(attrs.stamina * 1),
      critRate: 0.05 + attrs.agility * 0.001,
      critDmg: 1.5,
      leechRate: 0,
      elementAtk: { [activeElement]: 1 },
      elementRes: {}
    });
  }

  private checkAndCastSkills(context: SkillCastContext): SkillCastEffect[] {
    const effects: SkillCastEffect[] = [];
    const now = Date.now();

    for (const config of this.skillConfigs) {
      const owned = this.state.skillState.skills.find((s) => s.skillId === config.skillId);
      if (!owned || owned.level <= 0) continue;

      if (checkTrigger(config, context, this.state.skillState, now)) {
        const qiCost = getSkillQiCost(config.skillId, owned.level);
        if (canAffordQi(this.state.qiState, qiCost)) {
          this.state.qiState = consumeQi(this.state.qiState, qiCost);
          const result = castSkill(config, this.state.skillState, context, now);
          this.state.skillState = result.state;
          effects.push(...result.effects);
        }
      }
    }

    return effects;
  }

  private updateDailyTask(taskId: string, increment: number): void {
    const result = updateTaskProgress(this.state.dailyTaskState, taskId, increment);
    this.state.dailyTaskState = result.state;
  }

  private updateAchievement(achievementId: string, increment: number): void {
    const result = updateAchievement(this.state.achievementState, achievementId, increment);
    this.state.achievementState = result.state;
  }

  private setAchievementProgress(achievementId: string, value: number): void {
    const result = setAchievementProgress(this.state.achievementState, achievementId, value);
    this.state.achievementState = result.state;
  }

  private addBattlePassExp(exp: number): void {
    const result = addBattlePassExp(this.state.battlePassState, exp);
    this.state.battlePassState = result.state;
  }
}
