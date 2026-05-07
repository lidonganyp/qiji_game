import type { Node } from "cc";
import { buildParityScreen, type ScreenRouter } from "../_shared/parityScreen";

export function buildDungeonRunScreen(router: ScreenRouter, canvas: Node): Node {
    return buildParityScreen(router, canvas, "dungeonRun");
}
