import { describe, expect, it, vi } from "vitest";
import { BossVm } from "../client/src/store/bossVm.js";
import type { BossAdapter } from "../client/src/store/bossVm.js";
import { DungeonVm } from "../client/src/store/dungeonVm.js";
import type { DungeonAdapter } from "../client/src/store/dungeonVm.js";
import { SocialVm } from "../client/src/store/socialVm.js";
import type { SocialAdapter } from "../client/src/store/socialVm.js";
import { CombatVm } from "../client/src/store/combatVm.js";
import type { CombatAdapter } from "../client/src/store/combatVm.js";
import { SkillVm } from "../client/src/store/skillVm.js";
import type { SkillAdapter } from "../client/src/store/skillVm.js";
import { EquipmentVm } from "../client/src/store/equipmentVm.js";
import type { EquipmentAdapter } from "../client/src/store/equipmentVm.js";
import { PaymentVm } from "../client/src/store/paymentVm.js";
import type { PaymentAdapter } from "../client/src/store/paymentVm.js";
import type { ApiRequestMeta, ApiResult } from "../shared/types/api.types.js";
import type { BossState } from "../shared/domain/boss.js";
import type {
  DungeonEnterResponse,
  DungeonActionResult,
  DungeonCompleteResponse,
} from "../shared/types/dungeon.types.js";
import type {
  ChatSendResponse,
  ChatMessage,
  ChatChannel,
  FriendInfo,
  FriendStatus,
} from "../shared/types/social.types.js";
import type { CombatResult, CombatUnit } from "../shared/domain/combat.js";
import type {
  SkillListResponse,
  SkillUpgradeResponse,
  SkillCastResponse,
  SkillUpgradeCost,
  SkillEffectValue,
  PlayerSkill,
} from "../shared/types/skill.types.js";
import type {
  EquipmentListResponse,
  EquipmentMutationResponse,
  EquipmentDecomposeResponse,
} from "../shared/types/equipment.types.js";
import type {
  EquipmentInstance,
  EquipmentSlotView,
  InventorySummary,
  AssetStack,
} from "../shared/types/asset.types.js";
import type { ShopPayCreateResponse } from "../shared/types/payment.types.js";

const meta: ApiRequestMeta = {
  requestId: "req_001",
  roleId: "test_role",
  configVersion: "1",
  timestamp: Date.now(),
  nonce: "abc",
};
const metaFactory = () => meta;

function ok<T>(data: T): ApiResult<T> {
  return { ok: true as const, data, errorCode: undefined };
}
function err(code: string): ApiResult<never> {
  return { ok: false as const, data: undefined, errorCode: code };
}

