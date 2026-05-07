import { Color, type Node } from "cc";
import { DESIGN_H, DESIGN_W, P, fillR, g, img, n } from "./draw";
import { type NavKey, buildBottomNavAdmin, buildBottomNavPlayer } from "./bottomNav";
import { PROTOTYPE_SCREEN_ACTIONS, PROTOTYPE_SCREEN_META, fallbackMeta } from "./screenMeta";
import { type SectionCtx, buildSection, inferKind } from "./sections";
import { buildTopBar } from "./topBar";
import { prototypeHeroFor } from "./heroPicker";

export interface ScreenRouter {
    showKey(key: string): void;
    goMain(): void;
}

export function buildParityScreen(router: ScreenRouter, canvas: Node, key: string): Node {
    const root = n(key, canvas, 0, 0, DESIGN_W, DESIGN_H);
    const bg = g(root);
    fillR(bg, P.bg, -360, -640, DESIGN_W, DESIGN_H);
    bg.fillColor = new Color(240, 199, 109, 14);
    bg.circle(-120, 120, 360);
    bg.fill();

    const meta = PROTOTYPE_SCREEN_META[key] ?? fallbackMeta(key);
    const kind = inferKind(key, meta.nav);
    const isAdmin = key.startsWith("admin");

    img(root, `${key}_prototype_hero`, prototypeHeroFor(key), 0, 336, 720, 405, 120);

    buildTopBar(root, {
        key,
        title: meta.title,
        subtitle: `${meta.id} · ${meta.priority}`,
        onBack: () => router.showKey(meta.back),
        isAdmin,
    });

    const actions: SectionCtx["actions"] = PROTOTYPE_SCREEN_ACTIONS[key] ?? [
        [meta.back, "返回流程", "primary"],
    ];
    buildSection(root, kind, {
        key,
        title: meta.title,
        id: meta.id,
        summary: meta.summary,
        priority: meta.priority,
        back: meta.back,
        onBack: () => router.showKey(meta.back),
        onPrimary: (target) => router.showKey(target),
        actions,
    });

    if (isAdmin) {
        buildBottomNavAdmin(root, { key, onBack: () => router.goMain() });
    } else {
        const active: NavKey | "home" = (meta.nav as NavKey | "home") ?? "home";
        buildBottomNavPlayer(root, {
            key,
            active,
            onNav: (target) => router.showKey(target),
        });
    }

    return root;
}
