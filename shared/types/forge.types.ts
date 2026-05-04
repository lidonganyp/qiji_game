import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export type ForgeChoiceType = "attack" | "defense" | "drop" | "refine" | "utility";
export type ForgeChoiceSource = "manual" | "recommended_timeout" | "deterministic_weighted";

export interface ForgeChoiceView {
  choiceId: string;
  choiceType: ForgeChoiceType;
  textKey: string;
  recommended: boolean;
}

export interface ForgeEnterRequest {
  meta: ApiRequestMeta;
  stageId: string;
}

export interface ForgeEnterResponse {
  runId: string;
  stageId: string;
  stageNo: number;
  durationSec: number;
  choices: ForgeChoiceView[];
  recommendedChoiceId: string;
}

export interface ForgeChooseRequest {
  meta: ApiRequestMeta;
  runId: string;
  choiceId?: string;
  timedOut?: boolean;
}

export interface ForgeChooseResponse {
  runId: string;
  choiceId: string;
  source: ForgeChoiceSource;
}

export interface ForgeCompleteRequest {
  meta: ApiRequestMeta;
  runId: string;
}

export interface ForgeReward {
  itemId: string;
  amount: number;
  bindRule: "bound" | "unbound" | "inherit_source";
}

export interface ForgeCompleteResponse {
  runId: string;
  stageId: string;
  choiceId: string;
  rewards: ForgeReward[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
  eventNames: string[];
}