describe("BossVm", () => {
  const bossState: BossState = {
    bossId: "WB001",
    hp: 10000,
    maxHp: 10000,
    currentPhase: 0,
    participants: 0,
    damageMap: {},
    startedAt: Date.now(),
    expiresAt: Date.now() + 30 * 60 * 1000,
    status: "alive",
  };

  it("spawns a boss", () => {
    const adapter: BossAdapter = {
      spawn: vi.fn(() => ok({ boss: bossState })),
      attack: vi.fn(),
      state: vi.fn(),
      reward: vi.fn(),
    };
    const vm = new BossVm(adapter, metaFactory);
    const result = vm.spawn("WB001");
    expect(result.status).toBe("spawned");
    expect(result.boss).not.toBeNull();
    expect(result.boss!.bossId).toBe("WB001");
  });

  it("attacks and transitions to fighting", () => {
    const damagedState = {
      ...bossState,
      hp: 9000,
      participants: 1,
      damageMap: { test_role: 1000 },
    };
    const adapter: BossAdapter = {
      spawn: vi.fn(() => ok({ boss: bossState })),
      attack: vi.fn(() => ok({ boss: damagedState, damageDealt: 1000 })),
      state: vi.fn(),
      reward: vi.fn(),
    };
    const vm = new BossVm(adapter, metaFactory);
    vm.spawn("WB001");
    const result = vm.attack("WB001", 1000);
    expect(result.status).toBe("fighting");
    expect(result.boss!.hp).toBe(9000);
  });

  it("transitions to dead when boss hp is 0", () => {
    const deadState = {
      ...bossState,
      hp: 0,
      status: "dead" as const,
      participants: 1,
      damageMap: { test_role: 10000 },
    };
    const adapter: BossAdapter = {
      spawn: vi.fn(() => ok({ boss: bossState })),
      attack: vi.fn(() => ok({ boss: deadState, damageDealt: 10000 })),
      state: vi.fn(),
      reward: vi.fn(),
    };
    const vm = new BossVm(adapter, metaFactory);
    vm.spawn("WB001");
    const result = vm.attack("WB001", 10000);
    expect(result.status).toBe("dead");
  });

  it("handles error from adapter", () => {
    const adapter: BossAdapter = {
      spawn: vi.fn(() => err("boss_not_found")),
      attack: vi.fn(),
      state: vi.fn(),
      reward: vi.fn(),
    };
    const vm = new BossVm(adapter, metaFactory);
    const result = vm.spawn("WB999");
    expect(result.status).toBe("error");
    expect(result.errorCode).toBe("boss_not_found");
  });

  it("claims reward", () => {
    const adapter: BossAdapter = {
      spawn: vi.fn(() => ok({ boss: bossState })),
      attack: vi.fn(),
      state: vi.fn(),
      reward: vi.fn(() =>
        ok({
          rank: 1,
          rewards: [{ itemId: "chest", amount: 1 }],
          assetApplied: true,
          ledgerEntries: [],
          assetSnapshot: {
            roleId: meta.roleId,
            balances: {},
            inventory: [{ itemId: "chest", amount: 1, bindRule: "bound" as const }],
            equipment: [],
            ledger: [],
            appliedOperations: [],
          },
        }),
      ),
    };
    const vm = new BossVm(adapter, metaFactory);
    vm.spawn("WB001");
    const result = vm.claimReward("WB001");
    expect(result.status).toBe("rewarded");
    expect(result.lastReward!.rank).toBe(1);
  });
});

describe("DungeonVm", () => {
  it("enters a dungeon", () => {
    const adapter: DungeonAdapter = {
      enter: vi.fn(() => ok({ runId: "run_001" } as DungeonEnterResponse)),
      act: vi.fn(),
      complete: vi.fn(),
    };
    const vm = new DungeonVm(adapter, metaFactory);
    const result = vm.enter("blood_shadow", "VII");
    expect(result.status).toBe("entered");
    expect(result.runId).toBe("run_001");
  });

  it("performs action in dungeon", () => {
    const adapter: DungeonAdapter = {
      enter: vi.fn(() => ok({ runId: "run_001" } as DungeonEnterResponse)),
      act: vi.fn(() => ok({} as DungeonActionResult)),
      complete: vi.fn(),
    };
    const vm = new DungeonVm(adapter, metaFactory);
    vm.enter("blood_shadow", "VII");
    const result = vm.act("attack", "aggressive");
    expect(result.status).toBe("in_progress");
  });

  it("completes a dungeon run", () => {
    const completeResp: DungeonCompleteResponse = {
      runId: "run_001",
      grade: "S",
      rewards: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }],
      assetApplied: true,
      ledgerEntries: [],
      assetSnapshot: {} as DungeonCompleteResponse["assetSnapshot"],
      score: 95,
      rank: 1,
    };
    const adapter: DungeonAdapter = {
      enter: vi.fn(() => ok({ runId: "run_001" } as DungeonEnterResponse)),
      act: vi.fn(() => ok({} as DungeonActionResult)),
      complete: vi.fn(() => ok(completeResp)),
    };
    const vm = new DungeonVm(adapter, metaFactory);
    vm.enter("blood_shadow", "VII");
    const result = vm.complete();
    expect(result.status).toBe("completed");
    expect(result.lastComplete!.grade).toBe("S");
  });

  it("rejects action when not entered", () => {
    const adapter: DungeonAdapter = {
      enter: vi.fn(),
      act: vi.fn(),
      complete: vi.fn(),
    };
    const vm = new DungeonVm(adapter, metaFactory);
    const result = vm.act("attack");
    expect(result.errorCode).toBe("not_entered");
  });
});

