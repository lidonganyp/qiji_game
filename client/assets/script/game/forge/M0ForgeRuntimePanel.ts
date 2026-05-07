import {
    _decorator, Component, director, find, Label, Node,
} from "cc";
import type { M0ForgePrototypeSnapshot } from "./M0ForgePrototypeViewComp";
import { M0ForgeRuntimeVm } from "./M0ForgeRuntimeVm";
import { GameRuntime } from "./M0ForgeRuntimeState";
import { PROTOTYPE_PARITY_SCREEN_KEYS } from "../screens/_shared/prototypeParityKeys";
import { FEATURE_PAGE_SPECS } from "../screens/_shared/featurePageSpecs";
import { RUNTIME_FLOW_SPECS } from "../screens/_shared/runtimeFlowSpecs";
import { buildParityScreen } from "../screens/_shared/parityScreen";
import { buildLaunchScreen } from "../screens/launch/launch";
import { buildLoginScreen } from "../screens/launch/login";
import { buildComplianceScreen } from "../screens/launch/compliance";
import { buildCreateRoleScreen } from "../screens/launch/createRole";
import { buildGuideScreen } from "../screens/launch/guide";
import { buildMaintenanceScreen } from "../screens/launch/maintenance";
import { buildVersionUpdateScreen } from "../screens/launch/versionUpdate";
import { buildRealNameFormScreen } from "../screens/launch/realNameForm";
import { buildMinorLimitScreen } from "../screens/launch/minorLimit";
import { buildNameCheckScreen } from "../screens/launch/nameCheck";
import { buildGuideRewardScreen } from "../screens/launch/guideReward";
import { buildForgeEntryCheckScreen } from "../screens/forge/forgeEntryCheck";
import { buildForgeWeakNetworkScreen } from "../screens/forge/forgeWeakNetwork";
import { buildForgeRunResultScreen } from "../screens/forge/forgeRunResult";
import { buildForgeTempLootScreen } from "../screens/forge/forgeTempLoot";
import { buildForgeBuildHistoryScreen } from "../screens/forge/forgeBuildHistory";
import { buildForgeSharePreviewScreen } from "../screens/forge/forgeSharePreview";
import { buildEquipmentScreen } from "../screens/equipment/equipment";
import { buildEquipDetailScreen } from "../screens/equipment/equipDetail";
import { buildEquipmentCompareScreen } from "../screens/equipment/equipmentCompare";
import { buildEquipmentLockScreen } from "../screens/equipment/equipmentLock";
import { buildRefineScreen } from "../screens/equipment/refine";
import { buildRefineConfirmScreen } from "../screens/equipment/refineConfirm";
import { buildRefineResultScreen } from "../screens/equipment/refineResult";
import { buildInheritScreen } from "../screens/equipment/inherit";
import { buildInheritSelectScreen } from "../screens/equipment/inheritSelect";
import { buildInheritConfirmScreen } from "../screens/equipment/inheritConfirm";
import { buildDecomposeScreen } from "../screens/equipment/decompose";
import { buildDecomposeBatchScreen } from "../screens/equipment/decomposeBatch";
import { buildDecomposeConfirmScreen } from "../screens/equipment/decomposeConfirm";
import { buildBagScreen } from "../screens/inventory/bag";
import { buildWarehouseScreen } from "../screens/inventory/warehouse";
import { buildWarehouseExpandScreen } from "../screens/inventory/warehouseExpand";
import { buildWarehouseTempStorageScreen } from "../screens/inventory/warehouseTempStorage";
import { buildMailScreen } from "../screens/inventory/mail";
import { buildMailDetailScreen } from "../screens/inventory/mailDetail";
import { buildMailBatchClaimScreen } from "../screens/inventory/mailBatchClaim";
import { buildMailExpiredScreen } from "../screens/inventory/mailExpired";
import { buildShopScreen } from "../screens/shop/shop";
import { buildVipScreen } from "../screens/shop/vip";
import { buildPaymentScreen } from "../screens/shop/payment";
import { buildShareScreen } from "../screens/shop/share";
import { buildBattlePassRewardsScreen } from "../screens/shop/battlePassRewards";
import { buildSocialScreen } from "../screens/social/social";
import { buildFriendsScreen } from "../screens/social/friends";
import { buildGuildScreen } from "../screens/social/guild";
import { buildRankScreen } from "../screens/social/rank";
import { buildFriendSearchScreen } from "../screens/social/friendSearch";
import { buildFriendRequestScreen } from "../screens/social/friendRequest";
import { buildPrivateChatScreen } from "../screens/social/privateChat";
import { buildGuildApplyScreen } from "../screens/social/guildApply";
import { buildGuildShopScreen } from "../screens/social/guildShop";
import { buildGuildMemberManageScreen } from "../screens/social/guildMemberManage";
import { buildRankDetailScreen } from "../screens/social/rankDetail";
import { buildSeasonSnapshotScreen } from "../screens/social/seasonSnapshot";
import { buildSettingsScreen } from "../screens/social/settings";
import { buildMapScreen } from "../screens/dungeon/map";
import { buildDungeonScreen } from "../screens/dungeon/dungeon";
import { buildDungeonRunScreen } from "../screens/dungeon/dungeonRun";
import { buildDungeonSelectScreen } from "../screens/dungeon/dungeonSelect";
import { buildDungeonStrategyScreen } from "../screens/dungeon/dungeonStrategy";
import { buildBossScreen } from "../screens/dungeon/boss";
import { buildBossRankScreen } from "../screens/dungeon/bossRank";
import { buildBossRewardScreen } from "../screens/dungeon/bossReward";
import { buildTideScreen } from "../screens/dungeon/tide";
import { buildTideLoadingScreen } from "../screens/dungeon/tideLoading";
import { buildTideSkillChoiceScreen } from "../screens/dungeon/tideSkillChoice";
import { buildSmithScreen } from "../screens/dungeon/smith";
import { buildSmithOrderDetailScreen } from "../screens/dungeon/smithOrderDetail";
import { buildSmithDeliverConfirmScreen } from "../screens/dungeon/smithDeliverConfirm";
import { buildDailyScreen } from "../screens/dungeon/daily";
import { buildDailyTaskDetailScreen } from "../screens/dungeon/dailyTaskDetail";
import { buildSignInCalendarScreen } from "../screens/dungeon/signInCalendar";
import { buildAchievementDetailScreen } from "../screens/dungeon/achievementDetail";
import { buildOfflineScreen } from "../screens/dungeon/offline";
import { buildOfflineConfirmScreen } from "../screens/dungeon/offlineConfirm";
import { buildTradeScreen } from "../screens/trade/trade";
import { buildTradeConfirmScreen } from "../screens/trade/tradeConfirm";
import { buildTradeSearchScreen } from "../screens/trade/tradeSearch";
import { buildTradeFilterScreen } from "../screens/trade/tradeFilter";
import { buildTradeItemDetailScreen } from "../screens/trade/tradeItemDetail";
import { buildTradeMyListingsScreen } from "../screens/trade/tradeMyListings";
import { buildTradeListItemScreen } from "../screens/trade/tradeListItem";
import { buildTradePriceReferenceScreen } from "../screens/trade/tradePriceReference";
import { buildTradeListingConfirmScreen } from "../screens/trade/tradeListingConfirm";
import { buildTradeListingSuccessScreen } from "../screens/trade/tradeListingSuccess";
import { buildTradeListingExpiredScreen } from "../screens/trade/tradeListingExpired";
import { buildTradeRiskHoldScreen } from "../screens/trade/tradeRiskHold";
import { buildTradeSellerMailScreen } from "../screens/trade/tradeSellerMail";
import { buildTradeHistoryScreen } from "../screens/trade/tradeHistory";
import { buildTradeTaxDetailScreen } from "../screens/trade/tradeTaxDetail";
import { buildSkillScreen } from "../screens/skill/skill";
import { buildSkillDetailScreen } from "../screens/skill/skillDetail";
import { buildSkillUpgradeConfirmScreen } from "../screens/skill/skillUpgradeConfirm";
import { buildRebirthScreen } from "../screens/rebirth/rebirth";
import { buildRebirthConfirmScreen } from "../screens/rebirth/rebirthConfirm";
import { buildRebirthResultScreen } from "../screens/rebirth/rebirthResult";
import { buildElementScreen } from "../screens/element/element";
import { buildGemSelectScreen } from "../screens/element/gemSelect";
import { buildGemMergeScreen } from "../screens/element/gemMerge";
import { buildQiRecoveryScreen } from "../screens/element/qiRecovery";
import { buildOutfitWardrobeScreen } from "../screens/cosmetic/outfitWardrobe";
import { buildVipBenefitDetailScreen } from "../screens/cosmetic/vipBenefitDetail";
import { buildMonthlyClaimScreen } from "../screens/cosmetic/monthlyClaim";
import { buildTitleSelectScreen } from "../screens/cosmetic/titleSelect";
import { buildAdminScreen } from "../screens/admin/admin";
import { buildAdminLoginScreen } from "../screens/admin/adminLogin";
import { buildAdminMfaScreen } from "../screens/admin/adminMfa";
import { buildAdminConfigScreen } from "../screens/admin/adminConfig";
import { buildAdminConfigDiffScreen } from "../screens/admin/adminConfigDiff";
import { buildAdminConfigSimulationScreen } from "../screens/admin/adminConfigSimulation";
import { buildAdminConfigRollbackScreen } from "../screens/admin/adminConfigRollback";
import { buildAdminPaymentScreen } from "../screens/admin/adminPayment";
import { buildAdminOrderDetailScreen } from "../screens/admin/adminOrderDetail";
import { buildAdminManualReissueScreen } from "../screens/admin/adminManualReissue";
import { buildAdminCsScreen } from "../screens/admin/adminCs";
import { buildAdminTicketDetailScreen } from "../screens/admin/adminTicketDetail";
import { buildAdminGmScreen } from "../screens/admin/adminGm";
import { buildAdminGmApprovalScreen } from "../screens/admin/adminGmApproval";
import { buildAdminActivityScreen } from "../screens/admin/adminActivity";
import { buildAdminEventCreateScreen } from "../screens/admin/adminEventCreate";
import { buildAdminAbReportScreen } from "../screens/admin/adminAbReport";
import { buildAdminEconomyScreen } from "../screens/admin/adminEconomy";
import { buildAdminRiskDetailScreen } from "../screens/admin/adminRiskDetail";
import { buildAdminReportScreen } from "../screens/admin/adminReport";
import { buildAdminReportDetailScreen } from "../screens/admin/adminReportDetail";
import { buildAdminAuditScreen } from "../screens/admin/adminAudit";
import { buildAdminAuditDetailScreen } from "../screens/admin/adminAuditDetail";
import { buildAdminAssetLedgerScreen } from "../screens/admin/adminAssetLedger";
import { buildAdminNoPermissionScreen } from "../screens/admin/adminNoPermission";
import {
    DESIGN_W, DESIGN_H, FOOTER_NAV_Y, L, P, SAFE_BOTTOM_Y, TOP_BAR_H, TOP_BAR_Y,
    btn, divider, fillR, g, img, lbl, n, panel,
    recordActiveActionHitAreas,
    recordAction, recordScreen, recordSelection, recordStates,
} from "../screens/_shared/draw";
import {
    buildFeaturePage,
    buildRuntimeFlowPage,
} from "../screens/_shared/featurePageBuilder";
import {
    buildResultScreen,
    buildToastNode,
    refreshResultScreen,
} from "../screens/_shared/resultScreen";
import {
    buildForgeScreen,
    buildMainScreen,
    refreshChoicesState,
} from "../screens/_shared/coreScreens";
import type {
    ActionTone,
    FeaturePageSpec,
    RuntimeFlowPageSpec,
} from "../screens/_shared/featureTypes";

