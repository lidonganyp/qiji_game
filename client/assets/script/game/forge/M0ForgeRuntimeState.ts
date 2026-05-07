type RuntimeDiagnosticValue = string | number | boolean;
type PaymentOrderStatus = "none" | "created" | "paid" | "delivered" | "risk_hold";

interface RuntimeEquipItem {
    equipId: string;
    name: string;
    slot: string;
    quality: string;
    stats: string;
    battleScore: number;
    equipped: boolean;
    refineLevel: number;
}

interface RuntimeInventoryItem {
    itemId: string;
    name: string;
    count: number;
    type: "consumable" | "material" | "pet_egg" | "chest";
}

interface RuntimeSkill {
    skillId: string;
    name: string;
    level: number;
    learned: boolean;
}

interface SmithOrder {
    id: string;
    name: string;
    reward: string;
    rewardAmount: number;
    canDeliver: boolean;
    type: "normal" | "guild";
}

export class GameRuntime {
    private _playerName = "Xuan Tie";
    private _playerLevel = 1;
    private _basePower = 960;
    private _combatPower = 1280;
    private _shopLingshi = 32;
    private _qiPercent = 100;

    private _equipment: RuntimeEquipItem[] = [
        {
            equipId: "equip_sword_001",
            name: "Xuan Iron Longsword +3",
            slot: "main_weapon",
            quality: "orange",
            stats: "ATK +128 / CRIT +3%",
            battleScore: 320,
            equipped: true,
            refineLevel: 3,
        },
        {
            equipId: "equip_armor_001",
            name: "Fine Chest Armor +1",
            slot: "armor",
            quality: "orange",
            stats: "HP +420 / DEF +36",
            battleScore: 280,
            equipped: false,
            refineLevel: 1,
        },
        {
            equipId: "equip_inherit_stone",
            name: "Inheritance Stone",
            slot: "material",
            quality: "purple",
            stats: "Keeps refine level when replacing gear",
            battleScore: 0,
            equipped: false,
            refineLevel: 0,
        },
    ];

    private _inventory: RuntimeInventoryItem[] = [
        { itemId: "item_blessing_oil", name: "Blessing Oil", count: 12, type: "consumable" },
        { itemId: "item_refine_stone", name: "Refine Stone", count: 38, type: "material" },
        { itemId: "item_pet_egg", name: "Pet Egg", count: 1, type: "pet_egg" },
        { itemId: "item_treasure_chest", name: "Treasure Chest", count: 3, type: "chest" },
    ];

    private _skills: RuntimeSkill[] = [
        { skillId: "skill_sword_combo", name: "Sword Combo", level: 1, learned: true },
        { skillId: "skill_fire_rain", name: "Fire Rain", level: 0, learned: false },
        { skillId: "skill_piercing_arrow", name: "Piercing Arrow", level: 0, learned: false },
    ];

    private _currentMap = "Brave Forest";
    private _autoBattle = false;
    private _bossTracked = false;
    private _dropsFiltered = false;
    private _preloadedMaps = new Set<string>();

    private _dungeonTickets = 3;
    private _dungeonRuns = 0;
    private _dungeonActive = false;
    private _dungeonReminder = false;
    private _dungeonConditionsViewed = false;
    private _dungeonRewardPreview = false;

    private _guildContribution = 1280;
    private _guildCheckedIn = false;
    private _guildChatOpen = false;
    private _guildMembersOpen = false;
    private _guildTargetTracked = false;
    private _guildExchangePending = false;

    private _shopOrderStatus: PaymentOrderStatus = "none";
    private _shopMonthlyViewed = false;
    private _shopGrowthFundActive = false;
    private _shopPaymentLedger = 0;
    private _shopReconcileChecked = false;
    private _currentOrderId = "";

