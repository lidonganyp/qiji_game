import { Button, Color, Label, Node, Vec3 } from "cc";
import {
    DESIGN_H,
    DESIGN_W,
    FOOTER_NAV_H,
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
    recordSelection,
} from "./draw";
import type {
    M0ForgeChoiceView,
    M0ForgePrototypeSnapshot,
} from "../../forge/M0ForgePrototypeViewComp";
import type { M0ForgeRuntimeVm } from "../../forge/M0ForgeRuntimeVm";

export interface CoreScreenHost {
    vm: M0ForgeRuntimeVm;
    selectedId: string;
    topBarLabels: Record<string, Label | null>;
    mapBarLabels: Record<string, Label | null>;
    battleLogLabel: Label | null;
    choiceContainer: Node | null;
    forgeStageLabel: Label | null;
    showKey(key: string): void;
    goMain(): void;
    goForge(): void;
    goResult(): void;
    refreshChoices(snap: M0ForgePrototypeSnapshot): void;
    setBattleLogLabel(label: Label | null): void;
    setForgeStageLabel(label: Label | null): void;
    setChoiceContainer(node: Node | null): void;
    setSelectedId(id: string): void;
}

export function choiceIconPath(choiceId: string): string {
    const paths: Record<string, string> = {
        forge_choice_thunder_001: "art/generated/icons/icon_build_crit",
        forge_choice_drop_001: "art/generated/icons/icon_build_leech",
        forge_choice_refine_001: "art/generated/icons/icon_build_fire_rain",
    };
    return paths[choiceId] ?? "art/generated/icons/icon_forge";
}

function buildMiniPill(parent: Node, x: number, y: number, w: number, text: string): Label {
    const pill = n("mini_pill", parent, x, y, w, 32);
    const gx = g(pill);
    fillR(gx, new Color(0, 0, 0, 86), -w / 2, -16, w, 32, 16);
    gx.strokeColor = new Color(255, 255, 255, 31);
    gx.lineWidth = 1;
    gx.roundRect(-w / 2, -16, w, 32, 16);
    gx.stroke();
    return lbl(pill, text, 0, 0, w - 16, 28, 17, new Color(239, 226, 199, 255), Label.HorizontalAlign.CENTER);
}

function buildTag(parent: Node, x: number, y: number, text: string, bg: Color, color: Color) {
    const tag = n("quality_tag", parent, x, y, 188, 32);
    const gx = g(tag);
    fillR(gx, bg, -94, -16, 188, 32, 16);
    gx.strokeColor = new Color(255, 255, 255, 31);
    gx.lineWidth = 1;
    gx.roundRect(-94, -16, 188, 32, 16);
    gx.stroke();
    lbl(tag, text, 0, 0, 176, 28, 16, color, Label.HorizontalAlign.CENTER);
}

function buildBattleRow(parent: Node, y: number, dotColor: Color, text: string, meta: string): Label {
    const row = g(n("battle_row", parent, 0, y, 632, 50));
    fillR(row, new Color(255, 255, 255, 9), -316, -25, 632, 50, 8);
    row.strokeColor = new Color(255, 255, 255, 20);
    row.lineWidth = 1;
    row.roundRect(-316, -25, 632, 50, 8);
    row.stroke();
    const dot = g(n("battle_dot", parent, -306, y, 16, 16));
    dot.fillColor = dotColor;
    dot.circle(0, 0, 5);
    dot.fill();
    const textLabel = lbl(parent, text, 99, y, 430, 34, 18, P.textDim, Label.HorizontalAlign.LEFT);
    lbl(parent, meta, 278, y, 72, 34, 16, P.textGold, Label.HorizontalAlign.RIGHT);
    return textLabel;
}

function buildFeatureButton(
    host: CoreScreenHost,
    parent: Node, x: number, y: number,
    title: string, sub: string, key: string, w = 316,
) {
    const nd = n("feature_button", parent, x, y, w, 80);
    const gx = g(nd);
    const draw = (fill: Color) => {
        gx.clear();
        fillR(gx, fill, -w / 2, -40, w, 80, 8);
        gx.strokeColor = new Color(255, 255, 255, 26);
        gx.lineWidth = 1;
        gx.roundRect(-w / 2, -40, w, 80, 8);
        gx.stroke();
    };
    draw(new Color(255, 255, 255, 12));
    nd.addComponent(Button).transition = Button.Transition.NONE;
    nd.on(Button.EventType.CLICK, () => host.showKey(key));
    nd.on(Node.EventType.TOUCH_START, () => draw(new Color(255, 255, 255, 20)));
    nd.on(Node.EventType.TOUCH_END, () => draw(new Color(255, 255, 255, 12)));
    nd.on(Node.EventType.TOUCH_CANCEL, () => draw(new Color(255, 255, 255, 12)));
    lbl(nd, title, 0, 14, w - 44, 30, 20, P.text, Label.HorizontalAlign.CENTER);
    lbl(nd, sub, 0, -18, w - 44, 28, 16, P.textDim, Label.HorizontalAlign.CENTER);
}