export type {
    ActionTone,
    FeatureAction,
    FeatureEffect,
    FeatureItem,
    FeaturePageSpec,
    RuntimeFlowPageSpec,
} from "../screens/_shared/featureTypes";

const { ccclass } = _decorator;

@ccclass("M0ForgeRuntimePanel")
export class M0ForgeRuntimePanel extends Component {
    vm = new M0ForgeRuntimeVm();
    rt = new GameRuntime();
    private screens: Node[] = [];
    private screenByKey = new Map<string, Node>();
    pageStateLabels: Record<string, Label | null> = {};
    flowStateLabels: Record<string, Label | null> = {};
    topBarLabels: Record<string, Label | null> = {};
    mapBarLabels: Record<string, Label | null> = {};
    battleLogLabel: Label | null = null;
    selectedId = "";
    private toastNode: Node | null = null;
    private toastLabel: Label | null = null;
    private toastTimer = 0;

    choiceContainer: Node | null = null;
    forgeStageLabel: Label | null = null;
    private resultRewardLabel: Label | null = null;
    private resultEventLabel: Label | null = null;

    start() {
        const canvas = find("root/gui") ?? director.getScene()!.getChildByName("root")!;
        this.screens = [];
        this.screenByKey.clear();

        this.registerScreen("main", this.buildMain(canvas));
        this.registerScreen("forge", this.buildForge(canvas));
        this.registerScreen("result", this.buildResult(canvas));
        this.createFeaturePages().forEach((spec) => {
            this.registerScreen(spec.key, buildFeaturePage(this, canvas, spec));
        });
        this.createRuntimeFlowPages().forEach((spec) => {
            this.registerScreen(spec.key, buildRuntimeFlowPage(this, canvas, spec));
        });
        this.registerPrototypeAliases();
        this.registerP0AScreens(canvas);
        this.registerP0BScreens(canvas);
        this.registerP1Screens(canvas);
        this.registerP2Screens(canvas);
        this.registerAdminScreens(canvas);
        this.registerPrototypeParityScreens(canvas);

        this.toastNode = this.buildToast(canvas);
        this.goMain();
    }

