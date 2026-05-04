import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import { EQUIPMENT_SLOTS, getInventorySummary } from "../../../shared/domain/assets.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { EquipmentInstance } from "../../../shared/types/asset.types.js";
import type {
  EquipmentDecomposeRequest,
  EquipmentDecomposeResponse,
  EquipmentEquipRequest,
  EquipmentListRequest,
  EquipmentListResponse,
  EquipmentMutationResponse,
  EquipmentUnequipRequest
} from "../../../shared/types/equipment.types.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeEquipmentCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeEquipmentCloudFunction {
  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  list(request: EquipmentListRequest): ApiResult<EquipmentListResponse> {
    const assets = this.assetStore.getSnapshot(request.meta.roleId);
    const equipment = buildEquipmentView(assets.equipment);

    return {
      ok: true,
      data: {
        inventorySummary: getInventorySummary(assets),
        inventory: assets.inventory,
        backpack: equipment.backpack,
        slots: equipment.slots,
        buildTags: equipment.buildTags
      }
    };
  }

  equip(request: EquipmentEquipRequest): ApiResult<EquipmentMutationResponse> {
    const result = this.assetStore.equip({
      roleId: request.meta.roleId,
      equipId: request.equipId,
      operationId: `equipment:${request.meta.requestId}:equip:${request.equipId}`,
      createdAt: request.meta.timestamp
    });

    if (!result.ok) {
      return error(result.errorCode, result.messageKey);
    }

    return {
      ok: true,
      data: {
        assetSnapshot: result.state,
        ledgerEntries: result.ledgerEntries,
        battleScoreDelta: result.battleScoreDelta
      }
    };
  }

  unequip(request: EquipmentUnequipRequest): ApiResult<EquipmentMutationResponse> {
    const result = this.assetStore.unequip({
      roleId: request.meta.roleId,
      equipId: request.equipId,
      operationId: `equipment:${request.meta.requestId}:unequip:${request.equipId}`,
      createdAt: request.meta.timestamp
    });

    if (!result.ok) {
      return error(result.errorCode, result.messageKey);
    }

    return {
      ok: true,
      data: {
        assetSnapshot: result.state,
        ledgerEntries: result.ledgerEntries,
        battleScoreDelta: result.battleScoreDelta
      }
    };
  }

  decompose(request: EquipmentDecomposeRequest): ApiResult<EquipmentDecomposeResponse> {
    const result = this.assetStore.decompose({
      roleId: request.meta.roleId,
      equipIds: request.equipIds,
      confirmQuality: request.confirmQuality,
      operationId: `equipment:${request.meta.requestId}:decompose:${request.equipIds.join(",")}`,
      createdAt: request.meta.timestamp
    });

    if (!result.ok) {
      return error(result.errorCode, result.messageKey);
    }

    return {
      ok: true,
      data: {
        assetSnapshot: result.state,
        ledgerEntries: result.ledgerEntries,
        battleScoreDelta: result.battleScoreDelta,
        rewards: result.rewards,
        removedEquipIds: result.removedEquipIds
      }
    };
  }
}

function buildEquipmentView(equipment: EquipmentInstance[]): Pick<EquipmentListResponse, "backpack" | "slots" | "buildTags"> {
  const equipped = equipment.filter((item) => item.equipped);

  return {
    backpack: equipment.filter((item) => !item.equipped),
    slots: EQUIPMENT_SLOTS.map((slot) => ({
      slot,
      equipment: equipped.find((item) => item.slot === slot)
    })),
    buildTags: Array.from(new Set(equipped.flatMap((item) => item.buildTags))).sort()
  };
}

function error<T>(errorCode: string, messageKey: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
