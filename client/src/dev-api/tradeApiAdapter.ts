import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeTradeCloudFunction } from "../../../server/cloudfunctions/trade/index.js";
import type {
  TradeListRequest,
  TradeListResponse,
  TradeListItemRequest,
  TradeListItemResponse,
  TradeBuyRequest,
  TradeBuyResponse,
  TradeCancelRequest,
  TradeCancelResponse,
} from "../../../shared/types/trade.types.js";

export class TradeApiAdapter {
  constructor(private readonly fn: FakeTradeCloudFunction) {}

  list(request: TradeListRequest): ApiResult<TradeListResponse> {
    return this.fn.list(request);
  }

  listItem(request: TradeListItemRequest): ApiResult<TradeListItemResponse> {
    return this.fn.listItem(request);
  }

  buy(request: TradeBuyRequest): ApiResult<TradeBuyResponse> {
    return this.fn.buy(request);
  }

  cancel(request: TradeCancelRequest): ApiResult<TradeCancelResponse> {
    return this.fn.cancel(request);
  }
}
