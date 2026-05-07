import { FakeEquipmentCloudFunction } from "../server/cloudfunctions/equipment/index.js";
import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import { FakeLeaderboardCloudFunction } from "../server/cloudfunctions/leaderboard/index.js";
import { FakeMailCloudFunction } from "../server/cloudfunctions/mail/index.js";
import { FakeMountCloudFunction } from "../server/cloudfunctions/mount/index.js";
import { FakePaymentCloudFunction } from "../server/cloudfunctions/payment/index.js";
import { FakePetCloudFunction } from "../server/cloudfunctions/pet/index.js";
import { FakeRefineCloudFunction } from "../server/cloudfunctions/refine/index.js";
import { FakeShareCloudFunction } from "../server/cloudfunctions/share/index.js";
import { FakeSnapshotCloudFunction } from "../server/cloudfunctions/snapshot/index.js";
import { FakeTradeCloudFunction } from "../server/cloudfunctions/trade/index.js";
import { FakeVipCloudFunction } from "../server/cloudfunctions/vip/index.js";
import { FakeWingCloudFunction } from "../server/cloudfunctions/wing/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta, ApiResult } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const records = loadConfigRecords("config-data/json");
const assetStore = new InMemoryAssetStore();
const forge = new FakeForgeCloudFunction(records, assetStore);
const equipment = new FakeEquipmentCloudFunction(assetStore);
const payment = new FakePaymentCloudFunction(records, assetStore);
const refine = new FakeRefineCloudFunction(records, assetStore);
const share = new FakeShareCloudFunction(records);
const snapshot = new FakeSnapshotCloudFunction(assetStore);
const leaderboard = new FakeLeaderboardCloudFunction();
const mail = new FakeMailCloudFunction(assetStore);
const trade = new FakeTradeCloudFunction(assetStore);
const vip = new FakeVipCloudFunction(assetStore);
const pet = new FakePetCloudFunction();
const mount = new FakeMountCloudFunction();
const wing = new FakeWingCloudFunction();

const baseMeta: ApiRequestMeta = {
  requestId: "uat-001",
  roleId: "role_uat_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "uat",
};
const buyerMeta: ApiRequestMeta = {
  ...baseMeta,
  requestId: "uat-buyer-001",
  roleId: "role_uat_buyer",
};

const forgeEnter = unwrap(
  forge.enter({ meta: baseMeta, stageId: "forge_stage_001" }),
  "forge enter",
);
const forgeChoice = unwrap(
  forge.choose({
    meta: { ...baseMeta, requestId: "uat-forge-choice" },
    runId: forgeEnter.runId,
    choiceId: forgeEnter.recommendedChoiceId,
    timedOut: false,
  }),
  "forge choose",
);
const forgeComplete = unwrap(
  forge.complete({
    meta: { ...baseMeta, requestId: "uat-forge-complete" },
    runId: forgeEnter.runId,
  }),
  "forge complete",
);

assetStore.addEquipment({
  roleId: baseMeta.roleId,
  equipment: {
    equipId: "equip_uat_weapon_001",
    tierId: "equip_tier_001",
    slot: "main_weapon",
    quality: "orange",
    levelReq: 1,
    bindRule: "bound",
    buildTags: ["crit"],
    battleScore: 128,
  },
});
assetStore.grantRewards({
  roleId: baseMeta.roleId,
  rewards: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }],
  source: "gm",
  operationId: "gm:uat-refine-stones",
  createdAt: baseMeta.timestamp,
});
assetStore.grantRewards({
  roleId: baseMeta.roleId,
  rewards: [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }],
  source: "gm",
  operationId: "gm:uat-trade-stone",
  createdAt: baseMeta.timestamp,
});
assetStore.grantRewards({
  roleId: buyerMeta.roleId,
  rewards: [{ itemId: "item_lingshi", amount: 100, bindRule: "bound" }],
  source: "gm",
  operationId: "gm:uat-buyer-lingshi",
  createdAt: baseMeta.timestamp,
});

const equipped = unwrap(
  equipment.equip({
    meta: { ...baseMeta, requestId: "uat-equip" },
    equipId: "equip_uat_weapon_001",
  }),
  "equipment equip",
);
const refined = unwrap(
  refine.attempt({
    meta: { ...baseMeta, requestId: "uat-refine" },
    equipId: "equip_uat_weapon_001",
    targetLevel: 1,
  }),
  "refine attempt",
);

const createdOrder = unwrap(
  payment.createOrder({
    meta: { ...baseMeta, requestId: "uat-payment-create" },
    productId: "shop_mvp_sandbox_lingshi_001",
    scene: "mvp_sandbox",
  }),
  "payment create",
);
const deliveredOrder = unwrap(
  payment.callback({
    orderId: createdOrder.order.orderId,
    channelTradeNo: "uat-payment-trade-001",
    paidAmount: createdOrder.order.amount,
    status: "success",
    sandboxSignature: "sandbox-ok",
    timestamp: baseMeta.timestamp + 1000,
  }),
  "payment callback",
);

const shareCard = unwrap(
  share.generate({
    meta: { ...baseMeta, requestId: "uat-share" },
    templateId: "share_equipment_mvp_001",
    targetId: "equip_uat_weapon_001",
    params: { roleName: "玄铁客", quality: "橙色", tag: "crit", battleScore: 128 },
  }),
  "share generate",
);

