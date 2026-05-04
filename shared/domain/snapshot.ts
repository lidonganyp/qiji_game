import type {
  SnapshotGetRequest,
  SnapshotGetResponse,
  RoleSnapshot
} from "../types/snapshot.types.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  EquipmentSlotView,
  InventorySummary,
  PlayerAssetState
} from "../types/asset.types.js";

export type {
  SnapshotGetRequest,
  SnapshotGetResponse,
  RoleSnapshot
};

export function createRoleSnapshot(
  roleId: string,
  name: string,
  level: number,
  classId: string
): RoleSnapshot {
  return { roleId, name, level, classId };
}

export function buildInventorySummary(state: PlayerAssetState): InventorySummary {
  const capacity = 100;
  const used = state.inventory.length;
  const free = capacity - used;

  return {
    capacity,
    used,
    free,
    full: free <= 0
  };
}

export function buildEquipmentSlots(equipment: EquipmentInstance[]): EquipmentSlotView[] {
  const slotMap: Record<string, EquipmentSlotView> = {};

  for (const equip of equipment) {
    if (equip.slot && equip.equipped) {
      slotMap[equip.slot] = {
        slot: equip.slot,
        equipment: equip
      };
    }
  }

  return Object.values(slotMap);
}

export function buildBackpackView(equipment: EquipmentInstance[]): EquipmentInstance[] {
  return equipment.filter((e) => !e.equipped);
}

export function extractBuildTags(equipment: EquipmentInstance[]): string[] {
  const tags = new Set<string>();
  for (const equip of equipment) {
    for (const tag of equip.buildTags) {
      tags.add(tag);
    }
    for (const affix of equip.affixes) {
      if (affix.buildTag) {
        tags.add(affix.buildTag);
      }
    }
  }
  return Array.from(tags);
}

export function filterLedgerDelta(
  ledger: AssetLedgerEntry[],
  lastLedgerId: string | undefined
): AssetLedgerEntry[] {
  if (!lastLedgerId) return [...ledger];
  const lastIndex = ledger.findIndex((entry) => entry.ledgerId === lastLedgerId);
  if (lastIndex === -1) return [...ledger];
  return ledger.slice(lastIndex + 1);
}

export function getLatestLedgerId(ledger: AssetLedgerEntry[]): string | undefined {
  if (ledger.length === 0) return undefined;
  return ledger[ledger.length - 1].ledgerId;
}

export function buildSnapshotResponse(
  request: SnapshotGetRequest,
  roleId: string,
  name: string,
  level: number,
  classId: string,
  assetState: PlayerAssetState,
  redDots: Array<{ entryKey: string; count: number; priority: "low" | "medium" | "high" | "urgent" }>,
  nowMs: number = request.meta.timestamp
): SnapshotGetResponse {
  const ledgerDelta = filterLedgerDelta(assetState.ledger, request.lastLedgerSeq?.toString());
  const latestLedgerId = getLatestLedgerId(assetState.ledger);

  return {
    serverTime: nowMs,
    role: createRoleSnapshot(roleId, name, level, classId),
    balances: { ...assetState.balances },
    inventorySummary: buildInventorySummary(assetState),
    inventory: assetState.inventory,
    equipment: {
      slots: buildEquipmentSlots(assetState.equipment),
      backpack: buildBackpackView(assetState.equipment),
      equippedCount: assetState.equipment.filter((e) => e.equipped).length,
      buildTags: extractBuildTags(assetState.equipment)
    },
    ledgerSeq: latestLedgerId ? parseInt(latestLedgerId.split("_").pop() ?? "0", 10) : 0,
    ledgerDelta,
    redDots
  };
}
