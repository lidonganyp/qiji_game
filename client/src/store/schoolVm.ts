import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  SchoolInfoRequest,
  SchoolInfoResponse,
  SchoolActivateRequest,
  SchoolActivateResponse,
  EquipmentSchoolState,
  SchoolDefinition,
} from "../../../shared/types/school.types.js";

export interface SchoolAdapter {
  info(request: SchoolInfoRequest): ApiResult<SchoolInfoResponse>;
  activate(request: SchoolActivateRequest): ApiResult<SchoolActivateResponse>;
}

export interface SchoolVmState {
  state: EquipmentSchoolState | null;
  definitions: SchoolDefinition[];
  lastActivate: SchoolActivateResponse | null;
  errorCode?: string;
}

export class SchoolVm {
  private state: SchoolVmState = { state: null, definitions: [], lastActivate: null };

  constructor(
    private readonly adapter: SchoolAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): SchoolVmState {
    return { ...this.state, definitions: [...this.state.definitions] };
  }

  load(): SchoolVmState {
    const result = this.adapter.info({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      state: result.data.state,
      definitions: result.data.definitions,
      lastActivate: null,
    };
    return this.snapshot();
  }

  activate(equipmentIds: string[]): SchoolVmState {
    const result = this.adapter.activate({ meta: this.metaFactory(), equipmentIds });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      ...this.state,
      state: { equippedSchools: result.data.newSchools, activeBonuses: result.data.activeBonuses },
      lastActivate: result.data,
    };
    return this.snapshot();
  }
}
