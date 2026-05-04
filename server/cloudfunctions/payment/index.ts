import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ConfigRecord, ShopConfig } from "../../../shared/types/config.types.js";
import type { ForgeReward } from "../../../shared/types/forge.types.js";
import type {
  PayCallbackRequest,
  PayCallbackResponse,
  PaymentOrderView,
  PaymentOrderStatus,
  ShopPayCreateRequest,
  ShopPayCreateResponse
} from "../../../shared/types/payment.types.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

interface PaymentOrderRecord extends PaymentOrderView {
  requestId: string;
  scene: ShopPayCreateRequest["scene"];
  rewards: ForgeReward[];
}

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakePaymentCloudFunction([]) as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakePaymentCloudFunction {
  private readonly orders = new Map<string, PaymentOrderRecord>();
  private readonly requestIndex = new Map<string, string>();
  private readonly channelIndex = new Map<string, string>();

  constructor(
    private readonly records: ConfigRecord[],
    private readonly assetStore = new InMemoryAssetStore()
  ) {}

  createOrder(request: ShopPayCreateRequest): ApiResult<ShopPayCreateResponse> {
    try {
      const requestKey = paymentRequestKey(request.meta.roleId, request.meta.requestId);
      const existingOrderId = this.requestIndex.get(requestKey);
      if (existingOrderId) {
        const existing = this.orders.get(existingOrderId);
        if (existing) {
          if (existing.productId !== request.productId || existing.scene !== request.scene) {
            return error("ERR_PAY_IDEMPOTENCY_CONFLICT", "error.pay_idempotency_conflict");
          }
          return okCreateResponse(request.meta.requestId, existing);
        }
      }

      const product = this.findProduct(request.productId);
      if (!product || product.payType !== "iap" || product.currencyType !== "cny") {
        return error("ERR_CONFIG_MISSING", "error.config_missing");
      }

      const orderId = `${request.meta.roleId}:${product.productId}:${request.meta.requestId}`;
      const order: PaymentOrderRecord = {
        orderId,
        requestId: request.meta.requestId,
        scene: request.scene,
        roleId: request.meta.roleId,
        productId: product.productId,
        amount: product.price,
        currencyType: "cny",
        status: "created",
        rewards: product.items.map((item) => ({
          itemId: item.itemId,
          amount: item.amount,
          bindRule: "bound"
        }))
      };

      this.orders.set(orderId, order);
      this.requestIndex.set(requestKey, orderId);

      return okCreateResponse(request.meta.requestId, order);
    } catch (err) {
      return error("ERR_INTERNAL", "error.internal");
    }
  }

  callback(request: PayCallbackRequest): ApiResult<PayCallbackResponse> {
    try {
      if (request.sandboxSignature !== "sandbox-ok") {
        return error("ERR_PAY_INVALID_SIGNATURE", "error.pay_invalid_signature");
      }

      const order = this.orders.get(request.orderId);
      if (!order) {
        return error("ERR_CONFIG_MISSING", "error.config_missing");
      }

      const existingOrderId = this.channelIndex.get(request.channelTradeNo);
      if (existingOrderId && existingOrderId !== request.orderId) {
        return error("ERR_PAY_DUPLICATE_CALLBACK", "error.pay_duplicate_callback");
      }

      if (order.status === "risk_hold") {
        return error("ERR_PAY_RISK_HOLD", "error.pay_risk_hold");
      }

      if (order.status === "delivered") {
        if (isSameSuccessfulCallback(order, request)) {
          return this.deliverOrder(order, request.timestamp);
        }
        return error("ERR_PAY_ORDER_CLOSED", "error.pay_order_closed");
      }

      if (order.status !== "created") {
        return error("ERR_PAY_ORDER_CLOSED", "error.pay_order_closed");
      }

      if (request.status !== "success") {
        order.status = "risk_hold";
        return error("ERR_PAY_ORDER_CLOSED", "error.pay_order_closed");
      }

      if (request.paidAmount !== order.amount) {
        order.status = "risk_hold";
        order.channelTradeNo = request.channelTradeNo;
        this.channelIndex.set(request.channelTradeNo, order.orderId);
        return error("ERR_PAY_AMOUNT_MISMATCH", "error.pay_amount_mismatch");
      }

      order.status = "paid";
      order.channelTradeNo = request.channelTradeNo;
      this.channelIndex.set(request.channelTradeNo, order.orderId);

      return this.deliverOrder(order, request.timestamp);
    } catch (err) {
      return error("ERR_INTERNAL", "error.internal");
    }
  }

  private deliverOrder(order: PaymentOrderRecord, createdAt: number): ApiResult<PayCallbackResponse> {
    const previousStatus: PaymentOrderStatus = order.status;

    const grant = this.assetStore.grantRewards({
      roleId: order.roleId,
      rewards: order.rewards,
      source: "payment",
      operationId: `payment:${order.orderId}:deliver`,
      createdAt
    });

    if (!grant.ok) {
      order.status = previousStatus;
      return error(grant.errorCode, grant.messageKey);
    }

    order.status = "delivered";

    return {
      ok: true,
      data: {
        order: toOrderView(order),
        rewards: order.rewards,
        assetApplied: grant.applied,
        ledgerEntries: grant.ledgerEntries,
        assetSnapshot: grant.state
      }
    };
  }

  private findProduct(productId: string): ShopConfig | undefined {
    return this.records.find(
      (record): record is ShopConfig =>
        record.table === "shop_config" && record.productId === productId
    );
  }
}

function isSameSuccessfulCallback(order: PaymentOrderRecord, request: PayCallbackRequest): boolean {
  return request.status === "success"
    && request.paidAmount === order.amount
    && order.channelTradeNo === request.channelTradeNo;
}

function okCreateResponse(
  requestId: string,
  order: PaymentOrderRecord
): ApiResult<ShopPayCreateResponse> {
  return {
    ok: true,
    data: {
      requestId,
      order: toOrderView(order),
      sandboxPayParams: {
        provider: "sandbox",
        orderId: order.orderId,
        amount: order.amount
      }
    }
  };
}

function paymentRequestKey(roleId: string, requestId: string): string {
  return `${roleId}:${requestId}`;
}

function toOrderView(order: PaymentOrderRecord): PaymentOrderView {
  return {
    orderId: order.orderId,
    roleId: order.roleId,
    productId: order.productId,
    amount: order.amount,
    currencyType: order.currencyType,
    status: order.status,
    channelTradeNo: order.channelTradeNo
  };
}

function error<T>(errorCode: string, messageKey: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
