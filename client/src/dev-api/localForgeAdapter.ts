import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ForgeChooseRequest,
  ForgeChooseResponse,
  ForgeCompleteRequest,
  ForgeCompleteResponse,
  ForgeEnterRequest,
  ForgeEnterResponse,
} from "../../../shared/types/forge.types.js";
import { type FakeForgeCloudFunction } from "../../../server/cloudfunctions/forge/index.js";

export class LocalForgeAdapter {
  constructor(private readonly forgeFunction: FakeForgeCloudFunction) {}

  enter(request: ForgeEnterRequest): ApiResult<ForgeEnterResponse> {
    return this.forgeFunction.enter(request);
  }

  choose(request: ForgeChooseRequest): ApiResult<ForgeChooseResponse> {
    return this.forgeFunction.choose(request);
  }

  complete(request: ForgeCompleteRequest): ApiResult<ForgeCompleteResponse> {
    return this.forgeFunction.complete(request);
  }
}