function buildChoiceCard(
    host: CoreScreenHost,
    parent: Node, choice: M0ForgeChoiceView,
    x: number, y: number, cw: number, ch: number,
    selected: boolean, recommendedId?: string,
) {
    const isRec = choice.choiceId === recommendedId;
    const bgC = selected ? P.selBg : (isRec ? P.recBg : P.panel);
    const brdC = selected ? P.goldLt : (isRec ? new Color(48, 152, 88) : P.border);

    const nd = n("card", parent, x, y, cw, ch);
    const gx = g(nd);
    fillR(gx, bgC, -cw / 2, -ch / 2, cw, ch, 8);
    gx.strokeColor = brdC;
    gx.lineWidth = selected ? 2.5 : 1.5;
    gx.roundRect(-cw / 2, -ch / 2, cw, ch, 8);
    gx.stroke();
    const stripC = selected ? P.gold : (isRec ? new Color(40, 148, 80) : P.border);
    fillR(gx, stripC, -cw / 2, -ch / 2, 5, ch, 3);

    let bx = -cw / 2 + 22;
    if (isRec) {
        const bn = n("rec", nd, bx + 36, ch / 2 - 16, 78, 24);
        fillR(g(bn), new Color(24, 100, 56), -39, -12, 78, 24, 12);
        lbl(bn, "★ 推荐", 0, 0, 74, 22, 12, P.white, Label.HorizontalAlign.CENTER);
        bx += 88;
    }
    if (selected) {
        const sn = n("sel", nd, bx + 32, ch / 2 - 16, 66, 24);
        fillR(g(sn), new Color(60, 138, 38), -33, -12, 66, 24, 12);
        lbl(sn, "已选", 0, 0, 62, 22, 12, P.white, Label.HorizontalAlign.CENTER);
    }

    img(nd, "choice_icon", choiceIconPath(choice.choiceId), -cw / 2 + 58, -16, 76, 76, 235);
    lbl(nd, choice.textKey, -cw / 2 + 112, 12, cw - 122, 38, 24,
        selected ? P.goldLt : P.text, Label.HorizontalAlign.LEFT);

    const DESC: Record<string, string> = {
        forge_choice_thunder_001: "引天雷入剑，攻势如电，锋芒毕露",
        forge_choice_drop_001: "寒冰凝铁，韧性倍增，坚不可摧",
        forge_choice_refine_001: "灵气入刃，蕴藏灵力，变化莫测",
    };
    lbl(nd, DESC[choice.choiceId] ?? "强化路线",
        -cw / 2 + 112, -26, cw - 122, 32, 14, P.textDim, Label.HorizontalAlign.LEFT);

    nd.on(Node.EventType.TOUCH_END, () => {
        host.setSelectedId(choice.choiceId);
        recordSelection(choice.choiceId);
        host.refreshChoices(host.vm.snapshot());
    });
}

export function refreshChoicesState(host: CoreScreenHost, snap: M0ForgePrototypeSnapshot) {
    if (!host.choiceContainer) return;
    host.choiceContainer.removeAllChildren();

    const cw = 680, ch = 148, gap = 12;
    const N = snap.choices.length;
    const totalH = N * ch + (N - 1) * gap;
    const startY = totalH / 2 - ch / 2;

    snap.choices.forEach((choice, i) => {
        const cy = startY - i * (ch + gap);
        buildChoiceCard(host, host.choiceContainer!, choice, 0, cy, cw, ch,
            choice.choiceId === host.selectedId, snap.recommendedChoiceId);
    });

    if (host.forgeStageLabel && snap.stageNo) {
        host.forgeStageLabel.string =
            `第 ${snap.stageNo} 阶段  ·  ${snap.durationSec ?? 0} 秒`;
    }
}

