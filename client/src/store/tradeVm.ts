import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  TradeListRequest,
  TradeListResponse,
  TradeListItemRequest,
  TradeListItemResponse,
  TradeBuyRequest,
  TradeBuyResponse,
  TradeCancelRequest,
  TradeCancelResponse,
  TradeListing,
} from "../../../shared/types/trade.types.js";

export interface TradeAdapter {
  list(request: TradeListRequest): ApiResult<TradeListResponse>;
  listItem(request: TradeListItemRequest): ApiResult<TradeListItemResponse>;
  buy(request: TradeBuyRequest): ApiResult<TradeBuyResponse>;
  cancel(request: TradeCancelRequest): ApiResult<TradeCancelResponse>;
}

export interface TradeVmState {
  listings: TradeListing[];
  total: number;
  page: number;
  lastBuyResult: { success: boolean; itemId: string; price: number; tax: number } | null;
  errorCode?: string;
}

export class TradeVm {
  private vmState: TradeVmState = { listings: [], total: 0, page: 1, lastBuyResult: null };

  constructor(
    private readonly adapter: TradeAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): TradeVmState {
    return { ...this.vmState, listings: [...this.vmState.listings] };
  }

  load(page?: number, filter?: TradeListRequest["filter"]): TradeVmState {
    const result = this.adapter.list({ meta: this.metaFactory(), page, pageSize: 20, filter });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      ...this.vmState,
      listings: result.data.listings,
      total: result.data.total,
      page: result.data.page,
    };
    return this.snapshot();
  }

  listItem(itemId: string, price: number, currency: "xianyu_unbound" | "lingshi"): TradeVmState {
    const result = this.adapter.listItem({ meta: this.metaFactory(), itemId, price, currency });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    return this.load();
  }

  buy(listingId: string): TradeVmState {
    const result = this.adapter.buy({ meta: this.metaFactory(), listingId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      ...this.vmState,
      lastBuyResult: {
        success: result.data.success,
        itemId: result.data.itemId,
        price: result.data.price,
        tax: result.data.tax,
      },
      listings: this.vmState.listings.filter((l) => l.listingId !== listingId),
    };
    return this.snapshot();
  }

  cancel(listingId: string): TradeVmState {
    const result = this.adapter.cancel({ meta: this.metaFactory(), listingId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      ...this.vmState,
      listings: this.vmState.listings.filter((l) => l.listingId !== listingId),
    };
    return this.snapshot();
  }
}
