import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  DungeonEnterRequest,
  DungeonEnterResponse,
  DungeonActionRequest,
  DungeonActionResult,
  DungeonCompleteRequest,
  DungeonCompleteResponse,
} from "../../../shared/types/dungeon.types.js";
import { type FakeDungeonCloudFunction } from "../../../server/cloudfunctions/dungeon/index.js";

export class DungeonApiAdapter {
  constructor(private readonly fn: FakeDungeonCloudFunction) {}
  enter(req: DungeonEnterRequest): ApiResult<DungeonEnterResponse> {
    return this.fn.enter(req);
  }
  act(req: DungeonActionRequest): ApiResult<DungeonActionResult> {
    return this.fn.action(req);
  }
  complete(req: DungeonCompleteRequest): ApiResult<DungeonCompleteResponse> {
    return this.fn.complete(req);
  }
}