    private _smithOrders: SmithOrder[] = [
        { id: "smith_order_001", name: "Silver Guard Order", reward: "lingshi", rewardAmount: 80, canDeliver: true, type: "normal" },
        { id: "smith_order_002", name: "Knight Sword Order", reward: "lingshi", rewardAmount: 200, canDeliver: false, type: "normal" },
        { id: "smith_order_003", name: "Guild Commission", reward: "contribution", rewardAmount: 50, canDeliver: false, type: "guild" },
    ];
    private _smithCompleted = 0;
    private _smithMaterialTracked = false;
    private _smithAccepted = false;
    private _smithOrdersRefreshed = 0;
    private _smithFilter = "all";

    private _tideActive = false;
    private _tideWave = 0;
    private _tideWeaknessOpen = false;
    private _tideRewardPreview = false;
    private _tideTeamRecommended = false;
    private _tideClearCount = 0;

    private _petEggs = 1;
    private _activePetName = "none";
    private _equipmentDetailOpen = false;
    private _inheritConfirmed = false;
    private _recommendApplied = false;
    private _equipmentSorted = false;
    private _inventorySorted = false;
    private _inventoryFilter = "all";
    private _sourceTarget = "none";
    private _skillClass = "sword";
    private _skillPlanSaved = false;
    private _skillPreviewCount = 0;
    private _refineConfirmed = false;
    private _refineResult = "none";
    private _decomposeConfirmed = false;
    private _mailClaimed = false;
    private _tradeConfirmed = false;
    private _weakNetworkRecovered = false;
    private _bagOverflowHandled = false;
    private _permissionHandled = false;

    private _battleLog: string[] = [];
    private _todayLayers = 0;
    private _todayDrops = 0;
    private _maxCombo = 0;

    constructor() {
        this.recalcCombatPower();
    }

    diagnosticsState(): Record<string, string | number | boolean> {
        return {
            "equipment.power": this._combatPower,
            "equipment.detailOpen": this._equipmentDetailOpen,
            "equipment.armorEquipped": this._equipment.some((item) => item.equipId === "equip_armor_001" && item.equipped),
            "equipment.recommendApplied": this._recommendApplied,
            "equipment.sorted": this._equipmentSorted,
            "equipment.inheritConfirmed": this._inheritConfirmed,
            "refine.confirmed": this._refineConfirmed,
            "refine.result": this._refineResult,
            "decompose.confirmed": this._decomposeConfirmed,
            "inventory.blessingOil": this.itemCount("item_blessing_oil"),
            "inventory.petEggs": this._petEggs,
            "inventory.activePet": this._activePetName,
            "inventory.filter": this._inventoryFilter,
            "inventory.sorted": this._inventorySorted,
            "inventory.sourceTarget": this._sourceTarget,
            "mail.claimed": this._mailClaimed,
            "trade.confirmed": this._tradeConfirmed,
            "fallback.weakNetworkRecovered": this._weakNetworkRecovered,
            "fallback.bagOverflowHandled": this._bagOverflowHandled,
            "fallback.permissionHandled": this._permissionHandled,
            "skill.previewCount": this._skillPreviewCount,
            "skill.fireRainLearned": this._skills.some((skill) => skill.skillId === "skill_fire_rain" && skill.learned),
            "skill.class": this._skillClass,
            "skill.planSaved": this._skillPlanSaved,
            "map.current": this._currentMap,
            "map.preloaded": this._preloadedMaps.has("map_frozen_gorge"),
            "map.bossTracked": this._bossTracked,
            "map.dropsFiltered": this._dropsFiltered,
            "map.autoBattle": this._autoBattle,
            "dungeon.tickets": this._dungeonTickets,
            "dungeon.active": this._dungeonActive,
            "dungeon.runs": this._dungeonRuns,
            "dungeon.reminder": this._dungeonReminder,
            "dungeon.conditionsViewed": this._dungeonConditionsViewed,
            "dungeon.rewardPreview": this._dungeonRewardPreview,
            "guild.contribution": this._guildContribution,
            "guild.membersOpen": this._guildMembersOpen,
            "guild.targetTracked": this._guildTargetTracked,
            "guild.exchangePending": this._guildExchangePending,
            "guild.checkedIn": this._guildCheckedIn,
            "guild.chatOpen": this._guildChatOpen,
            "shop.lingshi": this._shopLingshi,
            "shop.orderStatus": this.shopOrderStatusLabel(),
            "shop.monthlyViewed": this._shopMonthlyViewed,
            "shop.growthFundActive": this._shopGrowthFundActive,
            "shop.paymentLedger": this._shopPaymentLedger,
            "shop.reconcileChecked": this._shopReconcileChecked,
            "smith.completed": this._smithCompleted,
            "smith.materialTracked": this._smithMaterialTracked,
            "smith.accepted": this._smithAccepted,
            "smith.ordersRefreshed": this._smithOrdersRefreshed,
            "smith.filter": this._smithFilter,
            "tide.active": this._tideActive,
            "tide.wave": this._tideWave,
            "tide.weaknessOpen": this._tideWeaknessOpen,
            "tide.rewardPreview": this._tideRewardPreview,
            "tide.teamRecommended": this._tideTeamRecommended,
            "tide.clearCount": this._tideClearCount,
        };
    }

