import {
    _decorator,
    assetManager,
    Button,
    Color,
    Component,
    director,
    EventMouse,
    EventTouch,
    find,
    Graphics,
    Label,
    Layers,
    Node,
    resources,
    Sprite,
    SpriteFrame,
    Texture2D,
    UIOpacity,
    UITransform,
    Vec3,
    view,
} from "cc";
import {
    MOBILE_BOTTOM_NAV,
    MOBILE_PROTOTYPE_SCREENS,
    nextScreenKey,
    screenForKey,
    screenIndexForKey,
    type MobileNavKey,
    type MobilePrototypeScreen,
} from "./mobilePrototypeData";
import {
    getVisibleMobileButtonActions,
    type MobilePrototypeButtonAction,
} from "./mobilePrototypeActions.generated";

const { ccclass } = _decorator;

const DESIGN_W = 720;
const DESIGN_H = 1280;
const LAYER = Layers.Enum.UI_2D;
const FOOTER_NAV_H = 106;
const HOME_CONTENT_W = 676;
const HOME_HERO_H = 348;
const SCROLL_BOTTOM_GAP = 24;
const SCREEN_MIN_SCROLL_Y = 180;

function centerFromLeft(left: number, width: number): number {
    return left + width / 2;
}

function centerFromRight(right: number, width: number): number {
    return right - width / 2;
}

const TOKEN_HEX = {
    bg: "#11100d",
    panel: "#191713",
    panel2: "#211d17",
    gold: "#f0c76d",
    gold2: "#d99638",
    ember: "#c95f3b",
    ruby: "#b94044",
    jade: "#4bbf96",
    cyan: "#6cc6c8",
    violet: "#8f78d7",
    text: "#f5eddc",
    muted: "#b8ad98",
    dim: "#776f61",
    black: "#080807",
} as const;

const P = {
    bg: hex(TOKEN_HEX.bg),
    panel: hex(TOKEN_HEX.panel),
    panel2: hex(TOKEN_HEX.panel2),
    gold: hex(TOKEN_HEX.gold),
    gold2: hex(TOKEN_HEX.gold2),
    ember: hex(TOKEN_HEX.ember),
    ruby: hex(TOKEN_HEX.ruby),
    jade: hex(TOKEN_HEX.jade),
    cyan: hex(TOKEN_HEX.cyan),
    violet: hex(TOKEN_HEX.violet),
    text: hex(TOKEN_HEX.text),
    muted: hex(TOKEN_HEX.muted),
    dim: hex(TOKEN_HEX.dim),
    black: hex(TOKEN_HEX.black),
    line: new Color(237, 208, 143, 46),
    lineStrong: new Color(237, 208, 143, 97),
    shade: new Color(8, 8, 7, 188),
    clear: new Color(8, 8, 7, 0),
};

const RUNTIME_ART_TEXTURE_UUIDS: Record<string, string> = {
    "art/generated/bosses/boss_frost_golem": "0f375cb4-b4de-46aa-b57c-ba5e9d59ba4b@6c48a",
    "art/generated/characters/character_sword_cultivator": "112b275d-5b25-4c5a-b0c0-3548a1101256@6c48a",
    "art/generated/icons/icon_forge": "bfb37ab9-96ab-4037-8d3b-8b842e70ca8c@6c48a",
    "art/generated/keyart/keyart_equipment_build_16x9": "aca242c1-018b-4528-aac1-b93dcfb748bc@6c48a",
    "art/generated/keyart/keyart_equipment_trade_16x9": "dc88d940-fb30-47d8-bc64-e9d25aecd1e6@6c48a",
    "art/generated/keyart/keyart_forge_loot_16x9": "42c52349-da43-43ca-95c5-c694add00f2e@6c48a",
    "art/generated/keyart/keyart_guild_season_16x9": "b1d1186d-865d-41d2-8a44-c6dd03e95218@6c48a",
    "art/generated/keyart/keyart_smith_order_16x9": "772578ad-60d8-474b-b93a-534bc292764b@6c48a",
    "art/generated/keyart/keyart_tide_trial_16x9": "626b18e8-4900-48db-92dc-7beec691bea7@6c48a",
    "art/generated/maps/map_frozen_gorge": "0c0c2434-4c27-4f8d-b7bf-c7c054c25200@6c48a",
};

const RUNTIME_ART_SPRITE_FRAME_UUIDS = buildSpriteFrameUuidMap(RUNTIME_ART_TEXTURE_UUIDS);

type RuntimeDiagnosticValue = string | number | boolean;

interface RuntimeActionDiagnostic {
    id: string;
    label: string;
    kind: string;
    area: string;
    screen: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fixed?: boolean;
    target?: string;
}

interface MobileRuntimeDiagnostics {
    screen: string;
    selectedId: string;
    actions: string[];
    actionHitAreas: RuntimeActionDiagnostic[];
    art: Record<string, { status: "pending" | "loaded" | "failed"; error?: string }>;
    layout: Record<string, { x: number; y: number; width: number; height: number; align: string }>;
    prototypeScope: { id: string; title: string; priority: string; summary: string };
    flow: string[];
    states: string[];
    state: Record<string, RuntimeDiagnosticValue>;
}

type DiagnosticGlobal = typeof globalThis & {
    location?: { search?: string };
    URLSearchParams?: typeof URLSearchParams;
    __qijiMobileRuntime?: MobileRuntimeDiagnostics;
};

interface ContentCard {
    title: string;
    value: string;
    tone: "gold" | "jade" | "cyan" | "ruby" | "violet";
}

@ccclass("MobilePrototypeApp")
export class MobilePrototypeApp extends Component {
    private appRoot: Node | null = null;
    private currentKey = "home";
    private selectedState = "加载中";
    private actions: string[] = [];
    private artState: Record<string, { status: "pending" | "loaded" | "failed"; error?: string }> = {};
    private layoutState: Record<string, { x: number; y: number; width: number; height: number; align: string }> = {};
    private actionHitAreas: RuntimeActionDiagnostic[] = [];
    private viewportHeight = DESIGN_H;
    private scrollContent: Node | null = null;
    private scrollOffsetY = 0;
    private maxScrollY = 0;
    private scrollContentTopY = 0;
    private scrollContentBottomY = 0;
    private scrollTouchActive = false;
    private scrollTouchStartY = 0;
    private scrollStartOffsetY = 0;
    private selectedBagFilter = "全部";
    private refineBlessingEnabled = false;
    private selectedRole = "剑修";
    private dungeonStrategy = "稳健";
    private soundEnabled = true;
    private lowFxMode = false;
    private warehouseWithdrawn: Record<string, boolean> = {};
    private controlFeedback = "";

    start() {
        const canvas = find("root/gui") ?? director.getScene()?.getChildByName("root") ?? this.node;
        const existing = canvas.getChildByName("MobilePrototypeAppRoot");
        if (existing) existing.destroy();

        this.viewportHeight = this.resolveViewportHeight(canvas);
        this.appRoot = this.node2("MobilePrototypeAppRoot", canvas, 0, 0, DESIGN_W, this.viewportHeight);
        this.bindScrollInput(this.appRoot);
        this.showKey(this.initialScreenKey());
    }

    private resolveViewportHeight(canvas: Node): number {
        const canvasHeight = canvas.getComponent(UITransform)?.height ?? 0;
        const visibleHeight = view.getVisibleSize().height;
        return Math.max(DESIGN_H, Math.round(canvasHeight), Math.round(visibleHeight));
    }

    private viewportTopY(): number {
        return this.viewportHeight / 2;
    }

    private viewportBottomY(): number {
        return -this.viewportHeight / 2;
    }

    private footerNavY(): number {
        return this.viewportBottomY() + FOOTER_NAV_H / 2;
    }

