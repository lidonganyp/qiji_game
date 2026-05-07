import { Color, Label, type Node } from "cc";
import {
    DESIGN_H,
    DESIGN_W,
    P,
    btn,
    divider,
    fillR,
    g,
    img,
    lbl,
    n,
} from "./draw";
import type { M0ForgePrototypeSnapshot } from "../../forge/M0ForgePrototypeViewComp";

export interface ResultScreenHost {
    goForge(): void;
    goMain(): void;
    resetVm(): void;
    setResultRewardLabel(label: Label | null): void;
    setResultEventLabel(label: Label | null): void;
}

export interface ToastHost {
    setToastLabel(label: Label | null): void;
}

export function buildResultScreen(host: ResultScreenHost, canvas: Node): Node {
    const root = n("result", canvas, 0, 0, DESIGN_W, DESIGN_H);
    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(20, 50, 16, 18);
    bg.circle(0, 80, 400);
    bg.fill();
    img(root, "result_forge_art", "art/generated/keyart/keyart_forge_loot_16x9", 0, 285, 720, 405, 120);

    const rw = 660, rh = 560;
    const p2 = n("rcard", root, 0, 80, rw, rh);
    img(p2, "reward_popup_bg", "art/generated/ui/ui_reward_popup_bg", 0, 0, rw, rh, 235);
    const gp = g(p2);
    fillR(gp, new Color(10, 14, 20, 80), -rw / 2, -rh / 2, rw, rh, 12);
    gp.strokeColor = P.gold;
    gp.lineWidth = 2;
    gp.roundRect(-rw / 2, -rh / 2, rw, rh, 12);
    gp.stroke();
    fillR(gp, P.gold, -rw / 2, rh / 2 - 6, rw, 6, 3);

    lbl(root, "锻  造  完  成", 0, 300, 600, 60, 34, P.textGold, Label.HorizontalAlign.CENTER);

    divider(root, 248, 540, P.border);

    lbl(root, "本次锻造获得", 0, 212, 560, 38, 16, P.textDim, Label.HorizontalAlign.CENTER);
    img(root, "reward_chest", "art/generated/items/item_treasure_chest", 0, 166, 88, 88, 245);
    host.setResultRewardLabel(
        lbl(root, "—", 0, 150, 580, 60, 26, P.gold, Label.HorizontalAlign.CENTER),
    );

    divider(root, 108, 540, P.border);

    lbl(root, "战斗流水", 0, 72, 560, 32, 14, P.textDim, Label.HorizontalAlign.CENTER);
    host.setResultEventLabel(
        lbl(root, "", 0, 18, 560, 80, 13, P.textDim,
            Label.HorizontalAlign.CENTER, Label.Overflow.RESIZE_HEIGHT),
    );

    divider(root, -72, 540, P.border);

    btn(root, "再次锻造", -175, -148, 290, 80, P.steel, P.steelH, P.text,
        () => {
            host.resetVm();
            host.goForge();
        }, 20);
    btn(root, "返  回  大  厅", 175, -148, 290, 80, P.crimson, P.crimsonH, P.text,
        () => {
            host.resetVm();
            host.goMain();
        }, 20);

    return root;
}

export function refreshResultScreen(
    snap: M0ForgePrototypeSnapshot,
    rewardLabel: Label | null,
    eventLabel: Label | null,
) {
    if (rewardLabel) {
        rewardLabel.string = snap.rewards.length > 0
            ? snap.rewards.map(r => `${r.itemId}  ×${r.amount}（${r.bindRule}）`).join("\n")
            : "无奖励";
    }
    if (eventLabel) {
        eventLabel.string = snap.eventNames.join("  →  ");
    }
}

export function buildToastNode(host: ToastHost, canvas: Node): Node {
    const nd = n("toast", canvas, 0, -380, 600, 72);
    nd.active = false;
    fillR(g(nd), new Color(10, 14, 20, 220), -300, -36, 600, 72, 36);
    host.setToastLabel(
        lbl(nd, "", 0, 0, 560, 68, 16, P.text, Label.HorizontalAlign.CENTER),
    );
    return nd;
}