    update(dt: number) {
        if (this.toastTimer > 0) {
            this.toastTimer -= dt;
            if (this.toastTimer <= 0 && this.toastNode) {
                this.toastNode.active = false;
            }
        }
    }

    private registerScreen(key: string, screen: Node) {
        this.screenByKey.set(key, screen);
        this.screens.push(screen);
    }

    private registerScreenIfMissing(key: string, screen: Node) {
        if (!this.screenByKey.has(key)) {
            this.registerScreen(key, screen);
            return;
        }
        screen.active = false;
        screen.removeFromParent();
        screen.destroy();
    }

    private registerAlias(key: string, targetKey: string) {
        const target = this.screenByKey.get(targetKey);
        if (target && !this.screenByKey.has(key)) this.screenByKey.set(key, target);
    }

    private registerPrototypeAliases() {
        this.registerAlias("home", "main");
        this.registerAlias("bag", "inventory");
        this.registerAlias("loot", "result");
        this.registerAlias("equipDetail", "equipmentDetail");
        this.registerAlias("payment", "paymentResult");
        this.registerAlias("forgeWeakNetwork", "weakNetwork");
        this.registerAlias("warehouseTempStorage", "bagOverflow");
        this.registerAlias("adminNoPermission", "permissionFallback");
    }

    private registerPrototypeParityScreens(canvas: Node) {
        PROTOTYPE_PARITY_SCREEN_KEYS.forEach((key) => {
            if (!this.screenByKey.has(key)) {
                this.registerScreen(key, buildParityScreen(this, canvas, key));
            }
        });
    }