    private initialScreenKey(): string {
        const host = globalThis as DiagnosticGlobal;
        const search = host.location?.search ?? "";
        const params = host.URLSearchParams ? new host.URLSearchParams(search) : null;
        const requested = params?.get("screen");
        if (requested && screenForKey(requested).key === requested) return requested;
        return search.includes("e2e=1") ? "launch" : "home";
    }

    showKey(key: string) {
        const screen = screenForKey(key);
        if (screen.key !== this.currentKey) this.controlFeedback = "";
        this.currentKey = screen.key;
        if (!screen.states.includes(this.selectedState)) this.selectedState = screen.states[0] ?? "默认";
        this.actions.push(`screen:${screen.key}`);
        this.render(screen);
    }

    private selectState(state: string) {
        this.selectedState = state;
        this.actions.push(`state:${this.currentKey}:${state}`);
        this.render(screenForKey(this.currentKey));
    }

    private activatePrototypeAction(screen: MobilePrototypeScreen, action: MobilePrototypeButtonAction) {
        this.actions.push(`button:${screen.key}:${action.label}`);
        if (action.kind === "navigation" && action.target) {
            this.showKey(action.target);
            return;
        }
        this.handlePrototypeControl(screen, action);
    }

    private handlePrototypeControl(screen: MobilePrototypeScreen, action: MobilePrototypeButtonAction) {
        this.actions.push(`control:${action.id}`);

        if (screen.key === "bag") {
            this.selectedBagFilter = action.label;
            this.setSelectedState(screen, action.label === "可交易" ? "已上架不可操作" : "临时掉落");
            this.controlFeedback = `筛选：${action.label}`;
        } else if (screen.key === "refine") {
            this.refineBlessingEnabled = !this.refineBlessingEnabled;
            this.setSelectedState(screen, "二次确认");
            this.controlFeedback = this.refineBlessingEnabled ? "神佑符已加入" : "神佑符已取消";
        } else if (screen.key === "createRole") {
            this.selectedRole = this.roleForCreateRoleAction(action);
            this.setSelectedState(screen, this.selectedRole === "魔剑仙" ? "职业关闭" : "创建中");
            this.controlFeedback = `职业预览：${this.selectedRole}`;
        } else if (screen.key === "dungeonRun") {
            this.dungeonStrategy = action.label;
            this.setSelectedState(screen, this.dungeonStateForStrategy(action.label));
            this.controlFeedback = `策略：${action.label}`;
        } else if (screen.key === "settings" && action.id === "settings#002") {
            this.soundEnabled = !this.soundEnabled;
            this.setSelectedState(screen, "实名状态");
            this.controlFeedback = this.soundEnabled ? "音效已开启" : "音效已关闭";
        } else if (screen.key === "settings" && action.id === "settings#003") {
            this.lowFxMode = !this.lowFxMode;
            this.setSelectedState(screen, "低特效");
            this.controlFeedback = this.lowFxMode ? "低特效已开启" : "低特效已关闭";
        } else if (screen.key === "warehouse") {
            const item = this.warehouseItemForAction(action);
            this.warehouseWithdrawn[item.key] = true;
            this.setSelectedState(screen, "临时区转存");
            this.controlFeedback = `已取出：${item.label}`;
        } else {
            this.controlFeedback = `已执行：${action.label}`;
        }

        this.render(screen);
    }

    private setSelectedState(screen: MobilePrototypeScreen, state: string) {
        if (screen.states.includes(state)) this.selectedState = state;
    }

    private render(screen: MobilePrototypeScreen) {
        if (!this.appRoot) return;
        this.clearChildren(this.appRoot);
        this.layoutState = {};
        this.actionHitAreas = [];
        this.scrollContent = null;
        this.scrollOffsetY = 0;
        this.maxScrollY = 0;

        if (screen.key === "home") {
            this.fill(this.appRoot, "home-fixed-bg", 0, 0, DESIGN_W, this.viewportHeight, P.bg);
            const content = this.createScrollContent("home-scroll-content");
            this.renderHome(content, screen);
            this.buildBottomNav(this.appRoot, screen);
            this.configureScroll(content);
        } else {
            this.fill(this.appRoot, "bg", 0, 0, DESIGN_W, this.viewportHeight, P.bg);
            this.fill(this.appRoot, "topTint", 0, this.viewportTopY() - 152, DESIGN_W, 304, P.black);
            this.fill(this.appRoot, "bottomTint", 0, this.viewportBottomY() + 140, DESIGN_W, 280, new Color(8, 8, 7, 210));
            const content = this.createScrollContent("screen-scroll-content");
            this.buildTopBar(content, screen);
            this.buildHero(content, screen);
            this.buildScopePanel(content, screen);
            this.buildFeaturePanel(content, screen);
            this.buildFlowPanel(content, screen);
            this.buildStatePanel(content, screen);
            this.buildPrimaryActions(content, screen);
            this.addScrollBottomSpacer(content, SCREEN_MIN_SCROLL_Y);
            this.buildBottomNav(this.appRoot, screen);
            this.configureScroll(content);
        }
        this.recordDiagnostics(screen);
    }

    private buildTopBar(parent: Node, screen: MobilePrototypeScreen) {
        const bar = this.panel(parent, "topBar", 0, 584, 720, 104, new Color(8, 8, 7, 226), P.line, 0);
        this.label(bar, "玄铁战纪", centerFromLeft(-314, 180), 20, 180, 36, 26, P.gold, Label.HorizontalAlign.LEFT);
        this.label(bar, "Lv.150  战力 18.2万  真气 86%", centerFromLeft(-314, 372), -18, 372, 30, 19, P.muted, Label.HorizontalAlign.LEFT);
        this.label(bar, `${screen.id} · ${screen.priority}`, centerFromRight(202, 182), 20, 182, 30, 20, this.priorityColor(screen.priority), Label.HorizontalAlign.RIGHT);
        this.label(bar, `${screenIndexForKey(screen.key) + 1}/${MOBILE_PROTOTYPE_SCREENS.length}`, centerFromRight(202, 182), -18, 182, 28, 18, P.dim, Label.HorizontalAlign.RIGHT);
        this.button(bar, "清单", 248, 3, 82, 48, P.panel2, P.gold2, P.text, () => this.showKey("pageCatalog"), 19);
        this.button(bar, "首页", 323, 3, 68, 48, P.panel2, P.gold2, P.text, () => this.showKey("home"), 19);
        this.trackSyntheticAction(screen, `${screen.key}#top-pageCatalog`, "清单", "pageCatalog", "navigation", "topBar", 248, 587, 82, 48);
        this.trackSyntheticAction(screen, `${screen.key}#top-home`, "首页", "home", "navigation", "topBar", 323, 587, 68, 48);
    }

