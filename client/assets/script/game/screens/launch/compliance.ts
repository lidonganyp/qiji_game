import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildComplianceScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "compliance");
}