    private registerP0AScreens(canvas: Node) {
        const screens: Array<[string, Node]> = [
            ["launch", buildLaunchScreen(this, canvas)],
            ["login", buildLoginScreen(this, canvas)],
            ["compliance", buildComplianceScreen(this, canvas)],
            ["createRole", buildCreateRoleScreen(this, canvas)],
            ["guide", buildGuideScreen(this, canvas)],
            ["maintenance", buildMaintenanceScreen(this, canvas)],
            ["versionUpdate", buildVersionUpdateScreen(this, canvas)],
            ["realNameForm", buildRealNameFormScreen(this, canvas)],
            ["minorLimit", buildMinorLimitScreen(this, canvas)],
            ["nameCheck", buildNameCheckScreen(this, canvas)],
            ["guideReward", buildGuideRewardScreen(this, canvas)],
            ["forgeEntryCheck", buildForgeEntryCheckScreen(this, canvas)],
            ["forgeWeakNetwork", buildForgeWeakNetworkScreen(this, canvas)],
            ["forgeRunResult", buildForgeRunResultScreen(this, canvas)],
            ["forgeTempLoot", buildForgeTempLootScreen(this, canvas)],
            ["forgeBuildHistory", buildForgeBuildHistoryScreen(this, canvas)],
            ["forgeSharePreview", buildForgeSharePreviewScreen(this, canvas)],
        ];
        screens.forEach(([key, node]) => this.registerScreenIfMissing(key, node));
    }

