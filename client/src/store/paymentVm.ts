import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ShopPayCreateRequest,
  ShopPayCreateResponse,
  PaymentOrderStatus,
  PaymentOrderView,
} from "../../../shared/types/payment.types.js";

export interface PaymentAdapter {
  createOrder(request: ShopPayCreateRequest): ApiResult<ShopPayCreateResponse>;
}

export type PaymentVmStatus =
  | "idle"
  | "creating"
  | "pending_pay"
  | "paid"
  | "delivered"
  | "risk_hold"
  | "error";

export interface PaymentVmState {
  status: PaymentVmStatus;
  currentOrder: PaymentOrderView | null;
  lastResult: ShopPayCreateResponse | null;
  errorCode?: string;
}

export class PaymentVm {
  private state: PaymentVmState = { status: "idle", currentOrder: null, lastResult: null };

  constructor(
    private readonly adapter: PaymentAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): PaymentVmState {
    return { ...this.state };
  }

  createOrder(productId: string): PaymentVmState {
    this.state = { ...this.state, status: "creating" };
    const result = this.adapter.createOrder({ meta: this.metaFactory(), productId, scene: "shop" });
    if (!result.ok || !result.data) {
      this.state = {
        status: "error",
        currentOrder: null,
        lastResult: null,
        errorCode: result.errorCode,
      };
      return this.snapshot();
    }
    this.state = {
      status: "pending_pay",
      currentOrder: result.data.order,
      lastResult: result.data,
    };
    return this.snapshot();
  }

  applyOrderUpdate(order: PaymentOrderView): PaymentVmState {
    if (this.state.currentOrder && this.state.currentOrder.orderId !== order.orderId) {
      this.state = { ...this.state, errorCode: "ERR_PAY_ORDER_MISMATCH" };
      return this.snapshot();
    }

    this.state = { ...this.state, currentOrder: order, status: toVmStatus(order.status) };
    return this.snapshot();
  }
}

function toVmStatus(status: PaymentOrderStatus): PaymentVmStatus {
  switch (status) {
    case "created":
      return "pending_pay";
    case "paid":
      return "paid";
    case "delivered":
      return "delivered";
    case "risk_hold":
      return "risk_hold";
  }
}
