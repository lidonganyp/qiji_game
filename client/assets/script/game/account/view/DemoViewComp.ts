import { _decorator } from "cc";
import { CCView, ecs, gui, LayerType } from "../../../oops/OopsBridge";
import { Account } from "../Account";

const { ccclass, property } = _decorator;

/** 视图层对象 */
@ccclass('DemoViewComp')
@ecs.register('DemoView', false)
@gui.register('DemoView', { layer: LayerType.UI, prefab: "gui/demo/demo" })
export class DemoViewComp extends CCView<Account> {
    start() {

    }

    reset() {
        this.node.destroy();
    }
}
