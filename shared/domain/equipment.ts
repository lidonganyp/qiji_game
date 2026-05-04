import type {
  EquipmentListRequest,
  EquipmentListResponse,
  EquipmentEquipRequest,
  EquipmentUnequipRequest,
  EquipmentDecomposeRequest,
  EquipmentMutationResponse,
  EquipmentDecomposeResponse
} from "../types/equipment.types.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  EquipmentSlotView,
  InventorySummary,
  PlayerAssetState
} from "../types/asset.types.js";
import type { ForgeReward } from "../types/forge.types.js";

export type {
  EquipmentListRequest,
  EquipmentListResponse,
  EquipmentEquipRequest,
  EquipmentUnequipRequest,
  EquipmentDecomposeRequest,
  EquipmentMutationResponse,
  EquipmentDecomposeResponse
};

const SLOT_CATEGORY_MAP: Record<string, string> = {
  "main_weapon": "weapon",
  "off_weapon": "offhand",
  "helmet": "helmet",
  "armor": "armor",
  "leggings": "leggings",
  "gloves": "gloves",
  "boots": "boots",
  "necklace": "necklace",
  "ring_left": "ring",
  "ring_right": "ring"
};

export function getSlotCategory(slot: string): string {
  return SLOT_CATEGORY_MAP[slot] ?? slot;
}

export function canEquipToSlot(equip: EquipmentInstance, targetSlot: string): boolean {
  const equipCategory = getSlotCategory(equip.slot);
  const targetCategory = getSlotCategory(targetSlot);

  if (targetCategory === "ring") {
    return equipCategory === "ring";
  }

  return equipCategory === targetCategory;
}

export function findEquippedInSlot(equipment: EquipmentInstance[], slot: string): EquipmentInstance | undefined {
  return equipment.find((e) => e.equipped && e.slot === slot);
}

export function equipItem(
  state: PlayerAssetState,
  equipId: string,
  targetSlot: string,
  operationId: string
): { state: PlayerAssetState; ledgerEntry: AssetLedgerEntry; battleScoreDelta: number } | null {
  if (state.appliedOperations.includes(operationId)) {
    return null;
  }

  const equipIndex = state.equipment.findIndex((e) => e.equipId === equipId);
  if (equipIndex === -1) return null;

  const equip = state.equipment[equipIndex];
  if (!canEquipToSlot(equip, targetSlot)) return null;

  const newEquipment = [...state.equipment];
  const existingEquipped = findEquippedInSlot(newEquipment, targetSlot);

  if (existingEquipped) {
    const existingIndex = newEquipment.findIndex((e) => e.equipId === existingEquipped.equipId);
    newEquipment[existingIndex] = { ...existingEquipped, equipped: false, slot: "main_weapon" as EquipmentInstance["slot"] };
  }

  newEquipment[equipIndex] = { ...equip, equipped: true, slot: targetSlot as EquipmentInstance["slot"] };

  const newState: PlayerAssetState = {
    ...state,
    equipment: newEquipment,
    appliedOperations: [...state.appliedOperations, operationId]
  };

  const ledgerEntry: AssetLedgerEntry = {
    ledgerId: `ledger_${operationId}`,
    roleId: state.roleId,
    source: "equipment",
    operationId,
    itemId: equipId,
    amount: 1,
    bindRule: equip.bindRule,
    createdAt: Date.now()
  };

  return {
    state: newState,
    ledgerEntry,
    battleScoreDelta: equip.battleScore
  };
}

export function unequipItem(
  state: PlayerAssetState,
  equipId: string,
  operationId: string
): { state: PlayerAssetState; ledgerEntry: AssetLedgerEntry } | null {
  if (state.appliedOperations.includes(operationId)) {
    return null;
  }

  const equipIndex = state.equipment.findIndex((e) => e.equipId === equipId);
  if (equipIndex === -1) return null;

  const equip = state.equipment[equipIndex];
  if (!equip.equipped) return null;

  const newEquipment = [...state.equipment];
  newEquipment[equipIndex] = { ...equip, equipped: false, slot: "main_weapon" as EquipmentInstance["slot"] };

  const newState: PlayerAssetState = {
    ...state,
    equipment: newEquipment,
    appliedOperations: [...state.appliedOperations, operationId]
  };

  const ledgerEntry: AssetLedgerEntry = {
    ledgerId: `ledger_${operationId}`,
    roleId: state.roleId,
    source: "equipment",
    operationId,
    itemId: equipId,
    amount: 1,
    bindRule: equip.bindRule,
    createdAt: Date.now()
  };

  return { state: newState, ledgerEntry };
}

export function decomposeItems(
  state: PlayerAssetState,
  equipIds: string[],
  operationId: string
): { state: PlayerAssetState; ledgerEntries: AssetLedgerEntry[]; rewards: ForgeReward[]; removedEquipIds: string[] } | null {
  if (state.appliedOperations.includes(operationId)) {
    return null;
  }

  const toRemove = new Set(equipIds);
  const newEquipment = state.equipment.filter((e) => {
    if (toRemove.has(e.equipId) && !e.equipped) {
      return false;
    }
    return true;
  });

  const removedCount = state.equipment.length - newEquipment.length;
  if (removedCount === 0) return null;

  const removedEquipIds = equipIds.filter((id) => !newEquipment.some((e) => e.equipId === id));

  const rewards: ForgeReward[] = [];
  for (const equipId of removedEquipIds) {
    const equip = state.equipment.find((e) => e.equipId === equipId);
    if (equip) {
      const refineStoneCount = Math.max(1, equip.refineLevel);
      rewards.push({ itemId: "item_refine_stone", amount: refineStoneCount, bindRule: "bound" });
      if (equip.quality === "orange") {
        rewards.push({ itemId: "inherit_stone", amount: 1, bindRule: "bound" });
      }
    }
  }

  const newState: PlayerAssetState = {
    ...state,
    equipment: newEquipment,
    appliedOperations: [...state.appliedOperations, operationId]
  };

  const ledgerEntries: AssetLedgerEntry[] = removedEquipIds.map((equipId, i) => ({
    ledgerId: `ledger_${operationId}_${i}`,
    roleId: state.roleId,
    source: "equipment" as const,
    operationId,
    itemId: equipId,
    amount: 1,
    bindRule: "bound" as const,
    createdAt: Date.now()
  }));

  return { state: newState, ledgerEntries, rewards, removedEquipIds };
}

export function buildEquipmentListResponse(state: PlayerAssetState): EquipmentListResponse {
  const inventorySummary: InventorySummary = {
    capacity: 100,
    used: state.inventory.length,
    free: 100 - state.inventory.length,
    full: state.inventory.length >= 100
  };

  const slots: EquipmentSlotView[] = [];
  for (const equip of state.equipment) {
    if (equip.equipped && equip.slot) {
      slots.push({
        slot: equip.slot,
        equipment: equip
      });
    }
  }

  const backpack = state.equipment.filter((e) => !e.equipped);

  const buildTags = new Set<string>();
  for (const equip of state.equipment) {
    for (const tag of equip.buildTags) {
      buildTags.add(tag);
    }
    for (const affix of equip.affixes) {
      if (affix.buildTag) {
        buildTags.add(affix.buildTag);
      }
    }
  }

  return {
    inventorySummary,
    inventory: state.inventory,
    backpack,
    slots,
    buildTags: Array.from(buildTags)
  };
}
