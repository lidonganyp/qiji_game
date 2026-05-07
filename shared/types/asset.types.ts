import type { ForgeReward } from "./forge.types.js";

export interface AssetStack {
  itemId: string;
  amount: number;
  bindRule: ForgeReward["bindRule"];
}

export type EquipmentSlot =
  | "main_weapon"
  | "off_weapon"
  | "helmet"
  | "armor"
  | "leggings"
  | "gloves"
  | "boots"
  | "necklace"
  | "ring_left"
  | "ring_right";

export type EquipmentQuality = "white" | "green" | "blue" | "purple" | "orange" | "red";

export interface EquipmentAffixView {
  affixId: string;
  statType: string;
  value: number;
  buildTag?: string;
}

export interface EquipmentInstance {
  equipId: string;
  tierId: string;
  slot: EquipmentSlot;
  quality: EquipmentQuality;
  levelReq: number;
  refineLevel: number;
  blessValue: number;
  appendLevel: number;
  bindRule: ForgeReward["bindRule"];
  affixes: EquipmentAffixView[];
  buildTags: string[];
  battleScore: number;
  equipped: boolean;
}

export interface InventorySummary {
  capacity: number;
  used: number;
  free: number;
  full: boolean;
}

export interface EquipmentSlotView {
  slot: EquipmentSlot;
  equipment?: EquipmentInstance;
}

export interface AssetLedgerEntry {
  ledgerId: string;
  roleId: string;
  source:
    | "forge"
    | "payment"
    | "equipment"
    | "refine"
    | "dungeon"
    | "mail"
    | "daily"
    | "vip"
    | "achieve"
    | "boss"
    | "retention"
    | "trade"
    | "gm";
  operationId: string;
  itemId: string;
  amount: number;
  bindRule: ForgeReward["bindRule"];
  createdAt: number;
}

export interface PlayerAssetState {
  roleId: string;
  balances: Record<string, number>;
  inventory: AssetStack[];
  equipment: EquipmentInstance[];
  ledger: AssetLedgerEntry[];
  appliedOperations: string[];
}

export interface GrantRewardsInput {
  state: PlayerAssetState;
  rewards: readonly ForgeReward[];
  source: AssetLedgerEntry["source"];
  operationId: string;
  createdAt: number;
  currencyItemIds: readonly string[];
}

export type GrantRewardsResult = GrantRewardsSuccess | GrantRewardsFailure;

export interface GrantRewardsSuccess {
  ok: true;
  state: PlayerAssetState;
  applied: boolean;
  ledgerEntries: AssetLedgerEntry[];
}

export interface GrantRewardsFailure {
  ok: false;
  state: PlayerAssetState;
  applied: false;
  ledgerEntries: [];
  errorCode: string;
  messageKey: string;
}
