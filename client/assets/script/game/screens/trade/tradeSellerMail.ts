import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildTradeSellerMailScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "tradeSellerMail");
}