    featureStateSummary(pageKey: string): string {
        switch (pageKey) {
            case "equipment":
                return `power ${this._combatPower} / armor ${this.isArmorEquipped() ? "equipped" : "bag"}`;
            case "inventory":
                return `oil ${this.itemCount("item_blessing_oil")} / pet ${this._activePetName} / filter ${this._inventoryFilter}`;
            case "skill":
                return `class ${this._skillClass} / fire rain ${this.isFireRainLearned() ? "learned" : "locked"} / plan ${this._skillPlanSaved ? "saved" : "draft"}`;
            case "map":
                return `map ${this._currentMap} / auto ${this._autoBattle ? "on" : "off"} / drops ${this._dropsFiltered ? "filtered" : "all"}`;
            case "dungeon":
                return `tickets ${this._dungeonTickets} / runs ${this._dungeonRuns} / active ${this._dungeonActive ? "yes" : "no"}`;
            case "guild":
                return `contribution ${this._guildContribution} / chat ${this._guildChatOpen ? "open" : "closed"} / check-in ${this._guildCheckedIn ? "done" : "ready"}`;
            case "shop":
                return `lingshi ${this._shopLingshi} / order ${this.shopOrderStatusLabel()} / ledger ${this._shopPaymentLedger}`;
            case "smith":
                return `delivered ${this._smithCompleted} / refreshed ${this._smithOrdersRefreshed} / filter ${this._smithFilter}`;
            case "tide":
                return `wave ${this._tideWave} / clear ${this._tideClearCount} / team ${this._tideTeamRecommended ? "ready" : "unset"}`;
            default:
                return "state updated";
        }
    }

