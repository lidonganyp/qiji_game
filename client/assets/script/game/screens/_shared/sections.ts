import { Color, Label, Node } from "cc";
import { P, btn, divider, fillR, g, lbl, n, panel } from "./draw";

export type SectionKind =
    | "notice"
    | "form"
    | "reward"
    | "forge"
    | "growth"
    | "storage"
    | "task"
    | "mail"
    | "social"
    | "battle"
    | "trade"
    | "commerce"
    | "admin"
    | "default";

export interface SectionCtx {
    key: string;
    title: string;
    id: string;
    summary: string;
    priority: string;
    back: string;
    onBack: () => void;
    onPrimary?: (target: string) => void;
    actions: Array<[string, string, "primary" | "ghost"]>;
}

export function inferKind(key: string, nav: string): SectionKind {
    if (key.startsWith("admin")) return "admin";
    if (key.startsWith("trade")) return "trade";
    if (
        key.includes("maintenance") ||
        key.includes("version") ||
        key.includes("Limit") ||
        key.includes("NoPermission")
    )
        return "notice";
    if (
        key.includes("Form") ||
        key.includes("Check") ||
        key.includes("Confirm") ||
        key.includes("Mfa") ||
        key.includes("Create")
    )
        return "form";
    if (
        key.includes("Reward") ||
        key.includes("Result") ||
        key.includes("Claim") ||
        key.includes("Success")
    )
        return "reward";
    if (key.startsWith("forge")) return "forge";
    if (
        key.includes("equipment") ||
        key.includes("refine") ||
        key.includes("inherit") ||
        key.includes("decompose") ||
        key.includes("gem") ||
        key.includes("skill") ||
        key.includes("rebirth") ||
        key.includes("outfit") ||
        key.includes("title") ||
        key.includes("qi")
    )
        return "growth";
    if (key.includes("mail")) return "mail";
    if (
        key.includes("friend") ||
        key.includes("guild") ||
        key.includes("rank") ||
        key.includes("season") ||
        key.includes("Chat")
    )
        return "social";
    if (
        key.includes("dungeon") ||
        key.includes("boss") ||
        key.includes("tide") ||
        key.includes("smith")
    )
        return "battle";
    if (key.includes("warehouse")) return "storage";
    if (
        key.includes("daily") ||
        key.includes("signIn") ||
        key.includes("battlePass") ||
        key.includes("achievement") ||
        key.includes("offline")
    )
        return "task";
    if (nav === "shop") return "commerce";
    return "default";
}

function statusBar(parent: Node, y: number, tone: Color, text: string) {
    panel(parent, 0, y, 660, 38, new Color(tone.r, tone.g, tone.b, 60), tone, 6, 1.5);
    lbl(parent, text, 0, y, 620, 30, 14, P.text, Label.HorizontalAlign.CENTER);
}

function rowKv(parent: Node, y: number, label: string, value: string, w = 600) {
    panel(parent, 0, y, w, 42, P.panelDk, P.border, 6, 1);
    lbl(parent, label, -w / 2 + 22, y, 160, 30, 13, P.textDim, Label.HorizontalAlign.LEFT);
    lbl(parent, value, -w / 2 + 192, y, w - 210, 30, 14, P.text, Label.HorizontalAlign.LEFT);
}

function timelineRow(parent: Node, y: number, idx: number, text: string) {
    panel(parent, 0, y, 600, 36, P.panelDk, P.border, 6, 1);
    lbl(parent, String(idx), -288, y, 26, 26, 14, P.textGold, Label.HorizontalAlign.CENTER);
    lbl(parent, text, -250, y, 530, 30, 13, P.textDim, Label.HorizontalAlign.LEFT);
}

function actionFooter(parent: Node, ctx: SectionCtx) {
    if (!ctx.actions.length) return;
    const baseY = -240;
    ctx.actions.slice(0, 2).forEach(([target, label, style], i) => {
        const x = ctx.actions.length === 1 ? 0 : i === 0 ? -160 : 160;
        const isPrimary = style === "primary";
        btn(
            parent,
            label,
            x,
            baseY,
            300,
            64,
            isPrimary ? P.gold : P.steel,
            isPrimary ? P.goldLt : P.steelH,
            isPrimary ? P.panelDk : P.text,
            () => ctx.onPrimary?.(target),
            16,
        );
    });
}

