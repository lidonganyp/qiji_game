import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildLoginScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "login");
}
