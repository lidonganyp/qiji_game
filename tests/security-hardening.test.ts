import { describe, expect, it, vi } from "vitest";

vi.mock("wx-server-sdk", () => ({
  default: {
    init: vi.fn(),
    DYNAMIC_CURRENT_ENV: "test-env",
    getWXContext: () => ({ OPENID: "openid_test", APPID: "appid_test", UNIONID: "unionid_test" }),
    database: () => ({
      command: {
        gte: (value: unknown) => value,
        in: (value: unknown) => value,
      },
      collection: () => ({}),
    }),
  },
}));
import { GameManager } from "../client/src/game/GameManager.js";
import { FakeBossCloudFunction } from "../server/cloudfunctions/boss/index.js";
import { FakeDungeonCloudFunction } from "../server/cloudfunctions/dungeon/index.js";
import { FakeRebirthCloudFunction } from "../server/cloudfunctions/rebirth/index.js";
import { FakeSkillCloudFunction } from "../server/cloudfunctions/skill/index.js";
import { FakeSocialCloudFunction } from "../server/cloudfunctions/social/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import { applyDamage, createBossState } from "../shared/domain/boss.js";
import { createEquipmentInstance, createPlayerAssetState } from "../shared/domain/assets.js";
import { attemptRefine } from "../shared/domain/refine.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import type { ClassDefinition } from "../shared/types/class.types.js";
import type { RefineConfig, RebirthConfig, SkillConfig } from "../shared/types/config.types.js";
import type { WorldBoss } from "../shared/types/world.types.js";

const meta: ApiRequestMeta = {
  requestId: "security-test-001",
  roleId: "role_security_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "security",
};