    private buildHero(parent: Node, screen: MobilePrototypeScreen) {
        const hero = this.panel(parent, "screen-hero", 0, 410, 688, 230, P.panel2, P.lineStrong, 8, 1.4);
        this.image(hero, "heroArt", screen.art, 0, 0, 688, 230, 178);
        this.fill(hero, "heroShade", 0, -58, 688, 114, new Color(8, 8, 7, 186));
        this.label(hero, screen.title, centerFromLeft(-308, 438), -30, 438, 46, 34, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(hero, moduleLabel(screen.nav), centerFromLeft(-308, 160), 64, 160, 30, 20, P.cyan, Label.HorizontalAlign.LEFT);
        this.label(hero, this.heroLine(screen), centerFromLeft(-308, 554), -76, 554, 32, 20, P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.statusChip(hero, screen.priority, centerFromRight(316, 92), 67, 92, this.priorityColor(screen.priority));
        this.statusChip(hero, screen.id, centerFromRight(316, 120), 28, 120, P.gold);
    }

    private buildScopePanel(parent: Node, screen: MobilePrototypeScreen) {
        const panel = this.panel(parent, "Prototype Scope", 0, 226, 688, 130, P.panel, P.line, 8);
        this.label(panel, "Prototype Scope", centerFromLeft(-314, 230), 42, 230, 32, 24, P.gold, Label.HorizontalAlign.LEFT);
        this.label(panel, "原型范围", centerFromRight(314, 90), 42, 90, 28, 18, P.dim, Label.HorizontalAlign.RIGHT);
        this.keyValue(panel, "编号", screen.id, -246, 8, 150);
        this.keyValue(panel, "标题", screen.title, -58, 8, 260);
        this.keyValue(panel, "优先级", screen.priority, 248, 8, 120, this.priorityColor(screen.priority));
        this.label(panel, screen.summary, centerFromLeft(-314, 628), -38, 628, 46, 20, P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private buildFeaturePanel(parent: Node, screen: MobilePrototypeScreen) {
        const panel = this.panel(parent, "modulePanel", 0, 50, 688, 190, P.panel2, P.line, 8);
        this.label(panel, moduleLabel(screen.nav), centerFromLeft(-314, 180), 68, 180, 30, 23, P.gold, Label.HorizontalAlign.LEFT);
        this.label(panel, "关键业务组件", centerFromRight(314, 142), 68, 142, 28, 18, P.dim, Label.HorizontalAlign.RIGHT);

        const cards = this.contentCards(screen);
        cards.forEach((card, index) => this.metricCard(panel, card, -220 + index * 220, 22));

        const actions = this.visibleNavigationActions(screen).slice(0, 4);
        const fallbackKeys = actions.length > 0 ? [] : this.relatedKeys(screen).slice(0, 4);
        actions.forEach((action, index) => {
            const x = -244 + index * 164;
            const y = -58;
            this.button(
                panel,
                this.shortActionLabel(action),
                x,
                y,
                150,
                46,
                P.panel,
                P.panel2,
                P.text,
                () => this.activatePrototypeAction(screen, action),
                18,
            );
            this.trackPrototypeAction(screen, action, x, 50 + y, 150, 46);
        });
        fallbackKeys.forEach((key, index) => {
            const relatedScreen = screenForKey(key);
            const x = -244 + index * 164;
            const y = -58;
            this.button(
                panel,
                relatedScreen.title,
                x,
                y,
                150,
                46,
                P.panel,
                P.panel2,
                P.text,
                () => this.showKey(key),
                18,
            );
            this.trackSyntheticAction(screen, `${screen.key}#feature-${key}`, relatedScreen.title, key, "navigation", "featureGrid", x, 50 + y, 150, 46);
        });
    }

    private buildFlowPanel(parent: Node, screen: MobilePrototypeScreen) {
        const panel = this.panel(parent, "流程节点", 0, -168, 688, 196, P.panel, P.line, 8);
        this.label(panel, "流程节点", centerFromLeft(-314, 180), 76, 180, 30, 24, P.gold, Label.HorizontalAlign.LEFT);
        this.label(panel, "按原型 flow 字段呈现", centerFromRight(314, 192), 76, 192, 28, 18, P.dim, Label.HorizontalAlign.RIGHT);

        const stepY = screen.flow.length > 5 ? 26 : 30;
        screen.flow.forEach((step, index) => {
            const y = 42 - index * stepY;
            const active = index === 0 || step.includes(this.selectedState);
            const color = active ? P.gold : index < 2 ? P.cyan : P.lineStrong;
            this.circle(panel, -294, y, 8, color);
            if (index < screen.flow.length - 1) this.line(panel, -294, y - 11, -294, y - stepY + 11, P.lineStrong, 2);
            this.label(panel, `${index + 1}. ${step}`, centerFromLeft(-270, 562), y - 13, 562, 26, 19, index === 0 ? P.text : P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        });
    }

    private buildStatePanel(parent: Node, screen: MobilePrototypeScreen) {
        const panel = this.panel(parent, "关键状态", 0, -367, 688, 150, P.panel, P.line, 8);
        this.label(panel, "关键状态", centerFromLeft(-314, 180), 54, 180, 30, 24, P.gold, Label.HorizontalAlign.LEFT);
        this.label(panel, `当前：${this.selectedState}`, centerFromRight(314, 228), 54, 228, 28, 18, P.jade, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);

        screen.states.forEach((state, index) => {
            const x = [-220, 0, 220][index % 3];
            const y = index < 3 ? 8 : -46;
            const selected = state === this.selectedState;
            this.button(
                panel,
                state,
                x,
                y,
                202,
                42,
                selected ? new Color(45, 72, 50, 255) : P.panel2,
                selected ? P.jade : P.panel,
                selected ? P.text : P.muted,
                () => this.selectState(state),
                18,
                selected ? P.jade : P.line,
            );
            this.trackSyntheticAction(screen, `${screen.key}#state-${index}`, state, undefined, "control", "state", x, -367 + y, 202, 42);
        });
    }

    private buildPrimaryActions(parent: Node, screen: MobilePrototypeScreen) {
        const actions = getVisibleMobileButtonActions(screen.key);
        const renderActions = actions.length > 0 ? actions : this.fallbackActions(screen);
        const singleAction = renderActions.length === 1;
        const columns = singleAction ? 1 : 2;
        const buttonW = singleAction ? 632 : 304;
        const buttonH = 50;
        const gapX = 20;
        const gapY = 16;
        const headerH = 70;
        const rowCount = Math.max(1, Math.ceil(renderActions.length / columns));
        const panelH = headerH + rowCount * buttonH + Math.max(0, rowCount - 1) * gapY + 26;
        const topY = -454;
        const panelY = topY - panelH / 2;
        const panel = this.panel(parent, "prototype-actions", 0, panelY, 688, panelH, P.panel2, P.lineStrong, 8);

        this.label(panel, "原型动作", centerFromLeft(-314, 180), panelH / 2 - 34, 180, 30, 24, P.gold, Label.HorizontalAlign.LEFT);
        this.label(panel, this.controlFeedback || `${renderActions.length} 个用户侧入口`, centerFromRight(314, 300), panelH / 2 - 34, 300, 28, 18, this.controlFeedback ? P.jade : P.dim, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);

        renderActions.forEach((action, index) => {
            const col = index % columns;
            const row = Math.floor(index / columns);
            const x = singleAction ? 0 : col === 0 ? -(buttonW + gapX) / 2 : (buttonW + gapX) / 2;
            const y = panelH / 2 - headerH - buttonH / 2 - row * (buttonH + gapY);
            const isPrimary = action.area === "primary";
            const isControl = action.kind === "control";
            const activeControl = isControl && this.isActiveControl(action);
            this.button(
                panel,
                this.shortActionLabel(action),
                x,
                y,
                buttonW,
                buttonH,
                isPrimary ? P.gold2 : activeControl ? new Color(38, 70, 60, 255) : isControl ? new Color(36, 32, 25, 255) : P.panel,
                isPrimary ? P.gold : activeControl ? P.jade : P.panel2,
                isPrimary ? P.black : activeControl ? P.text : isControl ? P.cyan : P.text,
                () => this.activatePrototypeAction(screen, action),
                19,
                isPrimary ? P.gold : activeControl ? P.jade : isControl ? P.cyan : P.lineStrong,
            );
            this.trackPrototypeAction(screen, action, x, panelY + y, buttonW, buttonH);
        });
    }

    private isActiveControl(action: MobilePrototypeButtonAction): boolean {
        if (action.source === "bag") return this.selectedBagFilter === action.label;
        if (action.source === "refine") return this.refineBlessingEnabled;
        if (action.source === "createRole") return this.selectedRole === this.roleForCreateRoleAction(action);
        if (action.source === "dungeonRun") return this.dungeonStrategy === action.label;
        if (action.id === "settings#002") return this.soundEnabled;
        if (action.id === "settings#003") return this.lowFxMode;
        if (action.source === "warehouse") return !!this.warehouseWithdrawn[this.warehouseItemForAction(action).key];
        return false;
    }

    private roleForCreateRoleAction(action: MobilePrototypeButtonAction): string {
        const rolesByButtonIndex: Record<number, string> = {
            1: "剑修",
            2: "魔修",
            3: "弓修",
            4: "魔剑仙",
        };
        return rolesByButtonIndex[action.index] ?? "剑修";
    }

    private dungeonStateForStrategy(strategy: string): string {
        if (strategy === "爆发") return "策略冷却";
        if (strategy === "省真气") return "S评价";
        return "战斗中";
    }

    private warehouseItemForAction(action: MobilePrototypeButtonAction): { key: string; label: string } {
        if (action.index === 1) return { key: "inheritStone", label: "继承石" };
        return { key: "armor", label: "玄铁战甲" };
    }

    private visibleNavigationActions(screen: MobilePrototypeScreen): MobilePrototypeButtonAction[] {
        return getVisibleMobileButtonActions(screen.key).filter((action) => action.kind === "navigation" && !!action.target);
    }

    private fallbackActions(screen: MobilePrototypeScreen): MobilePrototypeButtonAction[] {
        const targetKey = nextScreenKey(screen.key);
        const target = screenForKey(targetKey);
        return [
            this.runtimeAction(screen, "首页", "home", "ghost"),
            this.runtimeAction(screen, `继续：${target.title}`, targetKey, "primary"),
        ];
    }

    private runtimeAction(
        screen: MobilePrototypeScreen,
        label: string,
        target: string,
        area: MobilePrototypeButtonAction["area"],
    ): MobilePrototypeButtonAction {
        const targetScreen = screenForKey(target);
        return {
            id: `${screen.key}#runtime-${target}`,
            source: screen.key,
            sourceTitle: screen.title,
            sourceRole: "player",
            index: 0,
            label,
            kind: "navigation",
            area,
            classes: "runtime-fallback",
            implemented: true,
            adminOnly: false,
            notes: "runtime fallback action",
            target: targetScreen.key,
            targetTitle: targetScreen.title,
            targetRole: "player",
        };
    }

    private shortActionLabel(action: MobilePrototypeButtonAction): string {
        return action.targetTitle && action.label === "选择" ? action.targetTitle : action.label;
    }

    private homeEntryTitle(action: MobilePrototypeButtonAction): string {
        return action.label.split(/\s+/)[0] || action.targetTitle || action.label;
    }

    private homeEntryMeta(action: MobilePrototypeButtonAction): string {
        const title = this.homeEntryTitle(action);
        const rest = action.label.slice(title.length).trim();
        return rest || action.targetTitle || "进入";
    }

    private addScrollBottomSpacer(parent: Node, minScrollY: number) {
        const visibleBottomY = this.footerNavY() + FOOTER_NAV_H / 2 + SCROLL_BOTTOM_GAP;
        const spacerH = 2;
        const spacerBottomY = visibleBottomY - minScrollY;
        this.node2("screen-scroll-spacer", parent, 0, spacerBottomY + spacerH / 2, DESIGN_W, spacerH);
    }

    private buildBottomNav(parent: Node, screen: MobilePrototypeScreen) {
        const footer = this.panel(parent, "bottom-nav", 0, this.footerNavY(), 720, FOOTER_NAV_H, new Color(8, 8, 7, 238), P.line, 0);
        const width = DESIGN_W / MOBILE_BOTTOM_NAV.length;
        const navActions = getVisibleMobileButtonActions(screen.key).filter((action) => action.area === "bottomNav" && !action.adminOnly);
        MOBILE_BOTTOM_NAV.forEach((item, index) => {
            const x = -DESIGN_W / 2 + width / 2 + index * width;
            const active = item.key === screen.nav;
            const nav = this.button(
                footer,
                item.label,
                x,
                -6,
                width - 4,
                82,
                active ? P.panel2 : P.black,
                P.panel2,
                active ? P.gold : P.muted,
                () => this.showKey(item.key),
                17,
                active ? P.gold : P.line,
            );
            this.label(nav, item.icon, 0, 18, width - 12, 28, 23, active ? P.gold : P.dim, Label.HorizontalAlign.CENTER);
            const textNode = nav.getChildByName("label");
            if (textNode) textNode.setPosition(new Vec3(0, -18, 0));
            const action = navActions.find((candidate) => candidate.target === item.key);
            const y = this.footerNavY() - 6;
            if (action) {
                this.trackPrototypeAction(screen, action, x, y, width - 4, 82, true);
            } else {
                this.trackSyntheticAction(screen, `${screen.key}#bottom-${item.key}`, item.label, item.key, "navigation", "bottomNav", x, y, width - 4, 82, true);
            }
        });
    }

    private renderHome(parent: Node, screen: MobilePrototypeScreen) {
        const top = this.viewportTopY();
        const heroCenterY = top - HOME_HERO_H / 2;
        const heroBottomY = top - HOME_HERO_H;
        const navTopY = this.footerNavY() + FOOTER_NAV_H / 2;

        this.fill(parent, "home-bg", 0, 0, DESIGN_W, this.viewportHeight, P.bg);
        this.image(parent, "home-map-frozen-gorge", "art/generated/maps/map_frozen_gorge", 0, heroCenterY, DESIGN_W, HOME_HERO_H, 235);
        this.fill(parent, "home-hero-top-shade", 0, top - 82, DESIGN_W, 164, new Color(8, 8, 7, 72));
        this.fill(parent, "home-hero-bottom-shade", 0, heroBottomY + 76, DESIGN_W, 152, new Color(8, 8, 7, 204));
        this.fill(parent, "home-content-bg", 0, (heroBottomY + navTopY) / 2, DESIGN_W, heroBottomY - navTopY, P.bg);

        this.homeTopHud(parent, top);

        const heroTitleY = top - 254;
        const heroSubtitleY = top - 308;
        this.trackLayout("home.heroTitle", 0, heroTitleY, 640, 52, Label.HorizontalAlign.CENTER);
        this.label(parent, "冰封峡谷", 0, heroTitleY, 640, 52, 34, P.text, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
        this.trackLayout("home.heroSubtitle", 0, heroSubtitleY, 650, 34, Label.HorizontalAlign.CENTER);
        this.label(parent, "第08层熔炉预热 · BOSS 03:12 后刷新", 0, heroSubtitleY, 650, 34, 20, P.muted, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);

        const statH = 111;
        const statGap = 18;
        const firstStatY = heroBottomY - 18 - statH / 2;
        this.homeMiniStat(parent, 0, firstStatY, "真气", "86%", P.cyan);
        this.homeMiniStat(parent, 0, firstStatY - statH - statGap, "修为", "72%", P.jade);
        this.homeMiniStat(parent, 0, firstStatY - (statH + statGap) * 2, "暴击流", "2/4", P.gold2);

        const forgePanelH = 232;
        const forgePanelY = firstStatY - (statH + statGap) * 2 - statH / 2 - 16 - forgePanelH / 2;
        const forgePanel = this.panel(parent, "home-forge-panel", 0, forgePanelY, HOME_CONTENT_W, forgePanelH, new Color(240, 199, 109, 20), P.lineStrong, 8);
        this.label(forgePanel, "玄铁熔炉", -220, 82, 200, 34, 24, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(forgePanel, "本轮：雷霆回旋 +1", 190, 82, 260, 30, 18, P.muted, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);
        const homeActions = getVisibleMobileButtonActions(screen.key);
        const forgeAction = homeActions.find((action) => action.area === "primary" && action.target === "forge");
        this.button(
            forgePanel,
            forgeAction?.label ?? "进入熔炉",
            0,
            18,
            632,
            82,
            P.gold,
            P.gold2,
            P.black,
            () => forgeAction ? this.activatePrototypeAction(screen, forgeAction) : this.showKey("forge"),
            27,
            P.gold,
        );
        if (forgeAction) {
            this.trackPrototypeAction(screen, forgeAction, 0, forgePanelY + 18, 632, 82);
        } else {
            this.trackSyntheticAction(screen, `${screen.key}#home-forge`, "进入熔炉", "forge", "navigation", "primary", 0, forgePanelY + 18, 632, 82);
        }
        this.homeBadge(forgePanel, -214, -78, 188, "橙装概率提升", P.gold2);
        this.homeBadge(forgePanel, 0, -78, 188, "三选一待触发", P.cyan);
        this.homeBadge(forgePanel, 214, -78, 188, "分享卡可生成", P.violet);

        const battlePanelH = 454;
        const battlePanelY = forgePanelY - forgePanelH / 2 - 18 - battlePanelH / 2;
        const battlePanel = this.panel(parent, "home-battle-feed-panel", 0, battlePanelY, HOME_CONTENT_W, battlePanelH, new Color(12, 11, 9, 210), P.line, 8);
        this.label(battlePanel, "实时战报", -230, 190, 180, 32, 24, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(battlePanel, "全服播报", 262, 190, 116, 28, 18, P.muted, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);
        this.homeBattleRow(battlePanel, 96, "你击败寒霜巨人，获得 寒晶护腕", "刚刚", P.gold);
        this.homeBattleRow(battlePanel, -42, "星河将炎魂巨剑淬炼至 +15", "12秒", P.ruby);
        this.homeBattleRow(battlePanel, -180, "冰霜巨龙将在 03:12 后出现", "BOSS", P.cyan);

        const entryPanel = this.panel(parent, "home-entry-panel", 0, battlePanelY - battlePanelH / 2 - 148, HOME_CONTENT_W, 262, new Color(12, 11, 9, 210), P.line, 8);
        this.label(entryPanel, "今日入口", -230, 98, 180, 30, 24, P.gold, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(entryPanel, "红点聚合", 270, 98, 100, 26, 17, P.muted, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);
        const colors = [P.violet, P.jade, P.gold2, P.cyan, P.ruby];
        const entries = homeActions.filter((action) => action.area === "featureGrid");
        entries.forEach((action, index) => {
            const x = index % 2 === 0 ? -166 : 166;
            const y = 42 - Math.floor(index / 2) * 74;
            const color = colors[index % colors.length];
            const item = this.button(entryPanel, "", x, y, 312, 62, new Color(255, 255, 255, 12), new Color(255, 255, 255, 24), P.text, () => this.activatePrototypeAction(screen, action), 18, withAlpha(color, 92));
            this.trackPrototypeAction(screen, action, x, battlePanelY - battlePanelH / 2 - 148 + y, 312, 62);
            this.label(item, this.homeEntryTitle(action), -64, 12, 136, 24, 19, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
            this.label(item, this.homeEntryMeta(action), -2, -15, 260, 22, 15, P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        });
    }

    private createScrollContent(name: string): Node {
        const content = this.node2(name, this.appRoot!, 0, 0, DESIGN_W, this.viewportHeight);
        this.scrollContent = content;
        return content;
    }

    private bindScrollInput(target: Node) {
        target.on(Node.EventType.TOUCH_START, this.onScrollTouchStart, this);
        target.on(Node.EventType.TOUCH_MOVE, this.onScrollTouchMove, this);
        target.on(Node.EventType.TOUCH_END, this.onScrollTouchEnd, this);
        target.on(Node.EventType.TOUCH_CANCEL, this.onScrollTouchEnd, this);
        target.on(Node.EventType.MOUSE_WHEEL, this.onScrollWheel, this);
    }

    private configureScroll(content: Node) {
        const bounds = this.measureContentBounds(content);
        this.scrollContentTopY = bounds.top;
        this.scrollContentBottomY = bounds.bottom;
        const visibleBottomY = this.footerNavY() + FOOTER_NAV_H / 2 + SCROLL_BOTTOM_GAP;
        this.maxScrollY = Math.max(0, Math.ceil(visibleBottomY - bounds.bottom));
        this.applyScrollOffset(0);
    }

    private measureContentBounds(content: Node): { top: number; bottom: number } {
        let top = -Infinity;
        let bottom = Infinity;
        for (const child of content.children) {
            const transform = child.getComponent(UITransform);
            if (!transform) continue;
            const y = child.position.y;
            top = Math.max(top, y + transform.height / 2);
            bottom = Math.min(bottom, y - transform.height / 2);
        }
        if (!Number.isFinite(top) || !Number.isFinite(bottom)) {
            return { top: this.viewportTopY(), bottom: this.footerNavY() + FOOTER_NAV_H / 2 };
        }
        return { top, bottom };
    }

    private onScrollTouchStart(event: EventTouch) {
        this.scrollTouchActive = this.maxScrollY > 0;
        if (!this.scrollTouchActive) return;
        this.scrollTouchStartY = event.getUILocation().y;
        this.scrollStartOffsetY = this.scrollOffsetY;
    }

    private onScrollTouchMove(event: EventTouch) {
        if (!this.scrollTouchActive) return;
        const deltaY = event.getUILocation().y - this.scrollTouchStartY;
        this.applyScrollOffset(this.scrollStartOffsetY + deltaY);
    }

    private onScrollTouchEnd() {
        this.scrollTouchActive = false;
    }

    private onScrollWheel(event: EventMouse) {
        if (this.maxScrollY <= 0) return;
        this.applyScrollOffset(this.scrollOffsetY + event.getScrollY() * 0.45);
    }

    private applyScrollOffset(offsetY: number) {
        this.scrollOffsetY = Math.max(0, Math.min(this.maxScrollY, offsetY));
        if (this.scrollContent) this.scrollContent.setPosition(new Vec3(0, this.scrollOffsetY, 0));
        this.recordDiagnostics(screenForKey(this.currentKey));
    }

    private homeTopHud(parent: Node, topY: number) {
        const hud = this.node2("home-top-hud", parent, 0, topY - 52, DESIGN_W, 88);
        this.label(hud, "玄铁客", -300, 22, 104, 30, 23, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.homeTopPill(hud, -210, 22, 72, "Lv.150");
        this.homeTopPill(hud, -96, 22, 132, "战力 18.2万");
        this.homeTopPill(hud, 258, 26, 144, "灵石 12.8万");
        this.homeTopPill(hud, 258, -24, 144, "仙玉 680+");
    }

    private homeTopPill(parent: Node, x: number, y: number, width: number, text: string) {
        const pill = this.panel(parent, "home-top-pill", x, y, width, 34, new Color(0, 0, 0, 104), new Color(255, 255, 255, 20), 8);
        this.label(pill, text, 0, 0, width - 16, 26, 17, P.text, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
    }

    private homeBadge(parent: Node, x: number, y: number, width: number, text: string, color: Color) {
        const badge = this.panel(parent, "home-badge", x, y, width, 34, new Color(0, 0, 0, 112), withAlpha(color, 110), 8);
        this.label(badge, text, 0, 0, width - 16, 28, 17, color, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
    }

    private homeMiniStat(parent: Node, x: number, y: number, name: string, value: string, color: Color) {
        const stat = this.panel(parent, "home-mini-stat", x, y, HOME_CONTENT_W, 111, new Color(255, 255, 255, 10), P.line, 8);
        this.label(stat, value, -25, 20, 590, 36, 27, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(stat, name, -25, -28, 590, 30, 18, color, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private homeBattleRow(parent: Node, y: number, text: string, meta: string, color: Color) {
        const row = this.panel(parent, "home-battle-row", 0, y, 632, 120, new Color(255, 255, 255, 9), new Color(255, 255, 255, 24), 8);
        this.circle(row, -288, 24, 7, color);
        this.label(row, text, 6, 20, 452, 34, 24, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(row, meta, 6, -30, 452, 30, 22, meta === "BOSS" ? P.text : P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private homeSideAction(parent: Node, x: number, y: number, mark: string, title: string, key: string, color: Color) {
        const action = this.button(parent, "", x, y, 72, 78, new Color(0, 0, 0, 132), new Color(255, 255, 255, 24), color, () => this.showKey(key), 18, withAlpha(color, 92));
        this.label(action, mark, 0, 14, 52, 34, 24, color, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
        this.label(action, title, 0, -18, 60, 24, 15, P.text, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
        this.circle(action, 25, 25, 5, P.ruby);
    }

    private homeBattleTicker(parent: Node, y: number, text: string, meta: string) {
        const ticker = this.panel(parent, "home-battle-ticker", 0, y, 684, 54, new Color(8, 8, 7, 158), P.line, 8);
        this.circle(ticker, -310, 0, 6, P.gold2);
        this.label(ticker, text, centerFromLeft(-286, 458), 0, 458, 30, 18, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(ticker, meta, centerFromRight(310, 110), 0, 110, 28, 16, P.cyan, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);
    }

    private homeMeter(parent: Node, x: number, y: number, width: number, height: number, value: number, color: Color) {
        const track = this.panel(parent, "home-meter", x, y, width, height, new Color(255, 255, 255, 18), new Color(255, 255, 255, 24), 6);
        const fillWidth = Math.max(8, Math.min(width, width * value));
        this.fill(track, "home-meter-fill", -width / 2 + fillWidth / 2, 0, fillWidth, height - 4, withAlpha(color, 205));
    }

    private homeDockEntry(parent: Node, x: number, y: number, title: string, value: string, key: string, color: Color) {
        const entry = this.button(parent, "", x, y, 204, 50, new Color(255, 255, 255, 12), new Color(255, 255, 255, 24), P.text, () => this.showKey(key), 18, new Color(255, 255, 255, 28));
        this.label(entry, title, centerFromLeft(-82, 86), 7, 86, 24, 17, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(entry, value, centerFromRight(82, 72), 7, 72, 24, 16, color, Label.HorizontalAlign.RIGHT, Label.Overflow.SHRINK);
        this.label(entry, "待处理", centerFromLeft(-82, 154), -15, 154, 22, 13, P.dim, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private contentCards(screen: MobilePrototypeScreen): ContentCard[] {
        const byKey: Record<string, ContentCard[]> = {
            launch: [
                { title: "主包", value: "资源校验 78%", tone: "cyan" },
                { title: "配置", value: "版本已拉取", tone: "gold" },
                { title: "弱网", value: "3秒后重试", tone: "ruby" },
            ],
            login: [
                { title: "登录", value: "微信一键", tone: "jade" },
                { title: "协议", value: "隐私已勾选", tone: "gold" },
                { title: "职业", value: "剑/魔/弓/体", tone: "cyan" },
            ],
            createRole: [
                { title: "职业", value: this.selectedRole, tone: "gold" },
                { title: "状态", value: this.selectedState, tone: this.selectedRole === "魔剑仙" ? "ruby" : "jade" },
                { title: "后续", value: "新手引导", tone: "cyan" },
            ],
            home: [
                { title: "玄铁熔炉", value: "第8层预热", tone: "gold" },
                { title: "实时战报", value: "橙装掉落", tone: "ruby" },
                { title: "红点", value: "5个待处理", tone: "jade" },
            ],
            forge: [
                { title: "层数", value: "08 / BOSS", tone: "ruby" },
                { title: "连击", value: "23 hit", tone: "gold" },
                { title: "真气", value: "68%", tone: "cyan" },
            ],
            refine: [
                { title: "成功率", value: this.refineBlessingEnabled ? "48% 神佑" : "38%", tone: "gold" },
                { title: "保护", value: this.refineBlessingEnabled ? "已使用" : "未使用", tone: this.refineBlessingEnabled ? "jade" : "cyan" },
                { title: "状态", value: this.selectedState, tone: "ruby" },
            ],
            choice: [
                { title: "推荐", value: "雷霆回旋", tone: "gold" },
                { title: "倒计时", value: "08秒", tone: "ruby" },
                { title: "提交", value: "forge_choice", tone: "jade" },
            ],
            loot: [
                { title: "橙装", value: "战力 +18,600", tone: "gold" },
                { title: "背包", value: "86/120", tone: "jade" },
                { title: "分享", value: "卡片待生成", tone: "violet" },
            ],
            shop: [
                { title: "月卡", value: "每日可领", tone: "gold" },
                { title: "支付", value: "补单可查", tone: "jade" },
                { title: "限制", value: "未成年限额", tone: "ruby" },
            ],
            dungeonRun: [
                { title: "策略", value: this.dungeonStrategy, tone: "gold" },
                { title: "阶段", value: this.selectedState, tone: "ruby" },
                { title: "奖励", value: "评价预估 A", tone: "jade" },
            ],
            settings: [
                { title: "音效", value: this.soundEnabled ? "开启" : "关闭", tone: this.soundEnabled ? "jade" : "ruby" },
                { title: "特效", value: this.lowFxMode ? "低特效" : "标准", tone: this.lowFxMode ? "cyan" : "gold" },
                { title: "实名", value: "已实名", tone: "jade" },
            ],
            warehouse: [
                { title: "仓库", value: `${this.warehouseWithdrawCount()}/2 已取出`, tone: "gold" },
                { title: "保护", value: "锁定校验", tone: "ruby" },
                { title: "状态", value: this.selectedState, tone: "jade" },
            ],
        };
        if (byKey[screen.key]) return byKey[screen.key];

        const byNav: Record<MobileNavKey, ContentCard[]> = {
            home: [
                { title: "入口", value: "全局流程", tone: "gold" },
                { title: "状态", value: this.selectedState, tone: "jade" },
                { title: "回流", value: "返回上游", tone: "cyan" },
            ],
            equipment: [
                { title: "流派", value: "暴击流 2/4", tone: "gold" },
                { title: "替换", value: "战力提升", tone: "jade" },
                { title: "保护", value: "锁定校验", tone: "ruby" },
            ],
            bag: [
                { title: "容量", value: "86/120", tone: "cyan" },
                { title: "筛选", value: this.selectedBagFilter, tone: "gold" },
                { title: "兜底", value: "邮件/仓库", tone: "jade" },
            ],
            skill: [
                { title: "技能", value: "推荐升级", tone: "gold" },
                { title: "材料", value: "校验消耗", tone: "jade" },
                { title: "职业", value: "限制可见", tone: "violet" },
            ],
            map: [
                { title: "地图", value: "即时切换", tone: "cyan" },
                { title: "NPC", value: "功能入口", tone: "gold" },
                { title: "锁定", value: "条件展示", tone: "ruby" },
            ],
            dungeon: [
                { title: "次数", value: "门票校验", tone: "gold" },
                { title: "战报", value: `${this.dungeonStrategy}策略`, tone: "ruby" },
                { title: "奖励", value: "邮件兜底", tone: "jade" },
            ],
            social: [
                { title: "聊天", value: "敏感词", tone: "cyan" },
                { title: "行会", value: "权限入口", tone: "gold" },
                { title: "交易", value: "风控冻结", tone: "ruby" },
            ],
            shop: [
                { title: "商品", value: "配置读取", tone: "gold" },
                { title: "订单", value: "幂等发货", tone: "jade" },
                { title: "补单", value: "状态查询", tone: "cyan" },
            ],
        };
        return byNav[screen.nav];
    }

    private warehouseWithdrawCount(): number {
        return Object.values(this.warehouseWithdrawn).filter(Boolean).length;
    }

    private relatedKeys(screen: MobilePrototypeScreen): string[] {
        const byKey: Record<string, string[]> = {
            pageCatalog: ["launch", "home", "equipment", "trade"],
            launch: ["maintenance", "versionUpdate", "login", "pageCatalog"],
            login: ["compliance", "realNameForm", "createRole", "guide"],
            compliance: ["realNameForm", "minorLimit", "createRole", "payment"],
            createRole: ["nameCheck", "guide", "home", "login"],
            guide: ["guideReward", "forge", "choice", "home"],
            home: ["forge", "daily", "offline", "mail"],
            forge: ["choice", "forgeWeakNetwork", "loot", "forgeBuildHistory"],
            choice: ["loot", "forgeBuildHistory", "forge", "forgeRunResult"],
            loot: ["equipDetail", "share", "forgeTempLoot", "forgeRunResult"],
            equipment: ["equipDetail", "refine", "inherit", "decompose"],
            bag: ["warehouse", "mail", "decompose", "forgeTempLoot"],
            map: ["dungeon", "boss", "smith", "trade"],
            dungeon: ["dungeonSelect", "dungeonRun", "boss", "tide"],
            social: ["friends", "guild", "rank", "trade"],
            shop: ["payment", "vip", "monthlyClaim", "battlePassRewards"],
        };
        if (byKey[screen.key]) return byKey[screen.key];
        const byNav: Record<MobileNavKey, string[]> = {
            home: ["home", "forge", "daily", "settings"],
            equipment: ["equipment", "equipDetail", "refine", "inherit"],
            bag: ["bag", "warehouse", "mail", "decompose"],
            skill: ["skill", "skillDetail", "skillUpgradeConfirm", "equipment"],
            map: ["map", "dungeon", "boss", "smith"],
            dungeon: ["dungeon", "dungeonRun", "tide", "boss"],
            social: ["social", "friends", "guild", "trade"],
            shop: ["shop", "payment", "vip", "monthlyClaim"],
        };
        return byNav[screen.nav].filter((key) => key !== screen.key).concat("home");
    }

    private heroLine(screen: MobilePrototypeScreen): string {
        if (screen.key === "home") return "第8层熔炉预热 · BOSS 03:12 后刷新 · 背包 86/120";
        if (screen.key === "forge") return "寒霜巨人 HP 42% · 连击 23 · 真气 68%";
        if (screen.key === "choice") return "三项祝福 · 推荐项高亮 · 超时自动选择";
        if (screen.key === "loot") return "通关 01:42 · 橙装掉落 · 分享卡待生成";
        return `${screen.flow[0] ?? "进入页面"} · ${screen.states[0] ?? "默认"} · ${moduleLabel(screen.nav)}`;
    }

    private metricCard(parent: Node, card: ContentCard, x: number, y: number) {
        const tone = this.cardTone(card.tone);
        const nd = this.panel(parent, "feature-grid-card", x, y, 202, 72, new Color(22, 20, 16, 255), withAlpha(tone, 92), 8);
        this.circle(nd, -76, 10, 14, tone);
        this.label(nd, card.title, centerFromLeft(-52, 110), 16, 110, 22, 18, P.muted, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
        this.label(nd, card.value, centerFromLeft(-52, 128), -12, 128, 28, 21, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private keyValue(parent: Node, key: string, value: string, x: number, y: number, width: number, color = P.text) {
        this.label(parent, key, x, y + 17, width, 20, 17, P.dim, Label.HorizontalAlign.LEFT);
        this.label(parent, value, x, y - 10, width, 28, 20, color, Label.HorizontalAlign.LEFT, Label.Overflow.SHRINK);
    }

    private statusChip(parent: Node, text: string, x: number, y: number, width: number, color: Color) {
        const chip = this.panel(parent, "statusChip", x, y, width, 30, new Color(8, 8, 7, 178), color, 8, 1.2);
        this.label(chip, text, 0, 0, width - 8, 26, 17, color, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
    }

    private button(
        parent: Node,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fill: Color,
        hotFill: Color,
        textColor: Color,
        onClick: () => void,
        fontSize = 20,
        border: Color = P.lineStrong,
    ): Node {
        const nd = this.node2("button", parent, x, y, width, height);
        const gx = nd.addComponent(Graphics);
        const draw = (color: Color) => {
            gx.clear();
            gx.fillColor = color;
            gx.roundRect(-width / 2, -height / 2, width, height, 8);
            gx.fill();
            gx.strokeColor = border;
            gx.lineWidth = 1.2;
            gx.roundRect(-width / 2, -height / 2, width, height, 8);
            gx.stroke();
        };
        draw(fill);
        const btn = nd.addComponent(Button);
        btn.transition = Button.Transition.NONE;
        nd.on(Button.EventType.CLICK, onClick);
        nd.on(Node.EventType.TOUCH_START, () => draw(hotFill));
        nd.on(Node.EventType.TOUCH_END, () => draw(fill));
        nd.on(Node.EventType.TOUCH_CANCEL, () => draw(fill));

        this.label(nd, text, 0, 0, width - 12, height - 4, fontSize, textColor, Label.HorizontalAlign.CENTER, Label.Overflow.SHRINK);
        return nd;
    }

    private panel(parent: Node, name: string, x: number, y: number, width: number, height: number, fill: Color, border: Color, radius = 8, borderWidth = 1): Node {
        const nd = this.node2(name, parent, x, y, width, height);
        const gx = nd.addComponent(Graphics);
        gx.fillColor = fill;
        if (radius > 0) gx.roundRect(-width / 2, -height / 2, width, height, radius);
        else gx.rect(-width / 2, -height / 2, width, height);
        gx.fill();
        gx.strokeColor = border;
        gx.lineWidth = borderWidth;
        if (radius > 0) gx.roundRect(-width / 2, -height / 2, width, height, radius);
        else gx.rect(-width / 2, -height / 2, width, height);
        gx.stroke();
        return nd;
    }

    private fill(parent: Node, name: string, x: number, y: number, width: number, height: number, fill: Color) {
        const nd = this.node2(name, parent, x, y, width, height);
        const gx = nd.addComponent(Graphics);
        gx.fillColor = fill;
        gx.rect(-width / 2, -height / 2, width, height);
        gx.fill();
    }

    private label(
        parent: Node,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        color: Color,
        align = Label.HorizontalAlign.LEFT,
        overflow = Label.Overflow.CLAMP,
    ): Label {
        const nd = this.node2("label", parent, x, y, width, height);
        const lb = nd.addComponent(Label);
        lb.string = text;
        lb.fontSize = fontSize;
        lb.lineHeight = Math.ceil(fontSize * 1.24);
        lb.color = color;
        lb.horizontalAlign = align;
        lb.verticalAlign = Label.VerticalAlign.CENTER;
        lb.overflow = overflow;
        return lb;
    }

    private trackLayout(
        key: string,
        x: number,
        y: number,
        width: number,
        height: number,
        align = Label.HorizontalAlign.LEFT,
    ) {
        this.layoutState[key] = { x, y, width, height, align: Label.HorizontalAlign[align] ?? String(align) };
    }

    private image(parent: Node, name: string, path: string, x: number, y: number, width: number, height: number, opacity = 255) {
        const nd = this.node2(name, parent, x, y, width, height);
        const sp = nd.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        nd.addComponent(UIOpacity).opacity = opacity;
        this.recordArt(path, "pending");

        const applyFrame = (frame: SpriteFrame) => {
            if (!nd.isValid) return;
            sp.spriteFrame = frame;
            this.recordArt(path, "loaded");
        };
        const applyTexture = (texture: Texture2D) => {
            const frame = new SpriteFrame();
            frame.texture = texture;
            applyFrame(frame);
        };
        const loadLegacyTexturePath = (previousErr: Error | null) => {
            resources.load(path, Texture2D, (err, texture) => {
                if (err || !texture) {
                    this.recordArt(path, "failed", previousErr ?? err);
                    return;
                }
                applyTexture(texture);
            });
        };
        const loadUuidTexturePath = (previousErr: Error | null) => {
            const uuid = RUNTIME_ART_TEXTURE_UUIDS[path];
            if (!uuid) {
                loadLegacyTexturePath(previousErr);
                return;
            }
            assetManager.loadAny({ uuid }, { type: Texture2D }, (err, texture) => {
                if (err || !texture) {
                    loadLegacyTexturePath(previousErr ?? err);
                    return;
                }
                applyTexture(texture as Texture2D);
            });
        };
        const loadUuidSpriteFramePath = (previousErr: Error | null) => {
            const uuid = RUNTIME_ART_SPRITE_FRAME_UUIDS[path];
            if (!uuid) {
                loadUuidTexturePath(previousErr);
                return;
            }
            assetManager.loadAny({ uuid }, { type: SpriteFrame }, (err, frame) => {
                if (err || !frame) {
                    loadUuidTexturePath(previousErr ?? err);
                    return;
                }
                applyFrame(frame as SpriteFrame);
            });
        };

        resources.load(path, SpriteFrame, (frameErr, frame) => {
            if (!frameErr && frame) {
                applyFrame(frame);
                return;
            }
            resources.load(`${path}/texture`, Texture2D, (textureErr, texture) => {
                if (textureErr || !texture) {
                    loadUuidSpriteFramePath(frameErr ?? textureErr);
                    return;
                }
                applyTexture(texture);
            });
        });
    }

    private circle(parent: Node, x: number, y: number, radius: number, color: Color) {
        const nd = this.node2("circle", parent, x, y, radius * 2, radius * 2);
        const gx = nd.addComponent(Graphics);
        gx.fillColor = color;
        gx.circle(0, 0, radius);
        gx.fill();
    }

    private line(parent: Node, x1: number, y1: number, x2: number, y2: number, color: Color, width = 1) {
        const nd = this.node2("line", parent, 0, 0, 1, 1);
        const gx = nd.addComponent(Graphics);
        gx.strokeColor = color;
        gx.lineWidth = width;
        gx.moveTo(x1, y1);
        gx.lineTo(x2, y2);
        gx.stroke();
    }

    private node2(name: string, parent: Node, x: number, y: number, width: number, height: number): Node {
        const nd = new Node(name);
        nd.layer = LAYER;
        nd.setParent(parent);
        nd.setPosition(new Vec3(x, y, 0));
        nd.addComponent(UITransform).setContentSize(width, height);
        return nd;
    }

    private clearChildren(parent: Node) {
        [...parent.children].forEach((child) => child.destroy());
    }

    private recordArt(path: string, status: "pending" | "loaded" | "failed", error?: unknown) {
        this.artState[path] = { status, error: error ? String(error) : undefined };
        this.recordDiagnostics(screenForKey(this.currentKey));
    }

    private trackPrototypeAction(screen: MobilePrototypeScreen, action: MobilePrototypeButtonAction, x: number, y: number, width: number, height: number, fixed = false) {
        this.trackRuntimeAction({
            id: action.id,
            label: this.shortActionLabel(action),
            kind: action.kind,
            area: action.area,
            screen: screen.key,
            x,
            y,
            width,
            height,
            fixed,
            target: action.target,
        });
    }

    private trackSyntheticAction(screen: MobilePrototypeScreen, id: string, label: string, target: string | undefined, kind: string, area: string, x: number, y: number, width: number, height: number, fixed = false) {
        this.trackRuntimeAction({
            id,
            label,
            target,
            kind,
            area,
            screen: screen.key,
            x,
            y,
            width,
            height,
            fixed,
        });
    }

    private trackRuntimeAction(action: RuntimeActionDiagnostic) {
        this.actionHitAreas.push(action);
    }

    private recordDiagnostics(screen: MobilePrototypeScreen) {
        const host = globalThis as DiagnosticGlobal;
        if (!host.location?.search?.includes("e2e=1")) return;

        host.__qijiMobileRuntime = {
            screen: screen.key,
            selectedId: this.selectedState,
            actions: [...this.actions],
            actionHitAreas: this.actionHitAreas.map((action) => ({ ...action })),
            art: { ...this.artState },
            layout: { ...this.layoutState },
            prototypeScope: {
                id: screen.id,
                title: screen.title,
                priority: screen.priority,
                summary: screen.summary,
            },
            flow: [...screen.flow],
            states: [...screen.states],
            state: {
                activeState: this.selectedState,
                adminScreenCount: 0,
                controlFeedback: this.controlFeedback,
                currentNav: screen.nav,
                dungeonStrategy: this.dungeonStrategy,
                lowFxMode: this.lowFxMode,
                playerScreenCount: MOBILE_PROTOTYPE_SCREENS.length,
                screenIndex: screenIndexForKey(screen.key),
                scrollContentBottomY: this.scrollContentBottomY,
                scrollContentTopY: this.scrollContentTopY,
                scrollEnabled: this.maxScrollY > 0,
                scrollMaxY: this.maxScrollY,
                scrollOffsetY: this.scrollOffsetY,
                selectedBagFilter: this.selectedBagFilter,
                selectedRole: this.selectedRole,
                refineBlessingEnabled: this.refineBlessingEnabled,
                soundEnabled: this.soundEnabled,
                tokenBg: TOKEN_HEX.bg,
                tokenGold: TOKEN_HEX.gold,
                visibleRuntimeActionCount: this.actionHitAreas.length,
                visiblePrototypeActionCount: getVisibleMobileButtonActions(screen.key).length,
                warehouseWithdrawCount: this.warehouseWithdrawCount(),
                warehouseWithdrawn: Object.keys(this.warehouseWithdrawn).sort().join(","),
            },
        };
    }

    private priorityColor(priority: string): Color {
        if (priority === "P0") return P.gold;
        if (priority === "P1") return P.cyan;
        return P.violet;
    }

    private cardTone(tone: ContentCard["tone"]): Color {
        if (tone === "gold") return P.gold;
        if (tone === "jade") return P.jade;
        if (tone === "cyan") return P.cyan;
        if (tone === "ruby") return P.ruby;
        return P.violet;
    }
}

function buildSpriteFrameUuidMap(textureUuids: Record<string, string>): Record<string, string> {
    const spriteFrameUuids: Record<string, string> = {};
    Object.keys(textureUuids).forEach((path) => {
        spriteFrameUuids[path] = textureUuids[path].replace("@6c48a", "@f9941");
    });
    return spriteFrameUuids;
}

function moduleLabel(nav: MobileNavKey): string {
    const labels: Record<MobileNavKey, string> = {
        home: "主线首页",
        equipment: "装备养成",
        bag: "背包仓库",
        skill: "技能成长",
        map: "地图入口",
        dungeon: "副本活动",
        social: "社交交易",
        shop: "商城商业化",
    };
    return labels[nav];
}

function hex(value: string, alpha = 255): Color {
    const raw = Number.parseInt(value.slice(1), 16);
    return new Color((raw >> 16) & 255, (raw >> 8) & 255, raw & 255, alpha);
}

function withAlpha(color: Color, alpha: number): Color {
    const out = color.clone();
    out.a = alpha;
    return out;
}