    private registerP0BScreens(canvas: Node) {
        const screens: Array<[string, Node]> = [
            ["equipment", buildEquipmentScreen(this, canvas)],
            ["equipDetail", buildEquipDetailScreen(this, canvas)],
            ["equipmentCompare", buildEquipmentCompareScreen(this, canvas)],
            ["equipmentLock", buildEquipmentLockScreen(this, canvas)],
            ["refine", buildRefineScreen(this, canvas)],
            ["refineConfirm", buildRefineConfirmScreen(this, canvas)],
            ["refineResult", buildRefineResultScreen(this, canvas)],
            ["inherit", buildInheritScreen(this, canvas)],
            ["inheritSelect", buildInheritSelectScreen(this, canvas)],
            ["inheritConfirm", buildInheritConfirmScreen(this, canvas)],
            ["decompose", buildDecomposeScreen(this, canvas)],
            ["decomposeBatch", buildDecomposeBatchScreen(this, canvas)],
            ["decomposeConfirm", buildDecomposeConfirmScreen(this, canvas)],
            ["bag", buildBagScreen(this, canvas)],
            ["warehouse", buildWarehouseScreen(this, canvas)],
            ["warehouseExpand", buildWarehouseExpandScreen(this, canvas)],
            ["warehouseTempStorage", buildWarehouseTempStorageScreen(this, canvas)],
            ["mail", buildMailScreen(this, canvas)],
            ["mailDetail", buildMailDetailScreen(this, canvas)],
            ["mailBatchClaim", buildMailBatchClaimScreen(this, canvas)],
            ["mailExpired", buildMailExpiredScreen(this, canvas)],
            ["shop", buildShopScreen(this, canvas)],
            ["vip", buildVipScreen(this, canvas)],
            ["payment", buildPaymentScreen(this, canvas)],
            ["share", buildShareScreen(this, canvas)],
            ["battlePassRewards", buildBattlePassRewardsScreen(this, canvas)],
        ];
        screens.forEach(([key, node]) => this.registerScreenIfMissing(key, node));
    }

