import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildSmithDeliverConfirmScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "smithDeliverConfirm");
}
