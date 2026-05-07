import {
    assetManager,
    Button,
    Color,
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
} from "cc";
import { RUNTIME_ART_SPRITE_FRAME_UUIDS, RUNTIME_ART_TEXTURE_UUIDS } from "./runtimeArt";

export const L = Layers.Enum.UI_2D;
export const DESIGN_W = 720;
export const DESIGN_H = 1280;
export const SAFE_BOTTOM_Y = -600;
export const TOP_BAR_Y = 574;
export const TOP_BAR_H = 104;
export const FOOTER_NAV_Y = -590;
export const FOOTER_NAV_H = 100;

export const P = {
    bg:        new Color( 17,  16,  13, 255),
    panel:     new Color( 25,  23,  19, 255),
    panelLt:   new Color( 33,  29,  23, 255),
    panelDk:   new Color(  8,   8,   7, 255),
    border:    new Color(237, 208, 143,  46),
    borderLt:  new Color(240, 199, 109, 174),
    gold:      new Color(217, 150,  56, 255),
    goldLt:    new Color(240, 199, 109, 255),
    crimson:   new Color(185,  64,  68, 255),
    crimsonH:  new Color(201,  95,  59, 255),
    jade:      new Color( 75, 191, 150, 255),
    jadeH:     new Color(108, 198, 200, 255),
    steel:     new Color( 35,  32,  26, 255),
    steelH:    new Color( 51,  45,  36, 255),
    qi:        new Color(108, 198, 200, 255),
    text:      new Color(245, 237, 220, 255),
    textDim:   new Color(184, 173, 152, 255),
    textGold:  new Color(240, 199, 109, 255),
    white:     new Color(255, 255, 255, 255),
    recBg:     new Color( 22,  68,  42, 255),
    selBg:     new Color( 42,  78,  36, 255),
};

export type RuntimeDiagnosticValue = string | number | boolean;

