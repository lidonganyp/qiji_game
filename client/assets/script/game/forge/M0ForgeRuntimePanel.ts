import { _decorator, Button, Color, Component, Label, Node, Sprite, UITransform, Vec3 } from "cc";
import { M0ForgePrototypeSnapshot, M0ForgePrototypeViewComp } from "./M0ForgePrototypeViewComp";
import { M0ForgeRuntimeVm } from "./M0ForgeRuntimeVm";

const { ccclass } = _decorator;

@ccclass("M0ForgeRuntimePanel")
export class M0ForgeRuntimePanel extends Component {
    private view: M0ForgePrototypeViewComp | null = null;
    private vm = new M0ForgeRuntimeVm();

    start() {
        const panel = this.createPanel();
        this.view = panel.addComponent(M0ForgePrototypeViewComp);

        this.view.statusLabel = this.createLabel(panel, "status: idle", -470, 250, 24);
        this.view.stageLabel = this.createLabel(panel, "stage pending", -470, 210, 22);
        this.view.choicesLabel = this.createLabel(panel, "choices pending", -470, 150, 20);
        this.view.rewardLabel = this.createLabel(panel, "rewards pending", -470, 10, 20);
        this.view.eventLabel = this.createLabel(panel, "", -470, -110, 18);

        this.createButton(panel, "进入熔炉", -300, -230, () => this.enterForge());
        this.createButton(panel, "选择推荐", -60, -230, () => this.chooseRecommended());
        this.createButton(panel, "结算", 180, -230, () => this.completeForge());

        this.render();
    }

    private enterForge() {
        this.vm.enter();
        this.render();
    }

    private chooseRecommended() {
        this.vm.chooseRecommended();
        this.render();
    }

    private completeForge() {
        this.vm.complete();
        this.render();
    }

    private render() {
        this.view?.render(this.snapshot());
    }

    private snapshot(): M0ForgePrototypeSnapshot {
        return this.vm.snapshot();
    }

    private createPanel(): Node {
        const panel = new Node("M0ForgeRuntimePanel");
        panel.setParent(this.node);
        panel.setPosition(new Vec3(0, 0, 0));

        const transform = panel.addComponent(UITransform);
        transform.setContentSize(1040, 620);

        const background = panel.addComponent(Sprite);
        background.color = new Color(18, 24, 32, 230);

        return panel;
    }

    private createLabel(parent: Node, text: string, x: number, y: number, size: number): Label {
        const node = new Node(`label_${text.slice(0, 12)}`);
        node.setParent(parent);
        node.setPosition(new Vec3(x, y, 0));

        const transform = node.addComponent(UITransform);
        transform.setContentSize(900, 80);

        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = size;
        label.lineHeight = size + 8;
        label.color = new Color(230, 238, 245, 255);

        return label;
    }

    private createButton(parent: Node, title: string, x: number, y: number, onClick: () => void) {
        const node = new Node(`button_${title}`);
        node.setParent(parent);
        node.setPosition(new Vec3(x, y, 0));

        const transform = node.addComponent(UITransform);
        transform.setContentSize(180, 56);

        const sprite = node.addComponent(Sprite);
        sprite.color = new Color(58, 116, 190, 255);

        const button = node.addComponent(Button);
        button.transition = Button.Transition.COLOR;
        node.on(Button.EventType.CLICK, onClick, this);

        const labelNode = new Node(`button_label_${title}`);
        labelNode.setParent(node);
        labelNode.setPosition(new Vec3(0, 0, 0));
        labelNode.addComponent(UITransform).setContentSize(160, 40);

        const label = labelNode.addComponent(Label);
        label.string = title;
        label.fontSize = 22;
        label.lineHeight = 28;
        label.color = new Color(255, 255, 255, 255);
    }
}
