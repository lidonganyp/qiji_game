import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildForgeBuildHistoryScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "forgeBuildHistory");
}
