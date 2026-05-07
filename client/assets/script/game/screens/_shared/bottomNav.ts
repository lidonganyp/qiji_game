import { Node } from "cc";
import { DESIGN_W, FOOTER_NAV_H, FOOTER_NAV_Y, P, btn, divider, fillR, g, n } from "./draw";

export type NavKey = "equipment" | "bag" | "skill" | "map" | "dungeon" | "social" | "shop";

const NAV_ITEMS: Array<[NavKey, string]> = [
    ["equipment", "装备"],
    ["bag", "背包"],
    ["skill", "技能"],
    ["map", "地图"],
    ["dungeon", "副本"],
    ["social", "社交"],
    ["shop", "商城"],
];

export interface BottomNavCtx {
    key: string;
    active: NavKey | "home";
    onNav: (target: string) => void;
}

const ITEM_W = Math.floor(DESIGN_W / NAV_ITEMS.length);

export function buildBottomNavPlayer(parent: Node, ctx: BottomNavCtx): Node {
    const root = n(`${ctx.key}_bottomnav`, parent, 0, FOOTER_NAV_Y, DESIGN_W, FOOTER_NAV_H);
    root.name = `bottom-nav ${ctx.key}`;
    fillR(g(root), P.panelDk, -DESIGN_W / 2, -FOOTER_NAV_H / 2, DESIGN_W, FOOTER_NAV_H);
    divider(parent, FOOTER_NAV_Y + FOOTER_NAV_H / 2, DESIGN_W, P.border);
    NAV_ITEMS.forEach(([navKey, label], i) => {
        const x = -DESIGN_W / 2 + ITEM_W / 2 + i * ITEM_W;
        const isActive = ctx.active === navKey;
        const bg = isActive ? P.recBg : P.panelDk;
        const bgH = isActive ? P.gold : P.panelLt;
        const text = isActive ? P.textGold : P.textDim;
        btn(root, label, x, 0, ITEM_W - 6, FOOTER_NAV_H - 12, bg, bgH, text,
            () => ctx.onNav(navKey), 12);
    });
    return root;
}

export interface AdminBottomNavCtx {
    key: string;
    onBack: () => void;
}

export function buildBottomNavAdmin(parent: Node, ctx: AdminBottomNavCtx): Node {
    const root = n(`${ctx.key}_adminbottom`, parent, 0, FOOTER_NAV_Y, DESIGN_W, FOOTER_NAV_H);
    root.name = `bottom-nav admin ${ctx.key}`;
    fillR(g(root), P.panelDk, -DESIGN_W / 2, -FOOTER_NAV_H / 2, DESIGN_W, FOOTER_NAV_H);
    divider(parent, FOOTER_NAV_Y + FOOTER_NAV_H / 2, DESIGN_W, P.border);
    btn(root, "返回大厅", 0, 0, 320, 60, P.panel, P.panelLt, P.textDim, ctx.onBack, 16);
    return root;
}