export function buildMainScreen(host: CoreScreenHost, canvas: Node): Node {
    const root = n("main", canvas, 0, 0, DESIGN_W, DESIGN_H);

    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(P.goldLt.r, P.goldLt.g, P.goldLt.b, 14);
    bg.circle(0, 126, 360);
    bg.fill();
    img(root, "home_frozen_gorge_hero", "art/generated/maps/map_frozen_gorge", 0, 474, 720, 332, 180);
    const heroShade = g(n("home_hero_shade", root, 0, 474, 720, 332));
    fillR(heroShade, new Color(8, 8, 7, 26), -360, -166, 720, 332);
    heroShade.fillColor = new Color(8, 8, 7, 194);
    heroShade.rect(-360, -166, 720, 130);
    heroShade.fill();

    const topBar = n("home_topbar", root, 0, 594, DESIGN_W, 72);

    host.topBarLabels.playerName = lbl(topBar, "玄铁客", -277, 16, 110, 34, 24, P.white, Label.HorizontalAlign.LEFT);
    host.topBarLabels.level = buildMiniPill(topBar, -226, 16, 86, "Lv.150");
    host.topBarLabels.combatPower = buildMiniPill(topBar, -88, 16, 170, "战力 18.2万");
    host.topBarLabels.lingshi = buildMiniPill(topBar, 264, 22, 138, "灵石 12.8万");
    buildMiniPill(topBar, 274, -8, 118, "仙玉 680+");

    host.mapBarLabels.mapName = lbl(root, "冰封峡谷", 0, 352, 360, 48, 38, P.white, Label.HorizontalAlign.CENTER);
    host.mapBarLabels.bossStatus = lbl(root, "第08层熔炉预热 · BOSS 03:12 后刷新", 0, 312, 620, 34, 20, new Color(231, 214, 183, 255), Label.HorizontalAlign.CENTER);

    const statY = 242;
    [
        { value: "86%", name: "真气", x: -228 },
        { value: "72%", name: "修为", x: 0 },
        { value: "2/4", name: "暴击流", x: 228 },
    ].forEach(({ value, name, x }) => {
        panel(root, x, statY, 212, 92, new Color(255, 255, 255, 10), new Color(255, 255, 255, 24), 8, 1);
        lbl(root, value, x, statY + 16, 196, 36, 24, new Color(255, 242, 208, 255), Label.HorizontalAlign.CENTER);
        lbl(root, name, x, statY - 18, 196, 26, 17, P.textDim, Label.HorizontalAlign.CENTER);
    });

    const forgePanel = n("home_forge_panel", root, 0, 78, 684, 176);
    panel(forgePanel, 0, 0, 684, 176, new Color(P.goldLt.r, P.goldLt.g, P.goldLt.b, 20), P.borderLt, 8, 1.5);
    lbl(forgePanel, "玄铁熔炉", -196, 54, 220, 40, 22, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(forgePanel, "本轮：雷霆回旋 +1", 171, 54, 296, 30, 14, P.textDim, Label.HorizontalAlign.RIGHT);
    btn(forgePanel, "进入熔炉", 0, -4, 616, 72, P.goldLt, P.gold, P.panelDk, () => host.goForge(), 24);
    buildTag(forgePanel, -206, -62, "橙装概率提升", new Color(0, 0, 0, 86), new Color(255, 177, 74, 255));
    buildTag(forgePanel, 0, -62, "三选一待触发", new Color(0, 0, 0, 86), new Color(114, 190, 247, 255));
    buildTag(forgePanel, 206, -62, "分享卡可生成", new Color(0, 0, 0, 86), new Color(183, 151, 255, 255));

    const feedPanel = n("home_battle_feed", root, 0, -128, 684, 220);
    panel(feedPanel, 0, 0, 684, 220, new Color(12, 11, 9, 209), P.border, 8, 1);
    lbl(feedPanel, "实时战报", -216, 74, 180, 34, 22, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(feedPanel, "全服播报", 214, 74, 130, 28, 17, P.textDim, Label.HorizontalAlign.RIGHT);
    host.setBattleLogLabel(buildBattleRow(feedPanel, 28, P.goldLt, "你击败寒霜巨人，获得 寒晶护腕", "刚刚"));
    buildBattleRow(feedPanel, -28, P.crimsonH, "星河将炎魂巨剑淬炼至 +15", "12秒");
    buildBattleRow(feedPanel, -84, P.qi, "冰霜巨龙将在 03:12 后出现", "BOSS");

    const entryPanel = n("home_today_entry", root, 0, -384, 684, 278);
    panel(entryPanel, 0, 0, 684, 278, new Color(12, 11, 9, 209), P.border, 8, 1);
    lbl(entryPanel, "今日入口", -216, 104, 180, 34, 22, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(entryPanel, "红点聚合", 214, 104, 130, 28, 17, P.textDim, Label.HorizontalAlign.RIGHT);
    buildFeatureButton(host, entryPanel, -172, 42, "页面清单", "100+页面核对", "pageCatalog");
    buildFeatureButton(host, entryPanel, 172, 42, "日常", "签到/战令/成就", "daily");
    buildFeatureButton(host, entryPanel, -172, -54, "离线收益", "8小时收益待领", "offline");
    buildFeatureButton(host, entryPanel, 172, -54, "邮件", "2封附件未领", "mail");
    buildFeatureButton(host, entryPanel, 0, -148, "设置客服", "实名/工单/低特效", "settings", 660);

    divider(root, -540, DESIGN_W, P.border);

    const NAV = [
        { name: "装备", key: "equipment" },
        { name: "背包", key: "bag" },
        { name: "技能", key: "skill" },
        { name: "地图", key: "map" },
        { name: "副本", key: "dungeon" },
        { name: "社交", key: "guild" },
        { name: "商城", key: "shop" },
    ];
    const NAV_ICONS = [
        "art/generated/items/item_orange_weapon",
        "art/generated/items/item_treasure_chest",
        "art/generated/skills/skill_sword_combo",
        "art/generated/icons/icon_world_tree",
        "art/generated/icons/icon_world_boss",
        "art/generated/icons/icon_smith_order",
        "art/generated/items/item_jade_premium",
    ];
    const bw = DESIGN_W / NAV.length;
    NAV.forEach(({ name, key }, i) => {
        const bx = -360 + bw * i + bw / 2;
        const navButton = btn(root, name, bx, FOOTER_NAV_Y, bw - 2, FOOTER_NAV_H,
            P.panel, P.panelLt, P.textDim,
            () => host.showKey(key), 17);
        navButton.getChildByName("lbl")?.setPosition(new Vec3(0, -26, 0));
        img(navButton, `nav_icon_${i}`, NAV_ICONS[i], 0, 22, 42, 42, 235);
    });

    return root;
}

export function buildForgeScreen(host: CoreScreenHost, canvas: Node): Node {
    const root = n("forge", canvas, 0, 0, DESIGN_W, DESIGN_H);

    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(90, 18, 18, 14);
    bg.circle(0, -50, 380);
    bg.fill();
    img(root, "equipment_build_art", "art/generated/keyart/keyart_equipment_build_16x9", 0, 235, 720, 405, 130);

    const topBar = n("ftopbar", root, 0, TOP_BAR_Y, DESIGN_W, TOP_BAR_H);
    fillR(g(topBar), P.panel, -360, -TOP_BAR_H / 2, DESIGN_W, TOP_BAR_H);
    btn(topBar, "◀ 返回", -276, 0, 140, 50, P.steel, P.steelH, P.textDim, () => host.goMain(), 16);
    lbl(topBar, "选择熔炉祝福", 20, 0, 360, 50, 22, P.textGold, Label.HorizontalAlign.CENTER);

    divider(root, 518, 720, P.border);

    host.setForgeStageLabel(lbl(root, "第 1 阶段  ·  30 秒", 0, 482, 600, 40, 18,
        P.text, Label.HorizontalAlign.CENTER));
    lbl(root, "根据职业和装备短板，推荐路线已标注", 0, 448, 660, 32, 13,
        P.textDim, Label.HorizontalAlign.CENTER);

    divider(root, 426, 720, P.border);

    host.setChoiceContainer(n("choices", root, 0, 200, 700, 500));

    divider(root, -140, 720, P.border);

    lbl(root, "8 秒后自动选择推荐项", 0, -174, 600, 32, 14, P.textDim, Label.HorizontalAlign.CENTER);
    btn(root, "选择推荐路线", -175, -240, 300, 80,
        P.steel, P.steelH, P.textDim, () => {
            host.setSelectedId("forge_choice_thunder_001");
            recordSelection("forge_choice_thunder_001");
            host.refreshChoices(host.vm.snapshot());
        }, 18);
    btn(root, "确  认  选  择", 175, -240, 300, 80,
        P.jade, P.jadeH, P.text, () => host.goResult(), 22);

    divider(root, -510, DESIGN_W, P.border);

    btn(root, "返回大厅", 0, FOOTER_NAV_Y, 300, 64, P.panel, P.panelLt, P.textDim,
        () => host.goMain(), 16);

    return root;
}