export interface RuntimeActionHitArea {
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

export interface MobileRuntimeDiagnostics {
    screen: string;
    selectedId: string;
    actions: string[];
    actionHitAreas: RuntimeActionHitArea[];
    art: Record<string, { status: "pending" | "loaded" | "failed"; error?: string }>;
    state: Record<string, RuntimeDiagnosticValue>;
}

type DiagnosticGlobal = typeof globalThis & {
    location?: { search?: string };
    __qijiMobileRuntime?: MobileRuntimeDiagnostics;
};

function diagnostics(): MobileRuntimeDiagnostics | null {
    const host = globalThis as DiagnosticGlobal;
    const search = host.location?.search ?? "";
    if (!search.includes("e2e=1") && !search.includes("customerE2e=1")) return null;
    host.__qijiMobileRuntime ??= {
        screen: "boot",
        selectedId: "",
        actions: [],
        actionHitAreas: [],
        art: {},
        state: {},
    };
    return host.__qijiMobileRuntime;
}

export function recordScreen(screen: string) {
    const state = diagnostics();
    if (!state) return;
    state.screen = screen;
    state.actions.push(`screen:${screen}`);
}

export function recordAction(action: string) {
    const state = diagnostics();
    if (!state) return;
    state.actions.push(action);
}

export function recordSelection(selectedId: string) {
    const state = diagnostics();
    if (!state) return;
    state.selectedId = selectedId;
    state.actions.push(`select:${selectedId}`);
}

export function recordArt(path: string, status: "pending" | "loaded" | "failed", error?: unknown) {
    const state = diagnostics();
    if (!state) return;
    state.art[path] = { status, error: error ? String(error) : undefined };
}

export function recordState(key: string, value: RuntimeDiagnosticValue) {
    const state = diagnostics();
    if (!state) return;
    state.state[key] = value;
}

export function recordStates(values: Record<string, RuntimeDiagnosticValue>) {
    Object.entries(values).forEach(([key, value]) => recordState(key, value));
}

export function recordActiveActionHitAreas(screen: string, root: Node | null | undefined) {
    const state = diagnostics();
    if (!state) return;

    const actionHitAreas: RuntimeActionHitArea[] = [];
    if (root?.isValid) {
        collectRuntimeActionHitAreas(root, root, screen, actionHitAreas);
    }
    state.actionHitAreas = actionHitAreas;
    state.state.activeScreenNode = root?.name ?? "missing";
    state.state.visibleRuntimeActionCount = actionHitAreas.length;
}

function collectRuntimeActionHitAreas(root: Node, node: Node, screen: string, output: RuntimeActionHitArea[]) {
    if (!node.active) return;

    const button = node.getComponent(Button);
    const transform = node.getComponent(UITransform);
    if (button && transform) {
        const label = buttonLabelFor(node);
        const position = designPositionForRoot(node, root);
        const size = transform.contentSize;
        output.push({
            id: `${screen}:button:${output.length}`,
            label,
            kind: "button",
            area: classifyRuntimeButtonArea(label, position.y),
            screen,
            x: position.x,
            y: position.y,
            width: size.width,
            height: size.height,
            target: inferRuntimeButtonTarget(label),
        });
    }

    node.children.forEach((child) => collectRuntimeActionHitAreas(root, child, screen, output));
}

function designPositionForRoot(node: Node, root: Node): { x: number; y: number } {
    let x = 0;
    let y = 0;
    let current: Node | null = node;
    while (current) {
        x += current.position.x;
        y += current.position.y;
        if (current === root) break;
        current = current.parent;
    }
    return { x, y };
}

function buttonLabelFor(node: Node): string {
    const namedLabel = node.getChildByName("lbl")?.getComponent(Label)?.string.trim();
    if (namedLabel) return namedLabel;
    return firstLabelText(node) || node.name;
}

function firstLabelText(node: Node): string {
    for (const child of node.children) {
        const ownLabel = child.getComponent(Label)?.string.trim();
        if (ownLabel) return ownLabel;
        const nestedLabel = firstLabelText(child);
        if (nestedLabel) return nestedLabel;
    }
    return "";
}

function classifyRuntimeButtonArea(label: string, y: number): string {
    if (y >= 520) return "topBar";
    if (y <= FOOTER_NAV_Y + 40) return "bottomNav";
    if (label.includes("返回")) return "back";
    if (y <= -240) return "primary";
    return "content";
}

function inferRuntimeButtonTarget(label: string): string | undefined {
    const normalized = label.replace(/\s+/g, "");
    const targets: Record<string, string> = {
        进入熔炉: "forge",
        返回大厅: "main",
        装备: "equipment",
        背包: "bag",
        技能: "skill",
        地图: "map",
        副本: "dungeon",
        社交: "guild",
        商城: "shop",
        铁匠订单: "smith",
        日常: "daily",
        离线收益: "offline",
        邮件: "mail",
        设置客服: "settings",
    };
    return targets[normalized];
}

export function n(name: string, parent: Node, x: number, y: number, w: number, h: number): Node {
    const nd = new Node(name);
    nd.layer = L;
    nd.setParent(parent);
    nd.setPosition(new Vec3(x, y, 0));
    nd.addComponent(UITransform).setContentSize(w, h);
    return nd;
}

export function g(nd: Node): Graphics { return nd.addComponent(Graphics); }

export function fillR(gx: Graphics, c: Color, x: number, y: number, w: number, h: number, r = 0) {
    gx.fillColor = c;
    if (r > 0) gx.roundRect(x, y, w, h, r); else gx.rect(x, y, w, h);
    gx.fill();
}

export function panel(parent: Node, x: number, y: number, w: number, h: number,
    fill: Color, border: Color, r = 8, bw = 1.5): Graphics {
    const nd = n("panel", parent, x, y, w, h);
    const gx = g(nd);
    fillR(gx, fill, -w / 2, -h / 2, w, h, r);
    gx.strokeColor = border;
    gx.lineWidth = bw;
    gx.roundRect(-w / 2, -h / 2, w, h, r);
    gx.stroke();
    return gx;
}

export function lbl(
    parent: Node, text: string, x: number, y: number, w: number, h: number,
    size: number, color: Color,
    align = Label.HorizontalAlign.LEFT,
    overflow = Label.Overflow.CLAMP,
): Label {
    const nd = n("lbl", parent, x, y, w, h);
    const lb = nd.addComponent(Label);
    lb.string = text;
    lb.fontSize = size;
    lb.lineHeight = Math.ceil(size * 1.3);
    lb.color = color;
    lb.horizontalAlign = align;
    lb.verticalAlign = Label.VerticalAlign.CENTER;
    lb.overflow = overflow;
    return lb;
}

export function btn(
    parent: Node, text: string, x: number, y: number, w: number, h: number,
    bg: Color, bgH: Color, textColor: Color, onClick: () => void,
    fontSize = 22,
): Node {
    const nd = n("btn", parent, x, y, w, h);
    const gx = g(nd);
    const draw = (c: Color) => {
        gx.clear();
        fillR(gx, c, -w / 2, -h / 2, w, h, 8);
        gx.strokeColor = P.borderLt;
        gx.lineWidth = 1;
        gx.roundRect(-w / 2, -h / 2, w, h, 8);
        gx.stroke();
    };
    draw(bg);
    nd.addComponent(Button).transition = Button.Transition.NONE;
    nd.on(Button.EventType.CLICK, onClick);
    nd.on(Node.EventType.TOUCH_START,  () => draw(bgH));
    nd.on(Node.EventType.TOUCH_END,    () => draw(bg));
    nd.on(Node.EventType.TOUCH_CANCEL, () => draw(bg));

    const ln = n("lbl", nd, 0, 0, w - 12, h);
    const lb = ln.addComponent(Label);
    lb.string = text;
    lb.fontSize = fontSize;
    lb.lineHeight = Math.max(h, Math.ceil(fontSize * 1.3));
    lb.color = textColor;
    lb.overflow = Label.Overflow.SHRINK;
    lb.horizontalAlign = Label.HorizontalAlign.CENTER;
    lb.verticalAlign   = Label.VerticalAlign.CENTER;
    return nd;
}

export function divider(parent: Node, y: number, w = 700, c = P.border) {
    fillR(g(n("div", parent, 0, y, w, 2)), c, -w / 2, -1, w, 2);
}

export function img(
    parent: Node,
    name: string,
    path: string,
    x: number,
    y: number,
    w: number,
    h: number,
    opacity = 255,
): Node {
    const nd = n(name, parent, x, y, w, h);
    const sp = nd.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    nd.addComponent(UIOpacity).opacity = opacity;
    recordArt(path, "pending");

    const applyFrame = (frame: SpriteFrame) => {
        if (!nd.isValid) return;
        sp.spriteFrame = frame;
        recordArt(path, "loaded");
    };
    const applyTexture = (texture: Texture2D) => {
        if (!nd.isValid) return;
        const frame = new SpriteFrame();
        frame.texture = texture;
        applyFrame(frame);
    };
    const loadLegacyTexturePath = (previousErr: Error | null) => {
        resources.load(path, Texture2D, (err, texture) => {
            if (err || !texture) {
                const finalErr = previousErr ?? err;
                recordArt(path, "failed", finalErr);
                console.warn(`[M0ForgeRuntimePanel] failed to load art: ${path}`, finalErr);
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

    return nd;
}
