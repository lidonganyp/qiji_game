import type { ApiRequestMeta } from "./api.types.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  EquipmentQuality,
  EquipmentSlotView,
  InventorySummary,
  PlayerAssetState,
} from "./asset.types.js";
import type { ForgeReward } from "./forge.types.js";

export interface EquipmentListRequest {
  meta: ApiRequestMeta;
}

export interface EquipmentListResponse {
  inventorySummary: InventorySummary;
  inventory: AssetStack[];
  backpack: EquipmentInstance[];
  slots: EquipmentSlotView[];
  buildTags: string[];
}

export interface EquipmentEquipRequest {
  meta: ApiRequestMeta;
  equipId: string;
}

export interface EquipmentUnequipRequest {
  meta: ApiRequestMeta;
  equipId: string;
}

export interface EquipmentDecomposeRequest {
  meta: ApiRequestMeta;
  equipIds: string[];
  confirmQuality?: EquipmentQuality;
}

export interface EquipmentMutationResponse {
  assetSnapshot: PlayerAssetState;
  ledgerEntries: AssetLedgerEntry[];
  battleScoreDelta: number;
}

export interface EquipmentDecomposeResponse extends EquipmentMutationResponse {
  rewards: ForgeReward[];
  removedEquipIds: string[];
}