export function buildSection(parent: Node, kind: SectionKind, ctx: SectionCtx): void {
    switch (kind) {
        case "notice":
            return buildNoticeSection(parent, ctx);
        case "form":
            return buildFormSection(parent, ctx);
        case "reward":
            return buildRewardSection(parent, ctx);
        case "forge":
            return buildForgeSection(parent, ctx);
        case "growth":
            return buildGrowthSection(parent, ctx);
        case "storage":
            return buildStorageSection(parent, ctx);
        case "task":
            return buildTaskSection(parent, ctx);
        case "mail":
            return buildMailSection(parent, ctx);
        case "social":
            return buildSocialSection(parent, ctx);
        case "battle":
            return buildBattleSection(parent, ctx);
        case "trade":
            return buildTradeSection(parent, ctx);
        case "commerce":
            return buildCommerceSection(parent, ctx);
        case "admin":
            return buildAdminWorkbenchSection(parent, ctx);
        default:
            return buildDefaultSection(parent, ctx);
    }
}

function buildNoticeSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `notice-panel ${ctx.key}`;
    panel(root, 0, 0, 660, 460, P.panel, P.borderLt, 8, 1.5);
    lbl(root, ctx.title, -300, 200, 600, 36, 22, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(
        root,
        ctx.summary,
        -300,
        160,
        600,
        56,
        14,
        P.textDim,
        Label.HorizontalAlign.LEFT,
        Label.Overflow.RESIZE_HEIGHT,
    );
    statusBar(root, 100, P.crimson, ctx.key === "maintenance" ? "维护中 · 预计 18:30 恢复" : "请处理后再继续");
    statusBar(root, 50, P.gold, "用户动作：重试 / 更新 / 返回登录");
    rowKv(root, -10, "恢复时间", ctx.key === "maintenance" ? "预计 18:30" : "资源包 32MB");
    rowKv(root, -60, "用户动作", "重试 / 更新 / 返回登录");
    rowKv(root, -110, "影响范围", "全服 / 当前账号");
    rowKv(root, -160, "回执", `requestId · ${ctx.id}`);
    actionFooter(root, ctx);
}

function buildFormSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 560);
    root.name = `form-grid ${ctx.key}`;
    panel(root, 0, 0, 660, 480, P.panel, P.border, 8, 1.5);
    lbl(root, "表单输入", -300, 220, 400, 32, 18, P.textGold, Label.HorizontalAlign.LEFT);
    [
        ["输入项", ctx.key.includes("Name") ? "角色名" : ctx.key.includes("Mfa") ? "动态验证码" : "确认信息"],
        ["校验状态", "服务端校验 + requestId"],
        ["异常反馈", "弱网、重复提交、权限不足"],
    ].forEach(([label, value], i) => {
        const y = 170 - i * 60;
        panel(root, 0, y, 600, 50, P.panelDk, P.border, 6, 1);
        lbl(root, label, -278, y + 10, 200, 26, 13, P.textDim, Label.HorizontalAlign.LEFT);
        lbl(root, value, -278, y - 12, 580, 26, 14, P.text, Label.HorizontalAlign.LEFT);
    });
    lbl(root, "处理时间线", -300, -10, 400, 28, 14, P.textGold, Label.HorizontalAlign.LEFT);
    [
        "填写或选择必要信息",
        "展示风险与消耗",
        "二次确认",
        "服务端写入状态",
    ].forEach((step, i) => timelineRow(root, -50 - i * 42, i + 1, step));
    actionFooter(root, ctx);
}

function buildRewardSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `reward-grid ${ctx.key}`;
    [
        { x: -158, title: "奖励预览", body: "货币、材料、装备或邮件兜底" },
        { x: 158, title: "资产流水", body: "领取后写入日志并刷新红点" },
    ].forEach((card) => {
        panel(root, card.x, 100, 312, 240, P.panel, P.borderLt, 8, 1.5);
        panel(root, card.x, 168, 280, 100, P.panelDk, P.border, 6, 1);
        lbl(root, "奖励图", card.x, 168, 260, 30, 14, P.textGold, Label.HorizontalAlign.CENTER);
        lbl(root, card.title, card.x, 80, 280, 30, 17, P.textGold, Label.HorizontalAlign.CENTER);
        lbl(root, card.body, card.x, 40, 280, 50, 13, P.textDim, Label.HorizontalAlign.CENTER, Label.Overflow.RESIZE_HEIGHT);
    });
    rowKv(root, -50, "结果状态", "成功 / 部分成功 / 失败重试");
    rowKv(root, -100, "兜底", "背包满转邮件，邮件 7 日过期");
    rowKv(root, -150, "事件溯源", `requestId · ${ctx.id}`);
    actionFooter(root, ctx);
}

function buildForgeSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 560);
    root.name = `forge-console ${ctx.key}`;
    panel(root, 0, 130, 660, 180, P.panel, P.borderLt, 8, 1.5);
    [
        { x: -208, label: "requestId", value: "forge_20260505_001" },
        { x: 0, label: "保留时间", value: ctx.key === "forgeTempLoot" ? "23:42:10" : "本轮 3 次" },
        { x: 208, label: "弱网态", value: ctx.key === "forgeWeakNetwork" ? "排队结算" : "本地反馈" },
    ].forEach(({ x, label, value }) => {
        panel(root, x, 130, 200, 140, P.panelDk, P.border, 6, 1);
        lbl(root, label, x, 168, 190, 28, 13, P.textGold, Label.HorizontalAlign.CENTER);
        lbl(root, value, x, 110, 190, 56, 14, P.text, Label.HorizontalAlign.CENTER, Label.Overflow.RESIZE_HEIGHT);
    });
    lbl(root, "运行时间线", -300, -10, 400, 28, 14, P.textGold, Label.HorizontalAlign.LEFT);
    [
        "创建熔炼并写入 requestId",
        "同步掉落事件流",
        "进入三选一（构筑触发）",
        "结算并展示分享卡入口",
    ].forEach((step, i) => timelineRow(root, -50 - i * 42, i + 1, step));
    actionFooter(root, ctx);
}

function buildGrowthSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `compare-grid ${ctx.key}`;
    [
        {
            x: -160,
            title: "当前",
            rows: [
                ["战力", "18.2万"],
                ["锁定", "已校验"],
                ["属性", "加算/乘算分区"],
            ],
        },
        {
            x: 160,
            title: "操作后",
            rows: [
                ["战力变化", "+3,200"],
                ["消耗", "材料 + 货币"],
                ["结果", "成功/失败均刷新"],
            ],
        },
    ].forEach((col) => {
        panel(root, col.x, 70, 308, 320, P.panel, P.borderLt, 8, 1.5);
        lbl(root, col.title, col.x, 200, 280, 32, 18, P.textGold, Label.HorizontalAlign.CENTER);
        col.rows.forEach(([label, value], i) => {
            const y = 150 - i * 56;
            panel(root, col.x, y, 280, 48, P.panelDk, P.border, 6, 1);
            lbl(root, label, col.x - 130, y, 130, 28, 12, P.textDim, Label.HorizontalAlign.LEFT);
            lbl(root, value, col.x + 30, y, 220, 28, 14, P.text, Label.HorizontalAlign.LEFT);
        });
    });
    rowKv(root, -120, "成功率", ctx.key.includes("rebirth") ? "85% (祝福道具 +5%)" : "92%");
    rowKv(root, -170, "回退", "失败保留材料兜底");
    actionFooter(root, ctx);
}

function buildStorageSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 520);
    root.name = `storage-board ${ctx.key}`;
    panel(root, 0, 130, 660, 200, P.panel, P.borderLt, 8, 1.5);
    lbl(root, "容量", -300, 200, 200, 28, 16, P.textGold, Label.HorizontalAlign.LEFT);
    panel(root, 0, 160, 600, 30, P.panelDk, P.border, 6, 1);
    fillR(g(n("bar", root, -132, 160, 336, 26)), P.gold, -168, -13, 336, 26, 6);
    lbl(root, "56 / 100", 0, 160, 600, 26, 14, P.text, Label.HorizontalAlign.CENTER);
    rowKv(root, 110, "保护", "锁定物品不可误操作");
    rowKv(root, 60, "兜底", "临时区可转仓库或邮件");
    rowKv(root, 10, "扩容", "30 仙玉 / 10 格 · 上限 200");
    rowKv(root, -40, "事件", "扩容 / 临时区入库 / 7 日过期");
    actionFooter(root, ctx);
}

function buildTaskSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `calendar-board ${ctx.key}`;
    panel(root, 0, 130, 660, 180, P.panel, P.borderLt, 8, 1.5);
    lbl(root, "签到日历", -300, 200, 200, 28, 16, P.textGold, Label.HorizontalAlign.LEFT);
    for (let i = 0; i < 7; i += 1) {
        const x = -270 + i * 90;
        const done = i < 4;
        panel(root, x, 130, 78, 90, done ? P.recBg : P.panelDk, done ? P.gold : P.border, 6, 1);
        lbl(root, `D${i + 1}`, x, 145, 70, 28, 16, done ? P.textGold : P.textDim, Label.HorizontalAlign.CENTER);
        lbl(root, done ? "已领" : "待领", x, 110, 70, 24, 12, done ? P.gold : P.textDim, Label.HorizontalAlign.CENTER);
    }
    lbl(root, "处理时间线", -300, 0, 400, 28, 14, P.textGold, Label.HorizontalAlign.LEFT);
    [
        "查看进度",
        "领取奖励",
        "刷新红点",
        "赛季结束补发",
    ].forEach((step, i) => timelineRow(root, -40 - i * 42, i + 1, step));
    actionFooter(root, ctx);
}

function buildMailSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `mail-detail ${ctx.key}`;
    panel(root, 0, 80, 660, 360, P.panel, P.borderLt, 8, 1.5);
    lbl(root, "邮件正文与附件", -300, 230, 600, 32, 18, P.textGold, Label.HorizontalAlign.LEFT);
    panel(root, 0, 175, 600, 80, P.panelDk, P.border, 6, 1);
    lbl(
        root,
        ctx.summary,
        -278,
        175,
        580,
        72,
        13,
        P.textDim,
        Label.HorizontalAlign.LEFT,
        Label.Overflow.RESIZE_HEIGHT,
    );
    lbl(root, "附件", -300, 110, 200, 28, 14, P.textGold, Label.HorizontalAlign.LEFT);
    [
        ["来源", "支付/交易/BOSS/运营"],
        ["附件", "可领、过期、撤回"],
        ["背包满", "保留附件并提示清理"],
    ].forEach(([label, value], i) => rowKv(root, 60 - i * 50, label, value));
    actionFooter(root, ctx);
}

function buildSocialSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    if (ctx.key === "privateChat") {
        root.name = "chat-thread private-chat";
        panel(root, 0, 100, 660, 380, P.panel, P.borderLt, 8, 1.5);
        panel(root, -100, 200, 420, 60, P.steel, P.border, 8, 1);
        lbl(root, "今晚 20:00 行会魔渊集合。", -100, 200, 400, 50, 14, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.RESIZE_HEIGHT);
        panel(root, 100, 130, 420, 60, P.recBg, P.gold, 8, 1);
        lbl(root, "收到，我先处理寄售。", 100, 130, 400, 50, 14, P.text, Label.HorizontalAlign.LEFT, Label.Overflow.RESIZE_HEIGHT);
        panel(root, 0, 30, 600, 56, P.panelDk, P.border, 8, 1);
        lbl(
            root,
            "输入私聊内容，敏感词和频控实时校验",
            -278,
            30,
            560,
            46,
            13,
            P.textDim,
            Label.HorizontalAlign.LEFT,
            Label.Overflow.RESIZE_HEIGHT,
        );
        rowKv(root, -50, "频控", "10 字 / 秒 · 重复词警告");
        rowKv(root, -100, "未成年人", "限制陌生人发言");
    } else {
        root.name = `social-panel ${ctx.key}`;
        panel(root, 0, 100, 660, 360, P.panel, P.borderLt, 8, 1.5);
        lbl(root, "关系状态", -300, 230, 200, 28, 16, P.textGold, Label.HorizontalAlign.LEFT);
        [
            ["关系状态", "在线 / 申请中 / 已加入"],
            ["权限", "会长、长老、成员或陌生人"],
            ["合规", "举报、屏蔽、未成年人限制"],
            ["事件", "申请 / 同意 / 拒绝 / 踢出"],
        ].forEach(([label, value], i) => rowKv(root, 180 - i * 60, label, value));
    }
    actionFooter(root, ctx);
}

function buildBattleSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 560);
    root.name = `battle-board ${ctx.key}`;
    panel(root, 0, 160, 660, 80, P.panel, P.borderLt, 8, 1.5);
    lbl(root, "战斗进度", -300, 180, 200, 28, 16, P.textGold, Label.HorizontalAlign.LEFT);
    panel(root, 0, 140, 600, 22, P.panelDk, P.border, 6, 1);
    fillR(g(n("meter", root, -96, 140, 408, 18)), P.crimson, -204, -9, 408, 18, 6);
    lbl(root, "68% · BOSS HP 32%", 0, 140, 600, 22, 12, P.text, Label.HorizontalAlign.CENTER);
    lbl(root, "战斗策略", -300, 70, 400, 28, 14, P.textGold, Label.HorizontalAlign.LEFT);
    [
        "选择目标",
        "加载资源",
        "执行战斗策略",
        "结算奖励并写邮件",
    ].forEach((step, i) => timelineRow(root, 20 - i * 42, i + 1, step));
    actionFooter(root, ctx);
}

function buildTradeSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 560);
    root.name = `market-board ${ctx.key}`;
    panel(root, 0, 130, 660, 180, P.panel, P.borderLt, 8, 1.5);
    [
        { y: 180, name: "炎魂巨剑 +10", price: "参考价 1800-2200", state: "锁单中", tone: P.crimson },
        { y: 130, name: "玄铁战甲 +8", price: "税费 5% + 摊位费", state: "可上架", tone: P.gold },
        { y: 80, name: "寒晶护腕 +6", price: "今日均价 980", state: "已售出", tone: P.textDim },
    ].forEach((row) => {
        panel(root, 0, row.y, 600, 44, P.panelDk, P.border, 6, 1);
        lbl(root, row.name, -278, row.y, 220, 30, 14, P.text, Label.HorizontalAlign.LEFT);
        lbl(root, row.price, -40, row.y, 240, 30, 12, P.textDim, Label.HorizontalAlign.LEFT);
        lbl(root, row.state, 220, row.y, 80, 30, 12, row.tone, Label.HorizontalAlign.RIGHT);
    });
    rowKv(root, 10, "风控", "低价/关联账号冻结");
    rowKv(root, -40, "背包满", "转邮件保留 7 日");
    rowKv(root, -90, "流水", "买卖双方均记录");
    actionFooter(root, ctx);
}

function buildCommerceSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 540);
    root.name = `commerce-board ${ctx.key}`;
    panel(root, 0, 100, 660, 320, P.panel, P.borderLt, 8, 1.5);
    lbl(root, "权益对比", -300, 230, 200, 28, 16, P.textGold, Label.HorizontalAlign.LEFT);
    [
        ["权益", "VIP、月卡、称号、时装"],
        ["限制", "高阶权益可隐藏/置灰"],
        ["展示", "角色名、排行、聊天同步刷新"],
        ["合规", "未成年人不可购买高阶档位"],
    ].forEach(([label, value], i) => rowKv(root, 180 - i * 56, label, value));
    actionFooter(root, ctx);
}

function buildAdminWorkbenchSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 560);
    root.name = `admin-workbench ${ctx.key}`;
    panel(root, 0, 110, 660, 360, P.panel, P.borderLt, 8, 1.5);
    const tableRoot = n(`ledger-table_${ctx.key}`, root, 0, 110, 660, 360);
    tableRoot.name = `ledger-table ${ctx.key}`;
    lbl(tableRoot, "操作流水", -300, 250, 400, 32, 18, P.textGold, Label.HorizontalAlign.LEFT);
    [
        ["操作对象", ctx.title],
        ["审批链", "提交 → 复核 → 审计"],
        ["风险级别", ctx.priority],
        ["操作记录", `${ctx.id} · 实时同步资产台账`],
        ["合规", "MFA + 双人复核 + 审计追踪"],
    ].forEach(([label, value], i) => rowKv(root, 200 - i * 60, label, value, 600));
    actionFooter(root, ctx);
}

function buildDefaultSection(parent: Node, ctx: SectionCtx): void {
    const root = n(`section_${ctx.key}`, parent, 0, 110, 720, 480);
    root.name = `section-panel ${ctx.key}`;
    panel(root, 0, 70, 660, 280, P.panel, P.border, 8, 1.5);
    lbl(root, ctx.title, -300, 180, 600, 36, 22, P.textGold, Label.HorizontalAlign.LEFT);
    lbl(
        root,
        ctx.summary,
        -300,
        130,
        600,
        56,
        14,
        P.textDim,
        Label.HorizontalAlign.LEFT,
        Label.Overflow.RESIZE_HEIGHT,
    );
    rowKv(root, 50, "页面编号", ctx.id);
    rowKv(root, 0, "优先级", ctx.priority);
    rowKv(root, -50, "入口", ctx.back);
    actionFooter(root, ctx);
    divider(root, -120, 600, P.border);
}
