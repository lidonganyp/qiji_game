import type { ApiRequestMeta } from "./api.types.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  PlayerAssetState,
} from "./asset.types.js";

export interface RefineAttemptRequest {
  meta: ApiRequestMeta;
  equipId: string;
  targetLevel: number;
}

export interface RefineAttemptResponse {
  equip: EquipmentInstance;
  success: boolean;
  applied: boolean;
  previousLevel: number;
  resolvedLevel: number;
  previousBlessValue: number;
  resolvedBlessValue: number;
  consumed: AssetStack[];
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}
