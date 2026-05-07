import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ShopPayCreateRequest,
  ShopPayCreateResponse,
} from "../../../shared/types/payment.types.js";
import { type FakePaymentCloudFunction } from "../../../server/cloudfunctions/payment/index.js";

export class PaymentApiAdapter {
  constructor(private readonly fn: FakePaymentCloudFunction) {}
  createOrder(req: ShopPayCreateRequest): ApiResult<ShopPayCreateResponse> {
    return this.fn.createOrder(req);
  }
}
