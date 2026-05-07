import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildTradePriceReferenceScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "tradePriceReference");
}
