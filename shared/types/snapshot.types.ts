import type { ApiRequestMeta } from "./api.types.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  EquipmentSlotView,
  InventorySummary,
} from "./asset.types.js";

export interface SnapshotGetRequest {
  meta: ApiRequestMeta;
  lastLedgerSeq?: number;
}

export interface RoleSnapshot {
  roleId: string;
  name: string;
  level: number;
  classId: string;
}

export interface SnapshotGetResponse {
  serverTime: number;
  role: RoleSnapshot;
  balances: Record<string, number>;
  inventorySummary: InventorySummary;
  inventory: AssetStack[];
  equipment: {
    slots: EquipmentSlotView[];
    backpack: EquipmentInstance[];
    equippedCount: number;
    buildTags: string[];
  };
  ledgerSeq: number;
  ledgerDelta: AssetLedgerEntry[];
  redDots: Array<{
    entryKey: string;
    count: number;
    priority: "low" | "medium" | "high" | "urgent";
  }>;
}