    applyEffect(effect: string): string {
        switch (effect) {
            case "equipment.detail": return this.equipDetail();
            case "equipment.equipArmor": return this.equipArmor();
            case "equipment.inherit": return this.equipInherit();
            case "equipment.recommend": return this.equipRecommend();
            case "equipment.sort": return this.equipSort();
            case "refine.confirm": return this.refineConfirm();
            case "refine.result": return this.refineResult();
            case "inherit.confirm": return this.equipInherit();
            case "decompose.confirm": return this.decomposeConfirm();
            case "inventory.useOil": return this.useOil();
            case "inventory.source": return this.invSource();
            case "inventory.hatch": return this.hatchPet();
            case "inventory.batchSort": return this.batchSort();
            case "inventory.filterMaterial": return this.filterMaterial();
            case "mail.claim": return this.mailClaim();
            case "trade.confirm": return this.tradeConfirm();
            case "fallback.weakNetwork": return this.weakNetworkRetry();
            case "fallback.bagOverflow": return this.bagOverflowFallback();
            case "fallback.permission": return this.permissionFallback();
            case "skill.preview": return this.skillPreview();
            case "skill.learnFireRain": return this.learnFireRain();
            case "skill.switchClass": return this.switchClass();
            case "skill.savePlan": return this.savePlan();
            case "skill.reset": return this.resetSkills();
            case "map.enter": return this.mapEnter();
            case "map.preload": return this.mapPreload();
            case "map.trackBoss": return this.trackBoss();
            case "map.switch": return this.mapSwitch();
            case "map.filterDrops": return this.filterDrops();
            case "dungeon.enterItem": return this.dungeonEnter();
            case "dungeon.reminder": return this.dungeonReminder();
            case "dungeon.conditions": return this.dungeonConditions();
            case "dungeon.start": return this.dungeonStart();
            case "dungeon.rewards": return this.dungeonRewards();
            case "guild.members": return this.guildMembersAction();
            case "guild.trackTarget": return this.guildTrackTarget();
            case "guild.exchange": return this.guildExchange();
            case "guild.checkIn": return this.guildCheckIn();
            case "guild.chat": return this.guildChat();
            case "shop.buy": return this.shopBuy();
            case "shop.viewMonthly": return this.shopViewMonthly();
            case "shop.activateFund": return this.shopActivateFund();
            case "shop.pay": return this.shopPay();
            case "shop.reconcile": return this.shopReconcile();
            case "smith.deliver": return this.smithDeliver();
            case "smith.trackMaterial": return this.smithTrackMaterial();
            case "smith.accept": return this.smithAccept();
            case "smith.refresh": return this.smithRefresh();
            case "smith.filter": return this.smithFilter();
            case "tide.startWave": return this.tideStartWave();
            case "tide.weakness": return this.tideWeakness();
            case "tide.rewards": return this.tideRewards();
            case "tide.startTrial": return this.tideStartTrial();
            case "tide.team": return this.tideTeam();
            default: return "unknown action";
        }
    }

    getBattleLogText(): string {
        return this._battleLog.length > 0 ? this._battleLog.slice(-3).join("\n") : "No battle log";
    }

    getTopBarState() {
        return {
            playerName: this._playerName,
            level: this._playerLevel,
            combatPower: this._combatPower,
            lingshi: this._shopLingshi,
            qiPercent: this._qiPercent,
        };
    }

    getMapBarState() {
        return {
            currentMap: this._currentMap,
            bossStatus: this._bossTracked ? "Boss tracked" : "Boss idle",
        };
    }

    getForgeCardState() {
        return {
            todayLayers: this._todayLayers > 0 ? String(this._todayLayers) : "--",
            todayDrops: `${this._todayDrops} items`,
            maxCombo: this._maxCombo > 0 ? String(this._maxCombo) : "--",
        };
    }

    private equipDetail(): string {
        this._equipmentDetailOpen = true;
        const sword = this._equipment.find((item) => item.equipId === "equip_sword_001");
        return sword ? `${sword.name}: ${sword.stats}, refine +${sword.refineLevel}` : "equipment detail opened";
    }

    private equipArmor(): string {
        const armor = this._equipment.find((item) => item.equipId === "equip_armor_001");
        if (armor) armor.equipped = true;
        this.recalcCombatPower();
        this.addBattleLog(`Equipped ${armor?.name ?? "armor"}`);
        return `armor equipped, power ${this._combatPower}`;
    }

    private equipInherit(): string {
        this._inheritConfirmed = true;
        return "inheritance protection confirmed";
    }

    private equipRecommend(): string {
        this._recommendApplied = true;
        const armor = this._equipment.find((item) => item.equipId === "equip_armor_001");
        if (armor && !armor.equipped) armor.equipped = true;
        this.recalcCombatPower();
        this.addBattleLog("Recommended equipment applied");
        return `recommended replacement applied, power ${this._combatPower}`;
    }