    private registerP1Screens(canvas: Node) {
        const screens: Array<[string, Node]> = [
            ["social", buildSocialScreen(this, canvas)],
            ["friends", buildFriendsScreen(this, canvas)],
            ["guild", buildGuildScreen(this, canvas)],
            ["rank", buildRankScreen(this, canvas)],
            ["friendSearch", buildFriendSearchScreen(this, canvas)],
            ["friendRequest", buildFriendRequestScreen(this, canvas)],
            ["privateChat", buildPrivateChatScreen(this, canvas)],
            ["guildApply", buildGuildApplyScreen(this, canvas)],
            ["guildShop", buildGuildShopScreen(this, canvas)],
            ["guildMemberManage", buildGuildMemberManageScreen(this, canvas)],
            ["rankDetail", buildRankDetailScreen(this, canvas)],
            ["seasonSnapshot", buildSeasonSnapshotScreen(this, canvas)],
            ["settings", buildSettingsScreen(this, canvas)],
            ["map", buildMapScreen(this, canvas)],
            ["dungeon", buildDungeonScreen(this, canvas)],
            ["dungeonRun", buildDungeonRunScreen(this, canvas)],
            ["dungeonSelect", buildDungeonSelectScreen(this, canvas)],
            ["dungeonStrategy", buildDungeonStrategyScreen(this, canvas)],
            ["boss", buildBossScreen(this, canvas)],
            ["bossRank", buildBossRankScreen(this, canvas)],
            ["bossReward", buildBossRewardScreen(this, canvas)],
            ["tide", buildTideScreen(this, canvas)],
            ["tideLoading", buildTideLoadingScreen(this, canvas)],
            ["tideSkillChoice", buildTideSkillChoiceScreen(this, canvas)],
            ["smith", buildSmithScreen(this, canvas)],
            ["smithOrderDetail", buildSmithOrderDetailScreen(this, canvas)],
            ["smithDeliverConfirm", buildSmithDeliverConfirmScreen(this, canvas)],
            ["daily", buildDailyScreen(this, canvas)],
            ["dailyTaskDetail", buildDailyTaskDetailScreen(this, canvas)],
            ["signInCalendar", buildSignInCalendarScreen(this, canvas)],
            ["achievementDetail", buildAchievementDetailScreen(this, canvas)],
            ["offline", buildOfflineScreen(this, canvas)],
            ["offlineConfirm", buildOfflineConfirmScreen(this, canvas)],
            ["trade", buildTradeScreen(this, canvas)],
            ["tradeConfirm", buildTradeConfirmScreen(this, canvas)],
            ["tradeSearch", buildTradeSearchScreen(this, canvas)],
            ["tradeFilter", buildTradeFilterScreen(this, canvas)],
            ["tradeItemDetail", buildTradeItemDetailScreen(this, canvas)],
            ["tradeMyListings", buildTradeMyListingsScreen(this, canvas)],
            ["tradeListItem", buildTradeListItemScreen(this, canvas)],
            ["tradePriceReference", buildTradePriceReferenceScreen(this, canvas)],
            ["tradeListingConfirm", buildTradeListingConfirmScreen(this, canvas)],
            ["tradeListingSuccess", buildTradeListingSuccessScreen(this, canvas)],
            ["tradeListingExpired", buildTradeListingExpiredScreen(this, canvas)],
            ["tradeRiskHold", buildTradeRiskHoldScreen(this, canvas)],
            ["tradeSellerMail", buildTradeSellerMailScreen(this, canvas)],
            ["tradeHistory", buildTradeHistoryScreen(this, canvas)],
            ["tradeTaxDetail", buildTradeTaxDetailScreen(this, canvas)],
        ];
        screens.forEach(([key, node]) => this.registerScreenIfMissing(key, node));
    }

    private registerP2Screens(canvas: Node) {
        const screens: Array<[string, Node]> = [
            ["skill", buildSkillScreen(this, canvas)],
            ["skillDetail", buildSkillDetailScreen(this, canvas)],
            ["skillUpgradeConfirm", buildSkillUpgradeConfirmScreen(this, canvas)],
            ["rebirth", buildRebirthScreen(this, canvas)],
            ["rebirthConfirm", buildRebirthConfirmScreen(this, canvas)],
            ["rebirthResult", buildRebirthResultScreen(this, canvas)],
            ["element", buildElementScreen(this, canvas)],
            ["gemSelect", buildGemSelectScreen(this, canvas)],
            ["gemMerge", buildGemMergeScreen(this, canvas)],
            ["qiRecovery", buildQiRecoveryScreen(this, canvas)],
            ["outfitWardrobe", buildOutfitWardrobeScreen(this, canvas)],
            ["vipBenefitDetail", buildVipBenefitDetailScreen(this, canvas)],
            ["monthlyClaim", buildMonthlyClaimScreen(this, canvas)],
            ["titleSelect", buildTitleSelectScreen(this, canvas)],
        ];
        screens.forEach(([key, node]) => this.registerScreenIfMissing(key, node));
    }