describe("SocialVm", () => {
  it("sends chat message", () => {
    const sendResp: ChatSendResponse = {
      messageId: "msg_001",
      filteredContent: "hello",
      serverTime: Date.now(),
    };
    const adapter: SocialAdapter = {
      sendChat: vi.fn(() => ok(sendResp)),
      getHistory: vi.fn(),
      manageFriend: vi.fn(),
      getFriends: vi.fn(),
    };
    const vm = new SocialVm(adapter, metaFactory);
    const result = vm.sendChat("world", "hello");
    expect(result.lastSendResult).not.toBeNull();
    expect(result.lastSendResult!.messageId).toBe("msg_001");
  });

  it("loads chat history", () => {
    const messages: ChatMessage[] = [
      {
        messageId: "msg_001",
        channel: "world" as ChatChannel,
        senderRoleId: "p1",
        senderName: "Player1",
        content: "hi",
        serverTime: 1000,
      },
    ];
    const adapter: SocialAdapter = {
      sendChat: vi.fn(),
      getHistory: vi.fn(() => ok({ messages })),
      manageFriend: vi.fn(),
      getFriends: vi.fn(),
    };
    const vm = new SocialVm(adapter, metaFactory);
    const result = vm.loadHistory("world");
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0].senderName).toBe("Player1");
  });

  it("loads friends list", () => {
    const friends: FriendInfo[] = [
      {
        roleId: "p2",
        name: "Player2",
        level: 10,
        rebirth: 1,
        status: "online" as FriendStatus,
        lastOnlineAt: 1000,
      },
    ];
    const adapter: SocialAdapter = {
      sendChat: vi.fn(),
      getHistory: vi.fn(),
      manageFriend: vi.fn(),
      getFriends: vi.fn(() => ok({ friends })),
    };
    const vm = new SocialVm(adapter, metaFactory);
    const result = vm.loadFriends("test_role");
    expect(result.friends).toHaveLength(1);
    expect(result.friends[0].name).toBe("Player2");
  });

  it("handles chat error", () => {
    const adapter: SocialAdapter = {
      sendChat: vi.fn(() => err("rate_limited")),
      getHistory: vi.fn(),
      manageFriend: vi.fn(),
      getFriends: vi.fn(),
    };
    const vm = new SocialVm(adapter, metaFactory);
    const result = vm.sendChat("world", "spam");
    expect(result.errorCode).toBe("rate_limited");
  });
});

describe("CombatVm", () => {
  it("resolves combat", () => {
    const combatResult: CombatResult = {
      winner: "player",
      playerHpRemaining: 70,
      monsterHpRemaining: 0,
      totalDamageDealt: 100,
      totalDamageTaken: 30,
      critCount: 1,
      leechAmount: 0,
      turns: 2,
      events: [
        {
          turn: 1,
          actor: "player",
          action: "attack",
          damage: 100,
          isCrit: true,
          leechAmount: 0,
          targetHpAfter: 0,
        },
        {
          turn: 2,
          actor: "monster",
          action: "attack",
          damage: 30,
          isCrit: false,
          leechAmount: 0,
          targetHpAfter: 70,
        },
      ],
    };
    const adapter: CombatAdapter = {
      resolve: vi.fn(() => combatResult),
    };
    const vm = new CombatVm(adapter);
    const player: CombatUnit = {
      hp: 100,
      maxHp: 100,
      atk: 50,
      matk: 10,
      def: 10,
      mdef: 5,
      critRate: 0.1,
      critDmg: 1.5,
      leechRate: 0,
      elementAtk: {},
      elementRes: {},
    };
    const monster: CombatUnit = {
      hp: 80,
      maxHp: 80,
      atk: 20,
      matk: 5,
      def: 5,
      mdef: 3,
      critRate: 0.05,
      critDmg: 1.2,
      leechRate: 0,
      elementAtk: {},
      elementRes: {},
    };
    const result = vm.resolve(player, monster, "test_seed");
    expect(result.lastResult!.winner).toBe("player");
    expect(result.history).toHaveLength(1);
  });
});