const leaderboardUpdate = unwrap(
  leaderboard.update({
    meta: { ...baseMeta, requestId: "uat-rank-update" },
    type: "power",
    roleId: baseMeta.roleId,
    roleName: "玄铁客",
    value: 1280,
  }),
  "leaderboard update",
);
const leaderboardQuery = unwrap(
  leaderboard.query({
    meta: { ...baseMeta, requestId: "uat-rank-query" },
    type: "power",
    page: 1,
    pageSize: 10,
  }),
  "leaderboard query",
);

const sentMail = unwrap(
  mail.sendSystemMail({
    meta: { ...baseMeta, requestId: "uat-mail-send" },
    targetRoleId: baseMeta.roleId,
    subject: "UAT reward",
    body: "acceptance reward",
    attachments: [{ itemId: "item_refine_stone", amount: 1 }],
    mailType: "system",
    expiryDays: 7,
  }),
  "mail send",
);
const claimedMail = unwrap(
  mail.claimAttachment({
    meta: { ...baseMeta, requestId: "uat-mail-claim" },
    mailId: sentMail.mailId,
  }),
  "mail claim",
);

trade.setVipLevel(baseMeta.roleId, 3);
const listed = unwrap(
  trade.listItem({
    meta: { ...baseMeta, requestId: "uat-trade-list" },
    itemId: "item_refine_stone",
    price: 100,
    currency: "lingshi",
  }),
  "trade list item",
);
const bought = unwrap(
  trade.buy({
    meta: buyerMeta,
    listingId: listed.listing.listingId,
  }),
  "trade buy",
);

const vipRecharge = unwrap(
  vip.recharge({
    meta: { ...baseMeta, requestId: "uat-vip-recharge" },
    amount: 100,
  }),
  "vip recharge",
);
const vipDaily = unwrap(
  vip.claimDaily({
    meta: { ...baseMeta, requestId: "uat-vip-daily" },
  }),
  "vip daily claim",
);

pet.grantPet(baseMeta.roleId, "pet_black_crystal");
const activePet = unwrap(
  pet.activate({
    meta: { ...baseMeta, requestId: "uat-pet-activate" },
    petId: "pet_black_crystal",
  }),
  "pet activate",
);
mount.grantMount(baseMeta.roleId, "mount_unicorn");
const activeMount = unwrap(
  mount.activate({
    meta: { ...baseMeta, requestId: "uat-mount-activate" },
    mountId: "mount_unicorn",
  }),
  "mount activate",
);
wing.setPlayerClass(baseMeta.roleId, "sword");
const equippedWing = unwrap(
  wing.equip({
    meta: { ...baseMeta, requestId: "uat-wing-equip" },
    wingId: "wing_sword_1",
  }),
  "wing equip",
);

const currentSnapshot = unwrap(
  snapshot.get({
    meta: { ...baseMeta, requestId: "uat-snapshot" },
  }),
  "snapshot get",
);

assert(forgeComplete.assetApplied, "forge rewards should be applied");
assert(equipped.battleScoreDelta > 0, "equipment should increase battle score");
assert(refined.applied, "refine should apply exactly once");
assert(deliveredOrder.order.status === "delivered", "payment should deliver");
assert(shareCard.allowedChannels.length > 0, "share should expose channels");
assert(
  leaderboardUpdate.newRank === 1 && leaderboardQuery.myRank === 1,
  "leaderboard should rank UAT role",
);
assert(claimedMail.claimedItems.length === 1, "mail attachment should be claimable");
assert(bought.success && bought.tax === 5, "trade buy should settle with tax");
assert(
  vipRecharge.state.vipLevel >= 4 && vipDaily.rewards.length > 0,
  "VIP should unlock daily reward",
);
assert(activePet.state.activePetId === "pet_black_crystal", "pet should activate");
assert(activeMount.state.activeMountId === "mount_unicorn", "mount should activate");
assert(equippedWing.state.equipped, "wing should equip");
assert(currentSnapshot.ledgerSeq >= 5, "snapshot should include asset ledger activity");

console.log(
  JSON.stringify(
    {
      status: "ready",
      journey: {
        forge: {
          runId: forgeEnter.runId,
          choiceId: forgeChoice.choiceId,
          assetApplied: forgeComplete.assetApplied,
        },
        equipment: {
          battleScoreDelta: equipped.battleScoreDelta,
          refineLevel: refined.resolvedLevel,
        },
        payment: { orderId: deliveredOrder.order.orderId, status: deliveredOrder.order.status },
        share: { shareId: shareCard.shareId, channels: shareCard.allowedChannels },
        leaderboard: { rank: leaderboardQuery.myRank, total: leaderboardQuery.total },
        mail: { mailId: sentMail.mailId, claimed: claimedMail.claimedItems.length },
        trade: { listingId: listed.listing.listingId, bought: bought.success, tax: bought.tax },
        progression: {
          vipLevel: vipRecharge.state.vipLevel,
          pet: activePet.state.activePetId,
          mount: activeMount.state.activeMountId,
          wing: equippedWing.state.wingId,
        },
        snapshot: { ledgerSeq: currentSnapshot.ledgerSeq, redDots: currentSnapshot.redDots },
      },
    },
    null,
    2,
  ),
);

function unwrap<T>(result: ApiResult<T>, label: string): T {
  if (!result.ok || !result.data) {
    throw new Error(`${label} failed: ${result.errorCode ?? "unknown"}`);
  }

  return result.data;
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