    private registerAdminScreens(canvas: Node) {
        const screens: Array<[string, Node]> = [
            ["admin", buildAdminScreen(this, canvas)],
            ["adminLogin", buildAdminLoginScreen(this, canvas)],
            ["adminMfa", buildAdminMfaScreen(this, canvas)],
            ["adminConfig", buildAdminConfigScreen(this, canvas)],
            ["adminConfigDiff", buildAdminConfigDiffScreen(this, canvas)],
            ["adminConfigSimulation", buildAdminConfigSimulationScreen(this, canvas)],
            ["adminConfigRollback", buildAdminConfigRollbackScreen(this, canvas)],
            ["adminPayment", buildAdminPaymentScreen(this, canvas)],
            ["adminOrderDetail", buildAdminOrderDetailScreen(this, canvas)],
            ["adminManualReissue", buildAdminManualReissueScreen(this, canvas)],
            ["adminCs", buildAdminCsScreen(this, canvas)],
            ["adminTicketDetail", buildAdminTicketDetailScreen(this, canvas)],
            ["adminGm", buildAdminGmScreen(this, canvas)],
            ["adminGmApproval", buildAdminGmApprovalScreen(this, canvas)],
            ["adminActivity", buildAdminActivityScreen(this, canvas)],
            ["adminEventCreate", buildAdminEventCreateScreen(this, canvas)],
            ["adminAbReport", buildAdminAbReportScreen(this, canvas)],
            ["adminEconomy", buildAdminEconomyScreen(this, canvas)],
            ["adminRiskDetail", buildAdminRiskDetailScreen(this, canvas)],
            ["adminReport", buildAdminReportScreen(this, canvas)],
            ["adminReportDetail", buildAdminReportDetailScreen(this, canvas)],
            ["adminAudit", buildAdminAuditScreen(this, canvas)],
            ["adminAuditDetail", buildAdminAuditDetailScreen(this, canvas)],
            ["adminAssetLedger", buildAdminAssetLedgerScreen(this, canvas)],
            ["adminNoPermission", buildAdminNoPermissionScreen(this, canvas)],
        ];
        screens.forEach(([key, node]) => this.registerScreenIfMissing(key, node));
    }

    showKey(key: string) {
        this.screens.forEach((screen) => (screen.active = false));
        const next = this.screenByKey.get(key);
        if (next) next.active = true;
        recordScreen(key);
        recordActiveActionHitAreas(key, next);
        this.syncRuntimeState();
        this.refreshTopBar();
    }

    goMain()  { this.showKey("main"); this.refreshMainScreen(); }
    private goForge() {
        recordAction("forge:enter");
        const snap = this.vm.enter();
        this.selectedId = "";
        recordSelection("");
        this.refreshChoices(snap);
        this.showKey("forge");
    }
    private goResult() {
        recordAction("forge:confirm");
        if (this.selectedId) this.vm.choose(this.selectedId);
        const snap = this.vm.complete();
        this.refreshResult(snap);
        this.showKey("result");
    }
    private toast(msg: string) {
        if (!this.toastNode || !this.toastLabel) return;
        this.toastLabel.string = msg;
        this.toastNode.active = true;
        this.toastTimer = 2.5;
    }