    private equipSort(): string {
        this._equipmentSorted = true;
        this._equipment.sort((a, b) => b.battleScore - a.battleScore);
        return "equipment sorted by score";
    }

    private refineConfirm(): string {
        this._refineConfirmed = true;
        return "refine cost and risk confirmed";
    }

    private refineResult(): string {
        this._refineConfirmed = true;
        this._refineResult = "success";
        const sword = this._equipment.find((item) => item.equipId === "equip_sword_001");
        if (sword) {
            sword.refineLevel += 1;
            sword.battleScore += 36;
        }
        const stone = this._inventory.find((item) => item.itemId === "item_refine_stone");
        if (stone) stone.count = Math.max(0, stone.count - 2);
        this.recalcCombatPower();
        this.addBattleLog("Refine success result written");
        return `refine success, power ${this._combatPower}`;
    }

    private decomposeConfirm(): string {
        this._decomposeConfirmed = true;
        const chest = this._inventory.find((item) => item.itemId === "item_treasure_chest");
        if (chest) chest.count = Math.max(0, chest.count - 1);
        this._shopLingshi += 18;
        this.addBattleLog("Batch decompose confirmed");
        return `decompose confirmed, lingshi ${this._shopLingshi}`;
    }

    private useOil(): string {
        const oil = this._inventory.find((item) => item.itemId === "item_blessing_oil");
        if (oil) oil.count = Math.max(0, oil.count - 1);
        this.addBattleLog(`Blessing oil used, left ${oil?.count ?? 0}`);
        return `blessing oil used, left ${oil?.count ?? 0}`;
    }

    private invSource(): string {
        this._sourceTarget = "forge/dungeon";
        return "source tracking opened";
    }

    private hatchPet(): string {
        if (this._petEggs > 0) {
            this._petEggs -= 1;
            const egg = this._inventory.find((item) => item.itemId === "item_pet_egg");
            if (egg) egg.count = Math.max(0, egg.count - 1);
            this._activePetName = "Black Crystal Beast";
            this.recalcCombatPower();
            this.addBattleLog("Pet egg hatched");
        }
        return `pet active: ${this._activePetName}`;
    }

    private batchSort(): string {
        this._inventorySorted = true;
        const typeOrder: Record<string, number> = { consumable: 1, material: 2, pet_egg: 3, chest: 4 };
        this._inventory.sort((a, b) => (typeOrder[a.type] ?? 9) - (typeOrder[b.type] ?? 9));
        return "inventory batch sorted";
    }

    private filterMaterial(): string {
        this._inventoryFilter = "material";
        return "inventory material filter applied";
    }

    private mailClaim(): string {
        this._mailClaimed = true;
        this._shopLingshi += 40;
        this.addBattleLog("Mail attachment claimed");
        return `mail claimed, lingshi ${this._shopLingshi}`;
    }

    private tradeConfirm(): string {
        this._tradeConfirmed = true;
        this._shopLingshi = Math.max(0, this._shopLingshi - 20);
        this.addBattleLog("Trade purchase confirmed");
        return `trade confirmed, lingshi ${this._shopLingshi}`;
    }

    private weakNetworkRetry(): string {
        this._weakNetworkRecovered = true;
        return "weak network retry succeeded";
    }

    private bagOverflowFallback(): string {
        this._bagOverflowHandled = true;
        this._mailClaimed = true;
        this.addBattleLog("Overflow reward routed to mail");
        return "bag overflow routed to mail";
    }

    private permissionFallback(): string {
        this._permissionHandled = true;
        return "permission fallback acknowledged";
    }

    private skillPreview(): string {
        this._skillPreviewCount += 1;
        this.addBattleLog("Skill preview simulated");
        return "skill preview generated";
    }

    private learnFireRain(): string {
        const skill = this._skills.find((item) => item.skillId === "skill_fire_rain");
        if (skill) {
            skill.learned = true;
            skill.level = Math.max(skill.level, 1);
        }
        this.addBattleLog("Fire Rain learned");
        return "fire rain learned";
    }

