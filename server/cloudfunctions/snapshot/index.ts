import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import { EQUIPMENT_SLOTS, getInventorySummary } from "../../../shared/domain/assets.js";
import type { EquipmentInstance } from "../../../shared/types/asset.types.js";
import type {
  SnapshotGetRequest,
  SnapshotGetResponse
} from "../../../shared/types/snapshot.types.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeSnapshotCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeSnapshotCloudFunction {
  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  get(request: SnapshotGetRequest): ApiResult<SnapshotGetResponse> {
    const assets = this.assetStore.getSnapshot(request.meta.roleId);
    const lastLedgerSeq = request.lastLedgerSeq ?? 0;
    const ledgerSeq = assets.ledger.length;
    const inventorySummary = getInventorySummary(assets);
    const equipment = buildEquipmentSnapshot(assets.equipment);

    return {
      ok: true,
      data: {
        serverTime: request.meta.timestamp,
        role: {
          roleId: request.meta.roleId,
          name: "玄铁客",
          level: 1,
          classId: "class_sword_001"
        },
        balances: assets.balances,
        inventorySummary,
        inventory: assets.inventory,
        equipment,
        ledgerSeq,
        ledgerDelta: assets.ledger.slice(lastLedgerSeq),
        redDots: buildRedDots(inventorySummary.used, ledgerSeq, equipment.equippedCount)
      }
    };
  }
}

function buildEquipmentSnapshot(equipment: EquipmentInstance[]): SnapshotGetResponse["equipment"] {
  const equipped = equipment.filter((item): item is NonNullable<typeof item> => Boolean(item?.equipped));

  return {
    slots: EQUIPMENT_SLOTS.map((slot) => ({
      slot,
      equipment: equipped.find((item) => item.slot === slot)
    })),
    backpack: equipment.filter((item) => !item.equipped),
    equippedCount: equipped.length,
    buildTags: Array.from(new Set(equipped.flatMap((item) => item.buildTags))).sort()
  };
}

function buildRedDots(
  inventoryCount: number,
  ledgerSeq: number,
  equippedCount: number
): SnapshotGetResponse["redDots"] {
  const redDots: SnapshotGetResponse["redDots"] = [];

  if (inventoryCount > 0) {
    redDots.push({ entryKey: "inventory", count: inventoryCount, priority: "medium" });
  }

  if (ledgerSeq > 0) {
    redDots.push({ entryKey: "asset_ledger", count: ledgerSeq, priority: "low" });
  }

  if (equippedCount === 0) {
    redDots.push({ entryKey: "equipment", count: 1, priority: "medium" });
  }

  return redDots;
}
