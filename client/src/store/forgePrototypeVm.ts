import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ForgeChooseRequest,
  ForgeChooseResponse,
  ForgeChoiceView,
  ForgeCompleteResponse,
  ForgeCompleteRequest,
  ForgeEnterRequest,
  ForgeEnterResponse,
} from "../../../shared/types/forge.types.js";

export interface ForgePrototypeAdapter {
  enter(request: ForgeEnterRequest): ApiResult<ForgeEnterResponse>;
  choose(request: ForgeChooseRequest): ApiResult<ForgeChooseResponse>;
  complete(request: ForgeCompleteRequest): ApiResult<ForgeCompleteResponse>;
}

export type ForgePrototypeStatus = "idle" | "entered" | "chosen" | "completed" | "error";

export interface ForgePrototypeState {
  status: ForgePrototypeStatus;
  runId?: string;
  stageNo?: number;
  durationSec?: number;
  choices: ForgeChoiceView[];
  recommendedChoiceId?: string;
  selectedChoiceId?: string;
  rewards: ForgeCompleteResponse["rewards"];
  eventNames: string[];
  errorCode?: string;
}

export class ForgePrototypeVm {
  private state: ForgePrototypeState = {
    status: "idle",
    choices: [],
    rewards: [],
    eventNames: [],
  };

  constructor(
    private readonly adapter: ForgePrototypeAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): ForgePrototypeState {
    return {
      ...this.state,
      choices: [...this.state.choices],
      rewards: [...this.state.rewards],
      eventNames: [...this.state.eventNames],
    };
  }

  enter(stageId: string): ForgePrototypeState {
    const result = this.adapter.enter({ meta: this.metaFactory(), stageId });
    if (!result.ok || !result.data) {
      return this.fail(result.errorCode);
    }

    this.applyEnter(result.data);
    return this.snapshot();
  }

  choose(choiceId?: string): ForgePrototypeState {
    if (!this.state.runId) {
      return this.fail("ERR_FORGE_RUN_MISSING");
    }

    const result = this.adapter.choose({
      meta: this.metaFactory(),
      runId: this.state.runId,
      choiceId,
      timedOut: choiceId === undefined,
    });

    if (!result.ok || !result.data) {
      return this.fail(result.errorCode);
    }

    this.state = {
      ...this.state,
      status: "chosen",
      selectedChoiceId: result.data.choiceId,
      errorCode: undefined,
    };

    return this.snapshot();
  }

  complete(): ForgePrototypeState {
    if (!this.state.runId) {
      return this.fail("ERR_FORGE_RUN_MISSING");
    }

    const result = this.adapter.complete({
      meta: this.metaFactory(),
      runId: this.state.runId,
    });

    if (!result.ok || !result.data) {
      return this.fail(result.errorCode);
    }

    this.state = {
      ...this.state,
      status: "completed",
      selectedChoiceId: result.data.choiceId,
      rewards: result.data.rewards,
      eventNames: result.data.eventNames,
      errorCode: undefined,
    };

    return this.snapshot();
  }

  private applyEnter(data: ForgeEnterResponse): void {
    this.state = {
      status: "entered",
      runId: data.runId,
      stageNo: data.stageNo,
      durationSec: data.durationSec,
      choices: data.choices,
      recommendedChoiceId: data.recommendedChoiceId,
      rewards: [],
      eventNames: [],
      errorCode: undefined,
    };
  }

  private fail(errorCode = "ERR_UNKNOWN"): ForgePrototypeState {
    this.state = {
      ...this.state,
      status: "error",
      errorCode,
    };

    return this.snapshot();
  }
}