describe("SkillVm", () => {
  const emptyEffect: SkillEffectValue = {};
  const upgradeCost: SkillUpgradeCost = { xiwei: 100, tongbi: 50 };

  it("loads skills", () => {
    const playerSkill: PlayerSkill = { skillId: "slash", level: 1, unlockedAt: 1000 };
    const listResp: SkillListResponse = {
      skills: [playerSkill],
      activeBuffs: [],
      availableUpgrades: [
        {
          skillId: "slash",
          currentLevel: 1,
          maxLevel: 10,
          cost: upgradeCost,
          nextEffect: emptyEffect,
        },
      ],
    };
    const adapter: SkillAdapter = {
      list: vi.fn(() => ok(listResp)),
      upgrade: vi.fn(),
      cast: vi.fn(),
    };
    const vm = new SkillVm(adapter, metaFactory);
    const result = vm.load();
    expect(result.skills).toHaveLength(1);
    expect(result.availableUpgrades).toHaveLength(1);
  });

  it("upgrades a skill", () => {
    const upgradedSkill: PlayerSkill = { skillId: "slash", level: 2, unlockedAt: 1000 };
    const listResp: SkillListResponse = {
      skills: [upgradedSkill],
      activeBuffs: [],
      availableUpgrades: [],
    };
    const adapter: SkillAdapter = {
      list: vi.fn(() => ok(listResp)),
      upgrade: vi.fn(() =>
        ok({
          skill: upgradedSkill,
          newEffect: emptyEffect,
          cost: upgradeCost,
        } as SkillUpgradeResponse),
      ),
      cast: vi.fn(),
    };
    const vm = new SkillVm(adapter, metaFactory);
    vm.load();
    const result = vm.upgrade("slash");
    expect(result.skills[0].level).toBe(2);
  });

  it("casts a skill", () => {
    const castResp: SkillCastResponse = {
      cast: true,
      effects: [{ type: "direct_damage", value: 150, description: "Slash!" }],
    };
    const adapter: SkillAdapter = {
      list: vi.fn(() => ok({ skills: [], activeBuffs: [], availableUpgrades: [] })),
      upgrade: vi.fn(),
      cast: vi.fn(() => ok(castResp)),
    };
    const vm = new SkillVm(adapter, metaFactory);
    vm.load();
    const result = vm.cast("slash", {
      comboCount: 10,
      bossHpPercent: 0.5,
      playerHpPercent: 0.8,
      playerQiPercent: 0.6,
      isDungeon: false,
    });
    expect(result.lastCastResult!.cast).toBe(true);
    expect(result.lastCastResult!.effects).toHaveLength(1);
  });
});