    private switchClass(): string {
        this._skillClass = this._skillClass === "sword" ? "archer" : "sword";
        return `class switched to ${this._skillClass}`;
    }

    private savePlan(): string {
        this._skillPlanSaved = true;
        return "skill plan saved";
    }

    private resetSkills(): string {
        this._skillClass = "sword";
        this._skillPlanSaved = false;
        return "skill plan reset";
    }

    private mapEnter(): string {
        this._currentMap = "Brave Forest";
        this._autoBattle = true;
        this._todayLayers = Math.max(1, this._todayLayers);
        this.addBattleLog("Entered Brave Forest");
        return "map entered and auto battle started";
    }

    private mapPreload(): string {
        this._preloadedMaps.add("map_frozen_gorge");
        return "Frozen Gorge preloaded";
    }

    private trackBoss(): string {
        this._bossTracked = true;
        return "boss tracking enabled";
    }

    private mapSwitch(): string {
        this._currentMap = this._preloadedMaps.has("map_frozen_gorge") ? "Frozen Gorge" : "Demon Rift";
        this._autoBattle = true;
        this.addBattleLog(`Switched map to ${this._currentMap}`);
        return `map switched to ${this._currentMap}`;
    }

    private filterDrops(): string {
        this._dropsFiltered = true;
        return "drop filter applied";
    }

    private dungeonEnter(): string {
        this._dungeonActive = true;
        this.addBattleLog("Dungeon entered");
        return "dungeon entered";
    }

    private dungeonReminder(): string {
        this._dungeonReminder = true;
        return "dungeon reminder set";
    }

    private dungeonConditions(): string {
        this._dungeonConditionsViewed = true;
        return "dungeon conditions viewed";
    }

    private dungeonStart(): string {
        if (this._dungeonTickets > 0) {
            this._dungeonTickets -= 1;
            this._dungeonRuns += 1;
            this._dungeonActive = true;
            this._todayDrops += 2;
            this._shopLingshi += 25;
            this.addBattleLog("Dungeon completed, rewards granted");
        }
        return `dungeon run started, tickets ${this._dungeonTickets}`;
    }

    private dungeonRewards(): string {
        this._dungeonRewardPreview = true;
        return "dungeon reward preview opened";
    }

    private guildMembersAction(): string {
        this._guildMembersOpen = true;
        return "guild member list opened";
    }

    private guildTrackTarget(): string {
        this._guildTargetTracked = true;
        return "guild target tracked";
    }

    private guildExchange(): string {
        this._guildExchangePending = true;
        this._guildContribution = Math.max(0, this._guildContribution - 50);
        this.addBattleLog("Guild exchange confirmed");
        return "guild exchange confirmed";
    }

    private guildCheckIn(): string {
        if (!this._guildCheckedIn) {
            this._guildCheckedIn = true;
            this._guildContribution += 120;
            this.addBattleLog("Guild check-in completed");
        }
        return `guild check-in complete, contribution ${this._guildContribution}`;
    }

    private guildChat(): string {
        this._guildChatOpen = true;
        return "guild chat opened";
    }

    private shopBuy(): string {
        if (this._shopOrderStatus === "none") {
            this._shopOrderStatus = "created";
            this._currentOrderId = `order_${Date.now()}`;
        }
        return `order ${this._currentOrderId || "existing"}: ${this.shopOrderStatusLabel()}`;
    }

    private shopViewMonthly(): string {
        this._shopMonthlyViewed = true;
        return "monthly card detail opened";
    }

    private shopActivateFund(): string {
        this._shopGrowthFundActive = true;
        return "growth fund activated";
    }

