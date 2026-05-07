import type { Color } from "cc";

export type ActionTone = "primary" | "secondary" | "danger";

export type FeatureEffect =
    | "equipment.detail"
    | "equipment.equipArmor"
    | "equipment.inherit"
    | "equipment.recommend"
    | "equipment.sort"
    | "refine.confirm"
    | "refine.result"
    | "inherit.confirm"
    | "decompose.confirm"
    | "inventory.useOil"
    | "inventory.source"
    | "inventory.hatch"
    | "inventory.batchSort"
    | "inventory.filterMaterial"
    | "mail.claim"
    | "trade.confirm"
    | "fallback.weakNetwork"
    | "fallback.bagOverflow"
    | "fallback.permission"
    | "skill.preview"
    | "skill.learnFireRain"
    | "skill.switchClass"
    | "skill.savePlan"
    | "skill.reset"
    | "map.enter"
    | "map.preload"
    | "map.trackBoss"
    | "map.switch"
    | "map.filterDrops"
    | "dungeon.enterItem"
    | "dungeon.reminder"
    | "dungeon.conditions"
    | "dungeon.start"
    | "dungeon.rewards"
    | "guild.members"
    | "guild.trackTarget"
    | "guild.exchange"
    | "guild.checkIn"
    | "guild.chat"
    | "shop.buy"
    | "shop.viewMonthly"
    | "shop.activateFund"
    | "shop.pay"
    | "shop.reconcile"
    | "smith.deliver"
    | "smith.trackMaterial"
    | "smith.accept"
    | "smith.refresh"
    | "smith.filter"
    | "tide.startWave"
    | "tide.weakness"
    | "tide.rewards"
    | "tide.startTrial"
    | "tide.team";

export interface FeatureAction {
    text: string;
    effect: FeatureEffect;
    tone?: ActionTone;
}

export interface FeatureItem {
    title: string;
    subtitle: string;
    meta: string;
    icon: string;
    action: FeatureAction;
}

export interface FeaturePageSpec {
    key: string;
    title: string;
    subtitle: string;
    heroPath: string;
    accent: Color;
    items: FeatureItem[];
    primaryAction: FeatureAction;
    secondaryAction: FeatureAction;
}

export interface RuntimeFlowPageSpec {
    key: string;
    parentKey: string;
    title: string;
    subtitle: string;
    heroPath: string;
    effect: FeatureEffect;
    confirmText: string;
    rows: [string, string][];
    risk: string;
}
