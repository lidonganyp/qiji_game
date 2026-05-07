import { Color, Label, type Node } from "cc";
import {
    DESIGN_H,
    DESIGN_W,
    FOOTER_NAV_Y,
    P,
    TOP_BAR_H,
    TOP_BAR_Y,
    btn,
    divider,
    fillR,
    g,
    img,
    lbl,
    n,
    panel,
    recordAction,
} from "./draw";
import type { GameRuntime } from "../../forge/M0ForgeRuntimeState";
import type {
    ActionTone,
    FeatureAction,
    FeatureItem,
    FeaturePageSpec,
    RuntimeFlowPageSpec,
} from "./featureTypes";

export interface FeaturePageHost {
    showKey(key: string): void;
    goMain(): void;
    handleFeatureAction(pageKey: string, action: FeatureAction): void;
    handleRuntimeFlow(spec: RuntimeFlowPageSpec): void;
    pageStateLabels: Record<string, Label | null>;
    flowStateLabels: Record<string, Label | null>;
    rt: GameRuntime;
}

const FLOW_LINKS: Record<string, [string, string][]> = {
    equipment: [
        ["equipmentDetail", "装备详情"],
        ["refineConfirm", "淬炼确认"],
        ["inheritConfirm", "继承确认"],
    ],
    inventory: [
        ["decomposeConfirm", "分解确认"],
        ["mailDetail", "邮件详情"],
        ["bagOverflow", "背包兜底"],
    ],
    shop: [
        ["paymentResult", "支付结果"],
        ["tradeConfirm", "交易确认"],
        ["weakNetwork", "弱网重试"],
    ],
    guild: [["permissionFallback", "权限反馈"]],
};

export function flowLinksFor(pageKey: string): [string, string][] {
    return FLOW_LINKS[pageKey] ?? [];
}

export function actionColors(tone: ActionTone): { bg: Color; hover: Color } {
    if (tone === "primary") return { bg: P.jade, hover: P.jadeH };
    if (tone === "danger") return { bg: P.crimson, hover: P.crimsonH };
    return { bg: P.steel, hover: P.steelH };
}