    private shopPay(): string {
        if (this._shopOrderStatus !== "delivered") {
            this._shopOrderStatus = "delivered";
            this._shopPaymentLedger += 1;
            this._shopLingshi += 100;
            this.addBattleLog("Sandbox payment delivered");
        }
        return `payment delivered, lingshi ${this._shopLingshi}`;
    }

    private shopReconcile(): string {
        this._shopReconcileChecked = true;
        return `reconcile done: ${this.shopOrderStatusLabel()}`;
    }

    private smithDeliver(): string {
        const order = this._smithOrders.find((item) => item.canDeliver);
        if (order) {
            order.canDeliver = false;
            this._smithCompleted += 1;
            if (order.reward === "lingshi") this._shopLingshi += order.rewardAmount;
            this.addBattleLog(`Smith order delivered: ${order.name}`);
        }
        return `smith delivered ${this._smithCompleted}`;
    }

    private smithTrackMaterial(): string {
        this._smithMaterialTracked = true;
        return "smith material tracking enabled";
    }

    private smithAccept(): string {
        this._smithAccepted = true;
        const guildOrder = this._smithOrders.find((item) => item.type === "guild");
        if (guildOrder) guildOrder.canDeliver = true;
        return "guild commission accepted";
    }

    private smithRefresh(): string {
        this._smithOrdersRefreshed += 1;
        this._smithOrders = [
            { id: `smith_${Date.now()}_1`, name: "Fresh Guard Order", reward: "lingshi", rewardAmount: 120, canDeliver: true, type: "normal" },
            { id: `smith_${Date.now()}_2`, name: "Fresh Guild Order", reward: "contribution", rewardAmount: 60, canDeliver: false, type: "guild" },
        ];
        return `orders refreshed ${this._smithOrdersRefreshed}`;
    }

    private smithFilter(): string {
        this._smithFilter = "ready";
        return "smith ready-order filter applied";
    }

    private tideStartWave(): string {
        this._tideActive = true;
        this._tideWave = Math.max(1, this._tideWave);
        this.addBattleLog(`Tide wave ${this._tideWave} started`);
        return "tide wave started";
    }

    private tideWeakness(): string {
        this._tideWeaknessOpen = true;
        return "tide weakness panel opened";
    }

    private tideRewards(): string {
        this._tideRewardPreview = true;
        return "tide reward preview opened";
    }

    private tideStartTrial(): string {
        this._tideActive = true;
        this._tideWave += 1;
        this._tideClearCount += 1;
        this._todayDrops += 2;
        this._shopLingshi += 15;
        this._maxCombo = Math.max(this._maxCombo, 12 + this._tideWave);
        this.addBattleLog(`Tide trial advanced to wave ${this._tideWave}`);
        return `tide trial advanced, clear ${this._tideClearCount}`;
    }

    private tideTeam(): string {
        this._tideTeamRecommended = true;
        return "tide team recommendation applied";
    }

    private recalcCombatPower() {
        const equipPower = this._equipment
            .filter((item) => item.equipped)
            .reduce((sum, item) => sum + item.battleScore, 0);
        const petPower = this._activePetName === "none" ? 0 : 50;
        this._combatPower = this._basePower + equipPower + petPower;
    }

    private itemCount(itemId: string): number {
        return this._inventory.find((item) => item.itemId === itemId)?.count ?? 0;
    }

    private isArmorEquipped(): boolean {
        return this._equipment.some((item) => item.equipId === "equip_armor_001" && item.equipped);
    }

    private isFireRainLearned(): boolean {
        return this._skills.some((skill) => skill.skillId === "skill_fire_rain" && skill.learned);
    }

    private shopOrderStatusLabel(): string {
        const labels: Record<PaymentOrderStatus, string> = {
            none: "none",
            created: "created",
            paid: "paid",
            delivered: "delivered",
            risk_hold: "risk_hold",
        };
        return labels[this._shopOrderStatus];
    }

    private addBattleLog(message: string) {
        this._battleLog.push(message);
        if (this._battleLog.length > 20) this._battleLog.shift();
    }
}