    private refreshTopBar() {
        const st = this.rt.getTopBarState();
        if (this.topBarLabels.playerName) this.topBarLabels.playerName.string = st.playerName;
        if (this.topBarLabels.level) this.topBarLabels.level.string = `Lv.${st.level}`;
        if (this.topBarLabels.combatPower) this.topBarLabels.combatPower.string = `战力  ${st.combatPower}`;
        if (this.topBarLabels.lingshi) this.topBarLabels.lingshi.string = String(st.lingshi);
    }

    private refreshMainScreen() {
        this.refreshTopBar();
        if (this.mapBarLabels.mapName) this.mapBarLabels.mapName.string = "冰封峡谷";
        if (this.mapBarLabels.bossStatus) this.mapBarLabels.bossStatus.string = "第08层熔炉预热 · BOSS 03:12 后刷新";
        if (this.topBarLabels.level) this.topBarLabels.level.string = "Lv.150";
        if (this.topBarLabels.combatPower) this.topBarLabels.combatPower.string = "战力 18.2万";
        if (this.topBarLabels.lingshi) this.topBarLabels.lingshi.string = "灵石 12.8万";
        if (this.battleLogLabel) {
            const logText = this.rt.getBattleLogText();
            this.battleLogLabel.string = logText === "No battle log"
                ? "你击败寒霜巨人，获得 寒晶护腕"
                : logText.split("\n")[0];
        }
    }

    private buildMain(canvas: Node): Node {
        return buildMainScreen(this, canvas);
    }

    private buildForge(canvas: Node): Node {
        return buildForgeScreen(this, canvas);
    }

    private refreshChoices(snap: M0ForgePrototypeSnapshot) {
        refreshChoicesState(this, snap);
    }

    setBattleLogLabel(label: Label | null) { this.battleLogLabel = label; }
    setForgeStageLabel(label: Label | null) { this.forgeStageLabel = label; }
    setChoiceContainer(node: Node | null) { this.choiceContainer = node; }
    setSelectedId(id: string) { this.selectedId = id; }

    private createFeaturePages(): FeaturePageSpec[] {
        return FEATURE_PAGE_SPECS;
    }

    private createRuntimeFlowPages(): RuntimeFlowPageSpec[] {
        return RUNTIME_FLOW_SPECS;
    }

    handleRuntimeFlow(spec: RuntimeFlowPageSpec) {
        recordAction(`flow:confirm:${spec.key}`);
        const effectMessage = this.rt.applyEffect(spec.effect);
        this.syncRuntimeState();
        const label = this.flowStateLabels[spec.key];
        if (label) label.string = effectMessage;
        this.toast(effectMessage);
        this.refreshTopBar();
    }

    handleFeatureAction(pageKey: string, action: FeatureAction) {
        recordAction(`${pageKey}:${action.text}`);
        const effectMessage = this.rt.applyEffect(action.effect);
        this.syncRuntimeState();
        const summary = this.rt.featureStateSummary(pageKey);
        const label = this.pageStateLabels[pageKey];
        if (label) {
            label.string = `${effectMessage} | ${summary}`;
        }
        this.toast(effectMessage);
        this.refreshTopBar();
        if (pageKey === "equipment" || pageKey === "inventory") {
            this.refreshMainScreen();
        }
    }

    private syncRuntimeState() {
        recordStates(this.rt.diagnosticsState());
    }

    private buildResult(canvas: Node): Node {
        return buildResultScreen({
            goForge: () => this.goForge(),
            goMain: () => this.goMain(),
            resetVm: () => {
                this.vm = new M0ForgeRuntimeVm();
                this.selectedId = "";
                recordSelection("");
            },
            setResultRewardLabel: (label) => { this.resultRewardLabel = label; },
            setResultEventLabel: (label) => { this.resultEventLabel = label; },
        }, canvas);
    }

    private refreshResult(snap: M0ForgePrototypeSnapshot) {
        refreshResultScreen(snap, this.resultRewardLabel, this.resultEventLabel);
    }

    private buildToast(canvas: Node): Node {
        return buildToastNode({
            setToastLabel: (label) => { this.toastLabel = label; },
        }, canvas);
    }
}