export function buildFeaturePage(host: FeaturePageHost, canvas: Node, spec: FeaturePageSpec): Node {
    const root = n(spec.key, canvas, 0, 0, DESIGN_W, DESIGN_H);
    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(spec.accent.r, spec.accent.g, spec.accent.b, 18);
    bg.circle(-120, 120, 360);
    bg.fill();

    img(root, `${spec.key}_hero`, spec.heroPath, 0, 338, 720, 405, 125);

    const topBar = n(`${spec.key}_topbar`, root, 0, TOP_BAR_Y, DESIGN_W, TOP_BAR_H);
    fillR(g(topBar), P.panel, -360, -TOP_BAR_H / 2, DESIGN_W, TOP_BAR_H);
    btn(topBar, "返回", -286, 0, 118, 52, P.steel, P.steelH, P.textDim, () => host.goMain(), 16);
    lbl(topBar, spec.title, -126, 14, 360, 34, 24, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(topBar, spec.subtitle, -126, -18, 450, 28, 13, P.textDim, Label.HorizontalAlign.LEFT);
    divider(root, 512, DESIGN_W, P.border);

    const header = n(`${spec.key}_header`, root, 0, 374, 660, 110);
    fillR(g(header), new Color(10, 14, 20, 140), -330, -55, 660, 110, 8);
    lbl(header, spec.title, -295, 18, 300, 40, 28, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(header, spec.subtitle, -295, -22, 560, 34, 14, P.text, Label.HorizontalAlign.LEFT);

    spec.items.forEach((item, i) => {
        buildFeatureItem(host, root, spec.key, item, 250 - i * 138);
    });

    const statePanel = n(`${spec.key}_state`, root, 0, -208, 660, 84);
    fillR(g(statePanel), P.panelDk, -330, -42, 660, 84, 8);
    lbl(statePanel, "交互反馈", -300, 20, 140, 28, 13, P.textDim, Label.HorizontalAlign.LEFT);
    host.pageStateLabels[spec.key] = lbl(
        statePanel,
        host.rt.featureStateSummary(spec.key),
        -300,
        -14,
        600,
        34,
        16,
        P.text,
        Label.HorizontalAlign.LEFT,
    );

    const primaryTone = actionColors(spec.primaryAction.tone ?? "primary");
    const secondaryTone = actionColors(spec.secondaryAction.tone ?? "secondary");
    btn(root, spec.secondaryAction.text, -178, -308, 320, 78,
        secondaryTone.bg, secondaryTone.hover, P.text,
        () => host.handleFeatureAction(spec.key, spec.secondaryAction), 18);
    btn(root, spec.primaryAction.text, 178, -308, 320, 78,
        primaryTone.bg, primaryTone.hover, P.text,
        () => host.handleFeatureAction(spec.key, spec.primaryAction), 18);

    buildFlowLinks(host, root, spec.key);

    divider(root, -510, DESIGN_W, P.border);
    btn(root, "返回大厅", 0, FOOTER_NAV_Y, 300, 64, P.panel, P.panelLt, P.textDim,
        () => host.goMain(), 16);

    return root;
}

export function buildFlowLinks(host: FeaturePageHost, parent: Node, pageKey: string) {
    const links = flowLinksFor(pageKey);
    if (links.length === 0) return;

    const startX = links.length === 1 ? 0 : -220;
    links.forEach(([key, label], index) => {
        const x = links.length === 1 ? 0 : startX + index * 220;
        btn(parent, label, x, -408, 202, 54, P.panel, P.panelLt, P.textDim,
            () => {
                recordAction(`flow:open:${key}`);
                host.showKey(key);
            }, 13);
    });
}

export function buildFeatureItem(
    host: FeaturePageHost,
    parent: Node,
    pageKey: string,
    item: FeatureItem,
    y: number,
) {
    const row = n(`${pageKey}_${item.title}`, parent, 0, y, 660, 120);
    const gx = g(row);
    fillR(gx, P.panel, -330, -60, 660, 120, 8);
    gx.strokeColor = P.border;
    gx.lineWidth = 1;
    gx.roundRect(-330, -60, 660, 120, 8);
    gx.stroke();
    img(row, `${pageKey}_item_icon`, item.icon, -274, 0, 76, 76, 235);
    lbl(row, item.title, -218, 26, 280, 32, 20, P.text, Label.HorizontalAlign.LEFT);
    lbl(row, item.subtitle, -218, -5, 330, 28, 13, P.textDim, Label.HorizontalAlign.LEFT);
    lbl(row, item.meta, -218, -34, 260, 26, 12, P.gold, Label.HorizontalAlign.LEFT);
    const tone = actionColors(item.action.tone ?? "secondary");
    btn(row, item.action.text, 244, 0, 128, 60, tone.bg, tone.hover, P.text,
        () => host.handleFeatureAction(pageKey, item.action), 16);
}

export function buildRuntimeFlowPage(
    host: FeaturePageHost,
    canvas: Node,
    spec: RuntimeFlowPageSpec,
): Node {
    const root = n(spec.key, canvas, 0, 0, DESIGN_W, DESIGN_H);
    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(240, 199, 109, 16);
    bg.circle(120, 120, 360);
    bg.fill();

    img(root, `${spec.key}_hero`, spec.heroPath, 0, 330, 720, 405, 120);

    const topBar = n(`${spec.key}_topbar`, root, 0, TOP_BAR_Y, DESIGN_W, TOP_BAR_H);
    fillR(g(topBar), P.panel, -360, -TOP_BAR_H / 2, DESIGN_W, TOP_BAR_H);
    btn(topBar, "返回", -286, 0, 118, 52, P.steel, P.steelH, P.textDim,
        () => host.showKey(spec.parentKey), 16);
    lbl(topBar, spec.title, -126, 14, 360, 34, 24, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(topBar, spec.subtitle, -126, -18, 450, 28, 13, P.textDim, Label.HorizontalAlign.LEFT);
    divider(root, 512, DESIGN_W, P.border);

    panel(root, 0, 210, 660, 250, P.panel, P.border, 8, 1);
    lbl(root, spec.title, -300, 305, 600, 42, 26, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(root, spec.subtitle, -300, 266, 600, 34, 15, P.textDim, Label.HorizontalAlign.LEFT);
    spec.rows.forEach(([label, value], index) => {
        const y = 220 - index * 50;
        panel(root, 0, y, 600, 42, P.panelDk, P.border, 6, 1);
        lbl(root, label, -278, y, 160, 34, 13, P.textDim, Label.HorizontalAlign.LEFT);
        lbl(root, value, -90, y, 360, 34, 15, P.text, Label.HorizontalAlign.LEFT);
    });

    panel(root, 0, -70, 660, 130, P.panelDk, P.borderLt, 8, 1);
    lbl(root, "风险与兜底", -300, -35, 180, 30, 14, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(root, spec.risk, -300, -82, 600, 60, 15, P.textDim,
        Label.HorizontalAlign.LEFT, Label.Overflow.RESIZE_HEIGHT);

    host.flowStateLabels[spec.key] = lbl(root, "等待确认", 0, -172, 620, 40, 16,
        P.text, Label.HorizontalAlign.CENTER);

    btn(root, "取消", -178, -278, 320, 78, P.steel, P.steelH, P.text,
        () => host.showKey(spec.parentKey), 18);
    btn(root, spec.confirmText, 178, -278, 320, 78, P.jade, P.jadeH, P.text,
        () => host.handleRuntimeFlow(spec), 18);

    if (spec.key === "refineConfirm") {
        btn(root, "查看结果", 0, -390, 320, 54, P.panel, P.panelLt, P.textDim,
            () => host.showKey("refineResult"), 14);
    }

    divider(root, -510, DESIGN_W, P.border);
    btn(root, "返回大厅", 0, FOOTER_NAV_Y, 300, 64, P.panel, P.panelLt, P.textDim,
        () => host.goMain(), 16);

    return root;
}
