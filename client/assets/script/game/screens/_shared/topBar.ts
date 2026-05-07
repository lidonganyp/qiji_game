import { Color, Label, Node } from "cc";
import { DESIGN_W, P, TOP_BAR_H, TOP_BAR_Y, btn, divider, fillR, g, lbl, n, panel } from "./draw";

export interface TopBarCtx {
    key: string;
    title: string;
    subtitle: string;
    onBack: () => void;
    role?: { name: string; level: string; power: string };
    currency?: { stone: string; jade: string };
    isAdmin?: boolean;
}

const PILL_BG = new Color(38, 33, 24, 230);
const PILL_BORDER = new Color(108, 86, 48, 220);

function pill(parent: Node, x: number, y: number, w: number, text: string, tone: Color) {
    panel(parent, x, y, w, 30, PILL_BG, PILL_BORDER, 14, 1);
    lbl(parent, text, x, y, w - 12, 24, 12, tone, Label.HorizontalAlign.CENTER);
}

export function buildTopBar(parent: Node, ctx: TopBarCtx): Node {
    const root = n(`${ctx.key}_topbar`, parent, 0, TOP_BAR_Y, DESIGN_W, TOP_BAR_H);
    fillR(g(root), P.panel, -DESIGN_W / 2, -TOP_BAR_H / 2, DESIGN_W, TOP_BAR_H);
    btn(root, "返回", -286, 0, 118, 52, P.steel, P.steelH, P.textDim, ctx.onBack, 16);
    lbl(root, ctx.title, -126, 14, 360, 34, 24, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(root, ctx.subtitle, -126, -18, 450, 28, 13, P.textDim, Label.HorizontalAlign.LEFT);

    if (!ctx.isAdmin) {
        const role = ctx.role ?? { name: "玄铁客", level: "Lv.150", power: "战力 18.2万" };
        const cur = ctx.currency ?? { stone: "灵石 12.8万", jade: "仙玉 680+" };
        const pillRow = n(`${ctx.key}_pillrow`, parent, 0, TOP_BAR_Y - TOP_BAR_H / 2 - 20, DESIGN_W, 36);
        fillR(g(pillRow), P.panelDk, -DESIGN_W / 2, -18, DESIGN_W, 36);
        lbl(pillRow, role.name, -300, 0, 120, 28, 14, P.text, Label.HorizontalAlign.LEFT);
        pill(pillRow, -188, 0, 70, role.level, P.textGold);
        pill(pillRow, -100, 0, 110, role.power, P.textGold);
        pill(pillRow, 80, 0, 130, cur.stone, P.textGold);
        pill(pillRow, 222, 0, 110, cur.jade, P.textGold);
    }

    divider(parent, 512, DESIGN_W, P.border);
    return root;
}