describe("security hardening regressions", () => {
  it("constructs GameManager without reading uninitialized state", () => {
    const manager = new GameManager({
      roleId: meta.roleId,
      classDef: classDef(),
      skillConfigs: [],
      rebirthDefs: [],
      initialLevel: 1,
    });

    expect(manager.snapshot().combatUnit.elementAtk).toEqual({ fire: 1 });
  });

  it("applies VIP and pet combo limits in GameManager", () => {
    const manager = new GameManager({
      roleId: meta.roleId,
      classDef: classDef(),
      skillConfigs: [],
      rebirthDefs: [],
      initialLevel: 1,
    });

    manager.addRecharge(10000);
    manager.addPet("pet_shadow_soul");
    manager.activatePet("pet_shadow_soul");

    expect(manager.getComboLimit()).toBe(40);
    expect(manager.addCombo(60).newCombo).toBe(40);
  });

  it("rejects local trade listing creation for a mismatched seller", () => {
    const manager = new GameManager({
      roleId: meta.roleId,
      classDef: classDef(),
      skillConfigs: [],
      rebirthDefs: [],
      initialLevel: 1,
    });

    const result = manager.createTradeListing(
      "listing_bad_seller",
      "other_role",
      "item_refine_stone",
      "Refine Stone",
      1,
      100,
      "lingshi",
      meta.timestamp,
    );

    expect(result).toEqual({ success: false, reason: "seller_role_mismatch" });
    expect(manager.snapshot().tradeListings).toHaveLength(0);
  });

  it("rejects cloud skill casts before unlock requirements are met", () => {
    const skill = new FakeSkillCloudFunction([lockedSkillConfig()]);
    const result = skill.cast({
      meta,
      skillId: "locked_skill",
      context: {
        comboCount: 99,
        bossHpPercent: 100,
        playerHpPercent: 100,
        playerQiPercent: 100,
        isDungeon: false,
      },
    });

    expect(result).toMatchObject({ ok: false, errorCode: "ERR_SKILL_NOT_UNLOCKED" });
  });

  it("allows rebirth cloud attempts after sandbox player level is set", () => {
    const rebirth = new FakeRebirthCloudFunction([rebirthConfig()]);
    rebirth.setPlayerLevel(meta.roleId, 50);

    const result = rebirth.attempt({ meta, useProtectionCharm: true });

    expect(result.ok).toBe(true);
    expect(result.data?.success).toBe(true);
    expect(result.data?.newLevel).toBe(1);
  });

  it("enforces local trade listing price and daily limits", () => {
    const manager = new GameManager({
      roleId: meta.roleId,
      classDef: classDef(),
      skillConfigs: [],
      rebirthDefs: [],
      initialLevel: 1,
    });

    const lowPrice = manager.createTradeListing(
      "listing_low_price",
      meta.roleId,
      "item_refine_stone",
      "Refine Stone",
      1,
      40,
      "lingshi",
      meta.timestamp,
      { referencePrice: 100 },
    );
    expect(lowPrice).toEqual({ success: false, reason: "price_below_minimum" });

    const limited = manager.createTradeListing(
      "listing_limit",
      meta.roleId,
      "item_refine_stone",
      "Refine Stone",
      1,
      100,
      "lingshi",
      meta.timestamp,
      { activeListingsToday: 3 },
    );
    expect(limited).toEqual({ success: false, reason: "daily_list_limit_reached" });
  });

  it("ignores invalid boss damage and caps applied damage", () => {
    const state = createBossState(bossConfig(), meta.timestamp);

    expect(applyDamage(state, meta.roleId, -100)).toEqual(state);
    const damaged = applyDamage(state, meta.roleId, 20000);

    expect(damaged.hp).toBe(0);
    expect(damaged.damageMap[meta.roleId]).toBe(state.maxHp);
  });

  it("keeps boss reward claiming idempotent", () => {
    const assetStore = new InMemoryAssetStore();
    const boss = new FakeBossCloudFunction([bossConfig()], assetStore);
    const spawn = boss.spawn({ meta, bossId: "WB_TEST" });
    expect(spawn.ok).toBe(true);

    for (let i = 0; i < 10; i += 1) {
      const attack = boss.attack({ meta, bossId: "WB_TEST", power: 999999 });
      expect(attack.ok).toBe(true);
    }

    const first = boss.reward({ meta, bossId: "WB_TEST" });
    const second = boss.reward({ meta, bossId: "WB_TEST" });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.data).toEqual(first.data);
    expect(first.data?.assetApplied).toBe(true);
    expect(assetStore.getSnapshot(meta.roleId).ledger).toHaveLength(2);
  });

  it("updates chat rate limit state after a successful send", () => {
    const social = new FakeSocialCloudFunction();
    social.setProfile(meta.roleId, { level: 99 });
    const first = social.sendChat({ meta, channel: "world", content: "hello" });
    const second = social.sendChat({
      meta: { ...meta, requestId: "security-test-002", timestamp: meta.timestamp + 1000 },
      channel: "world",
      content: "again",
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.errorCode).toBe("cooldown");
  });

  it("enforces chat channel level requirements from the player profile", () => {
    const social = new FakeSocialCloudFunction();

    const blocked = social.sendChat({ meta, channel: "world", content: "hello" });
    social.setProfile(meta.roleId, { level: 20 });
    const allowed = social.sendChat({
      meta: { ...meta, requestId: "security-chat-level-002" },
      channel: "world",
      content: "hello",
    });

    expect(blocked.ok).toBe(false);
    expect(blocked.errorCode).toBe("level_required:20");
    expect(allowed.ok).toBe(true);
  });

  it("requires an entered dungeon run before completing", () => {
    const dungeon = new FakeDungeonCloudFunction();

    const missing = dungeon.complete({ meta, runId: "missing-run" });
    expect(missing.ok).toBe(false);

    const entered = dungeon.enter({ meta, dungeonType: "blood_shadow", layer: "I" });
    expect(entered.ok).toBe(true);

    dungeon.action({
      meta: { ...meta, requestId: "security-test-action", timestamp: meta.timestamp + 10000 },
      runId: entered.data!.runId,
      action: "combo",
    });
    const completed = dungeon.complete({
      meta: { ...meta, requestId: "security-test-complete", timestamp: meta.timestamp + 20000 },
      runId: entered.data!.runId,
    });
    const duplicate = dungeon.complete({
      meta: {
        ...meta,
        requestId: "security-test-complete-duplicate",
        timestamp: meta.timestamp + 30000,
      },
      runId: entered.data!.runId,
    });

    expect(completed.ok).toBe(true);
    expect(completed.data?.runId).toBe(entered.data!.runId);
    expect(duplicate.ok).toBe(true);
    expect(duplicate.data).toEqual(completed.data);
  });

  it("keeps dead boss state visible for reward settlement", () => {
    const boss = new FakeBossCloudFunction([bossConfig()]);
    expect(boss.spawn({ meta, bossId: "WB_TEST" }).ok).toBe(true);

    for (let i = 0; i < 10; i += 1) {
      boss.attack({ meta, bossId: "WB_TEST", power: 999999 });
    }

    const state = boss.state({ meta, bossId: "WB_TEST" });

    expect(state.ok).toBe(true);
    expect(state.data?.boss?.status).toBe("dead");
  });

  it("consumes refine currency costs", () => {
    const state = createPlayerAssetState(meta.roleId);
    state.balances.item_lingshi = 100;
    state.inventory = [{ itemId: "item_refine_stone", amount: 2, bindRule: "bound" }];
    state.equipment = [
      createEquipmentInstance({
        equipId: "equip_refine_currency_001",
        tierId: "equip_tier_001",
        slot: "main_weapon",
        quality: "orange",
        levelReq: 1,
        bindRule: "bound",
      }),
    ];

    const result = attemptRefine({
      state,
      equipId: "equip_refine_currency_001",
      targetLevel: 1,
      config: refineConfig(),
      operationId: "refine:currency-cost",
      seed: "refine:currency-cost",
      createdAt: meta.timestamp,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.state.balances.item_lingshi).toBe(90);
    expect(
      result.ok &&
        result.ledgerEntries.some(
          (entry) => entry.itemId === "item_lingshi" && entry.amount === -10,
        ),
    ).toBe(true);
  });
});

function classDef(): ClassDefinition {
  return {
    classId: "class_sword_001",
    name: "Sword",
    mainAttr: "strength",
    attackType: "physical",
    baseAttrs: {
      strength: 25,
      intelligence: 8,
      agility: 10,
      stamina: 18,
      spirit: 12,
      hp: 360,
      qi: 120,
    },
    growthAttrs: {
      strength: 2,
      intelligence: 0.3,
      agility: 0.5,
      stamina: 1.8,
      spirit: 1,
      hp: 36,
      qi: 10,
    },
    skillIds: [],
    descriptionKey: "class.sword.desc",
  };
}

function bossConfig(): WorldBoss {
  return {
    bossId: "WB_TEST",
    name: "Test Boss",
    level: 1,
    maxHp: 10000,
    appearanceDesc: "test",
    statTraits: "test",
    phases: [{ hpPercent: 50, skillName: "phase", skillDesc: "phase" }],
    spawnSchedule: { times: ["12:00"] },
    surviveMinutes: 30,
    dropSystem: {
      participationRewards: ["boss_token_01"],
      rankRewards: [{ topN: 1, bonusDropRate: 1, bonusItems: ["orange_equip_fragment"] }],
      lastHitRewards: [],
    },
  };
}

function refineConfig(): RefineConfig {
  return {
    table: "refine_config",
    refineLevel: 1,
    successRate: 1,
    costItems: [{ itemId: "item_refine_stone", amount: 1 }],
    costCurrency: { item_lingshi: 10 },
    failRule: "keep",
  };
}

function lockedSkillConfig(): SkillConfig {
  return {
    table: "skill_config",
    skillId: "locked_skill",
    classId: "class_sword_001",
    name: "Locked Skill",
    skillType: "active",
    effectType: "direct_damage",
    unlockCondition: "level",
    unlockValue: 80,
    maxLevel: 5,
    baseEffect: { damageMultiplier: 2 },
    perLevelGrowth: {},
    cooldownSec: 0,
    triggerCondition: { type: "combo_threshold", value: 10 },
    descriptionKey: "skill.locked",
  };
}

function rebirthConfig(): RebirthConfig {
  return {
    table: "rebirth_config",
    rebirthLevel: 1,
    name: "First Rebirth",
    levelRequirement: 50,
    equipRequirement: "any",
    pillCost: 0,
    attrBonus: 100,
    comboLimit: 20,
    unlockMaps: ["M02"],
    successRate: 1,
    expMultiplier: 1.2,
  };
}
