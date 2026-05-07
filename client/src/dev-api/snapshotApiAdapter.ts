import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  SnapshotGetRequest,
  SnapshotGetResponse,
} from "../../../shared/types/snapshot.types.js";
import { type FakeSnapshotCloudFunction } from "../../../server/cloudfunctions/snapshot/index.js";

export class SnapshotApiAdapter {
  constructor(private readonly fn: FakeSnapshotCloudFunction) {}
  get(req: SnapshotGetRequest): ApiResult<SnapshotGetResponse> {
    return this.fn.get(req);
  }
}
