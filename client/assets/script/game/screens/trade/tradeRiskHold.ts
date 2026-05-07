import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildTradeRiskHoldScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "tradeRiskHold");
}
