import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ConfigRecord, RefineConfig } from "../../../shared/types/config.types.js";
import type {
  RefineAttemptRequest,
  RefineAttemptResponse
} from "../../../shared/types/refine.types.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

export class FakeRefineCloudFunction {
  constructor(
    private readonly records: ConfigRecord[],
    private readonly assetStore = new InMemoryAssetStore()
  ) {}

  attempt(request: RefineAttemptRequest): ApiResult<RefineAttemptResponse> {
    const config = this.findRefineConfig(request.targetLevel);
    if (!config) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const operationId = `refine:${request.meta.requestId}:${request.equipId}:${request.targetLevel}`;
    const seed = `${request.meta.configVersion}:${operationId}`;
    const result = this.assetStore.refine({
      roleId: request.meta.roleId,
      equipId: request.equipId,
      targetLevel: request.targetLevel,
      config,
      operationId,
      seed,
      createdAt: request.meta.timestamp
    });

    if (!result.ok) {
      return error(result.errorCode, result.messageKey);
    }

    return {
      ok: true,
      data: {
        equip: result.equip,
        success: result.success,
        applied: result.applied,
        previousLevel: result.previousLevel,
        resolvedLevel: result.resolvedLevel,
        previousBlessValue: result.previousBlessValue,
        resolvedBlessValue: result.resolvedBlessValue,
        consumed: result.consumed,
        ledgerEntries: result.ledgerEntries,
        assetSnapshot: result.state
      }
    };
  }

  private findRefineConfig(refineLevel: number): RefineConfig | undefined {
    return this.records.find(
      (record): record is RefineConfig =>
        record.table === "refine_config" && record.refineLevel === refineLevel
    );
  }
}

function error<T>(errorCode: string, messageKey: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