describe("EquipmentVm", () => {
  const sampleEquip: EquipmentInstance = {
    equipId: "e1",
    tierId: "tier_iron_sword",
    slot: "main_weapon",
    quality: "green",
    levelReq: 10,
    refineLevel: 0,
    blessValue: 0,
    appendLevel: 0,
    bindRule: "unbound",
    affixes: [],
    buildTags: [],
    battleScore: 100,
    equipped: false,
  };
  const slots: EquipmentSlotView[] = [
    { slot: "main_weapon", equipment: { ...sampleEquip, equipped: true } },
  ];
  const backpack: EquipmentInstance[] = [
    { ...sampleEquip, equipId: "e2", tierId: "tier_steel_sword", battleScore: 120 },
  ];
  const summary: InventorySummary = { capacity: 100, used: 2, free: 98, full: false };
  const inventory: AssetStack[] = [];

  it("loads equipment", () => {
    const listResp: EquipmentListResponse = {
      slots,
      backpack,
      inventorySummary: summary,
      inventory,
      buildTags: [],
    };
    const adapter: EquipmentAdapter = {
      list: vi.fn(() => ok(listResp)),
      equip: vi.fn(),
      unequip: vi.fn(),
      decompose: vi.fn(),
    };
    const vm = new EquipmentVm(adapter, metaFactory);
    const result = vm.load();
    expect(result.slots).toHaveLength(1);
    expect(result.backpack).toHaveLength(1);
  });

  it("equips an item", () => {
    const mutationResp: EquipmentMutationResponse = {
      assetSnapshot: {} as EquipmentMutationResponse["assetSnapshot"],
      ledgerEntries: [],
      battleScoreDelta: 20,
    };
    const listResp: EquipmentListResponse = {
      slots,
      backpack: [],
      inventorySummary: summary,
      inventory,
      buildTags: [],
    };
    const adapter: EquipmentAdapter = {
      list: vi.fn(() => ok(listResp)),
      equip: vi.fn(() => ok(mutationResp)),
      unequip: vi.fn(),
      decompose: vi.fn(),
    };
    const vm = new EquipmentVm(adapter, metaFactory);
    vm.load();
    const result = vm.equip("e2");
    expect(result.lastMutation!.battleScoreDelta).toBe(20);
  });

  it("decomposes items", () => {
    const decomposeResp: EquipmentDecomposeResponse = {
      assetSnapshot: {} as EquipmentDecomposeResponse["assetSnapshot"],
      ledgerEntries: [],
      battleScoreDelta: -100,
      rewards: [{ itemId: "iron_scrap", amount: 3, bindRule: "unbound" }],
      removedEquipIds: ["e2"],
    };
    const listResp: EquipmentListResponse = {
      slots: [],
      backpack: [],
      inventorySummary: summary,
      inventory,
      buildTags: [],
    };
    const adapter: EquipmentAdapter = {
      list: vi.fn(() => ok(listResp)),
      equip: vi.fn(),
      unequip: vi.fn(),
      decompose: vi.fn(() => ok(decomposeResp)),
    };
    const vm = new EquipmentVm(adapter, metaFactory);
    vm.load();
    const result = vm.decompose(["e2"]);
    expect(result.lastDecompose!.removedEquipIds).toContain("e2");
    expect(result.lastDecompose!.rewards).toHaveLength(1);
  });
});

describe("PaymentVm", () => {
  const order: ShopPayCreateResponse["order"] = {
    orderId: "order_001",
    roleId: meta.roleId,
    productId: "product_001",
    amount: 1,
    currencyType: "cny",
    status: "created",
  };

  it("maps order updates to explicit vm states", () => {
    const response: ShopPayCreateResponse = {
      requestId: meta.requestId,
      order,
      sandboxPayParams: { provider: "sandbox", orderId: order.orderId, amount: order.amount },
    };
    const adapter: PaymentAdapter = {
      createOrder: vi.fn(() => ok(response)),
    };
    const vm = new PaymentVm(adapter, metaFactory);

    expect(vm.createOrder(order.productId).status).toBe("pending_pay");
    expect(vm.applyOrderUpdate({ ...order, status: "paid" }).status).toBe("paid");
    expect(vm.applyOrderUpdate({ ...order, status: "risk_hold" }).status).toBe("risk_hold");
    expect(vm.applyOrderUpdate({ ...order, status: "delivered" }).status).toBe("delivered");
  });
});
