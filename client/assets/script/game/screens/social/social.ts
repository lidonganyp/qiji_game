import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildSocialScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "social");
}
