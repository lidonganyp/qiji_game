const A = '../../../client/assets/resources/art/generated';

const assets = {
  forgeIcon: `${A}/icons/icon_forge.png`,
  bossIcon: `${A}/icons/icon_world_boss.png`,
  tideIcon: `${A}/icons/icon_tide_trial.png`,
  smithIcon: `${A}/icons/icon_smith_order.png`,
  critIcon: `${A}/icons/icon_build_crit.png`,
  fireIcon: `${A}/icons/icon_build_fire_rain.png`,
  leechIcon: `${A}/icons/icon_build_leech.png`,
  counterIcon: `${A}/icons/icon_build_counter.png`,
  legendaryIcon: `${A}/icons/icon_legendary_drop.png`,
  worldTreeIcon: `${A}/icons/icon_world_tree.png`,
  weapon: `${A}/items/item_orange_weapon.png`,
  armor: `${A}/items/item_orange_armor.png`,
  refineStone: `${A}/items/item_refine_stone.png`,
  spiritStone: `${A}/items/item_spirit_stone.png`,
  jade: `${A}/items/item_jade_premium.png`,
  skillIcon: `${A}/skills/skill_sword_combo.png`,
  inheritStone: `${A}/items/item_inherit_stone.png`,
  blessingOil: `${A}/items/item_blessing_oil.png`,
  chest: `${A}/items/item_treasure_chest.png`,
  wing: `${A}/items/item_wing_shard.png`,
  petEgg: `${A}/items/item_pet_egg.png`,
  sword: `${A}/characters/character_sword_cultivator.png`,
  mage: `${A}/characters/character_mage_cultivator.png`,
  archer: `${A}/characters/character_archer_cultivator.png`,
  demonSword: `${A}/characters/character_demon_sword.png`,
  frozenMap: `${A}/maps/map_frozen_gorge.webp`,
  forestMap: `${A}/maps/map_brave_forest.webp`,
  demonMap: `${A}/maps/map_demon_rift.webp`,
  sandMap: `${A}/maps/map_death_sandsea.webp`,
  skyMap: `${A}/maps/map_sky_temple.webp`,
  seaMap: `${A}/maps/map_deepsea_ruins.webp`,
  forgeKeyart: `${A}/keyart/keyart_forge_loot_16x9.webp`,
  buildKeyart: `${A}/keyart/keyart_equipment_build_16x9.webp`,
  tradeKeyart: `${A}/keyart/keyart_equipment_trade_16x9.webp`,
  tideKeyart: `${A}/keyart/keyart_tide_trial_16x9.webp`,
  smithKeyart: `${A}/keyart/keyart_smith_order_16x9.webp`,
  guildKeyart: `${A}/keyart/keyart_guild_season_16x9.webp`,
  frostBoss: `${A}/bosses/boss_frost_golem.webp`,
  dragonBoss: `${A}/bosses/boss_golden_dragon.webp`,
  riftBoss: `${A}/bosses/boss_rift_lord.webp`,
  blacksmith: `${A}/npc/npc_blacksmith.png`,
  merchant: `${A}/npc/npc_merchant.png`,
  guildSteward: `${A}/npc/npc_guild_steward.png`,
  warehouse: `${A}/npc/npc_warehouse_keeper.png`,
  firstCharge: `${A}/store/store_first_charge_card.png`,
  monthly: `${A}/store/store_monthly_card.png`,
  battlePass: `${A}/store/store_battle_pass_card.png`,
  fund: `${A}/store/store_growth_fund_card.png`,
};

function img(src, alt, className = '') {
  return `<img class="${className}" src="${src}" alt="${alt}" loading="lazy" />`;
}

function hero(image, title, subtitle, options = {}) {
  const className = options.compact ? 'screen-hero compact' : options.tall ? 'screen-hero tall' : 'screen-hero';
  return `
    <header class="${className}" style="--hero-img:url('${image}')">
      <div class="top-bar">
        <div class="role-line">
          <span class="role-name">玄铁客</span>
          <span class="stat-pill">Lv.150</span>
          <span class="stat-pill">战力 18.2万</span>
        </div>
        <div class="currency-stack">
          <span class="mini-pill">灵石 12.8万</span>
          <span class="mini-pill">仙玉 680+</span>
        </div>
      </div>
      <div class="hero-copy">
        <h2>${title}</h2>
        <p>${subtitle}</p>
      </div>
    </header>
  `;
}

function bottomNav(active) {
  const items = [
    ['equipment', '装备', assets.weapon],
    ['bag', '背包', assets.chest],
    ['skill', '技能', assets.skillIcon],
    ['map', '地图', assets.worldTreeIcon],
    ['dungeon', '副本', assets.bossIcon],
    ['social', '社交', assets.smithIcon],
    ['shop', '商城', assets.jade],
  ];
  return `<nav class="bottom-nav">${items
    .map(([screen, label, icon]) => `<button class="nav-button ${active === screen ? 'is-active' : ''}" type="button" data-screen="${screen}">${img(icon, label)}<span>${label}</span></button>`)
    .join('')}</nav>`;
}

function screenShell(body, nav = 'home', extraClass = '') {
  return `<article class="screen ${extraClass}">${body}${bottomNav(nav)}</article>`;
}

function featureGrid(items) {
  return `<div class="feature-grid">${items
    .map(([screen, label, meta]) => `<button class="feature-button" type="button" data-screen="${screen}"><strong>${label}</strong><span>${meta}</span></button>`)
    .join('')}</div>`;
}

function statusSteps(items) {
  return `<div class="status-steps">${items.map((item, index) => `<div><b>${index + 1}</b><span>${item}</span></div>`).join('')}</div>`;
}

function detailRows(items) {
  return `<div class="detail-list">${items.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>`;
}

function prototypeScreen({ id, title, priority, summary, flow, states, image = assets.forgeKeyart, nav = 'home', primary, secondary = [], rows = [] }) {
  return {
    id,
    title,
    priority,
    summary,
    flow,
    states,
    html: () => screenShell(`
      ${hero(image, title, summary, { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="section-head"><h3>当前流程</h3><span>${priority}</span></div>
          ${statusSteps(flow)}
        </div>
        ${rows.length ? `<div class="section-panel">${detailRows(rows)}</div>` : ''}
        ${primary ? `<button class="primary-button" type="button" data-screen="${primary[0]}">${primary[1]}</button>` : ''}
        ${secondary.length ? `<div class="section-panel"><div class="section-head"><h3>相关入口</h3><span>继续流程</span></div>${featureGrid(secondary)}</div>` : ''}
      </section>
    `, nav),
  };
}

function actionLinks(actions) {
  return `<div class="action-row">${actions
    .map(([screen, label, style = 'ghost']) => `<button class="${style === 'primary' ? 'primary-button' : 'ghost-button'}" type="button" data-screen="${screen}">${label}</button>`)
    .join('')}</div>`;
}

function richRows(rows) {
  return `<div class="detail-list rich-list">${rows.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>`;
}

function timelineList(items) {
  return `<ol class="timeline-list">${items.map((item) => `<li>${item}</li>`).join('')}</ol>`;
}

function inferExtraKind(key, nav) {
  if (key.startsWith('admin')) return 'admin';
  if (key.startsWith('trade')) return 'trade';
  if (key.includes('maintenance') || key.includes('version') || key.includes('Limit') || key.includes('NoPermission')) return 'notice';
  if (key.includes('Form') || key.includes('Check') || key.includes('Confirm') || key.includes('Mfa') || key.includes('Create')) return 'form';
  if (key.includes('Reward') || key.includes('Result') || key.includes('Claim') || key.includes('Success')) return 'reward';
  if (key.startsWith('forge')) return 'forge';
  if (key.includes('equipment') || key.includes('refine') || key.includes('inherit') || key.includes('decompose') || key.includes('gem') || key.includes('skill') || key.includes('rebirth') || key.includes('outfit') || key.includes('title') || key.includes('qi')) return 'growth';
  if (key.includes('mail')) return 'mail';
  if (key.includes('friend') || key.includes('guild') || key.includes('rank') || key.includes('season') || key.includes('Chat')) return 'social';
  if (key.includes('dungeon') || key.includes('boss') || key.includes('tide') || key.includes('smith')) return 'battle';
  if (key.includes('warehouse')) return 'storage';
  if (key.includes('daily') || key.includes('signIn') || key.includes('battlePass') || key.includes('achievement') || key.includes('offline')) return 'task';
  if (nav === 'shop') return 'commerce';
  return 'default';
}

function extraActions(key, back) {
  const actions = {
    maintenance: [['login', '稍后重试', 'primary'], ['versionUpdate', '查看更新']],
    versionUpdate: [['login', '更新完成', 'primary'], ['maintenance', '维护公告']],
    realNameForm: [['minorLimit', '提交实名', 'primary'], ['createRole', '返回创建']],
    minorLimit: [['home', '我知道了', 'primary'], ['realNameForm', '修改实名']],
    nameCheck: [['guide', '创建并进入', 'primary'], ['createRole', '重新输入']],
    guideReward: [['home', '领取奖励', 'primary'], ['mail', '背包满转邮件']],
    forgeEntryCheck: [['forgeWeakNetwork', '模拟弱网', 'primary'], ['forge', '返回熔炉']],
    forgeWeakNetwork: [['forgeRunResult', '查询结算', 'primary'], ['forgeEntryCheck', '重新进入']],
    forgeRunResult: [['forgeTempLoot', '查看掉落', 'primary'], ['choice', '查看构筑']],
    forgeTempLoot: [['warehouseTempStorage', '转入仓库', 'primary'], ['mail', '转邮件']],
    forgeBuildHistory: [['choice', '复用构筑', 'primary'], ['forgeSharePreview', '分享预览']],
    forgeSharePreview: [['share', '生成分享卡', 'primary'], ['forgeBuildHistory', '返回历史']],
    equipmentCompare: [['equipDetail', '替换装备', 'primary'], ['equipmentLock', '查看锁定']],
    equipmentLock: [['equipment', '返回装备', 'primary'], ['warehouse', '存入仓库']],
    refineConfirm: [['refineResult', '确认淬炼', 'primary'], ['refine', '取消']],
    refineResult: [['equipment', '查看装备', 'primary'], ['refineConfirm', '继续淬炼']],
    inheritSelect: [['inheritConfirm', '下一步', 'primary'], ['inherit', '返回继承']],
    inheritConfirm: [['equipment', '完成继承', 'primary'], ['inheritSelect', '重选装备']],
    decomposeBatch: [['decomposeConfirm', '批量分解', 'primary'], ['bag', '返回背包']],
    decomposeConfirm: [['bag', '确认分解', 'primary'], ['decomposeBatch', '重新选择']],
    warehouseExpand: [['warehouse', '确认扩容', 'primary'], ['payment', '购买仙玉']],
    warehouseTempStorage: [['warehouse', '入库完成', 'primary'], ['forgeTempLoot', '返回临时区']],
    skillDetail: [['skillUpgradeConfirm', '升级技能', 'primary'], ['skill', '返回技能']],
    skillUpgradeConfirm: [['skill', '确认升级', 'primary'], ['skillDetail', '查看详情']],
    rebirthConfirm: [['rebirthResult', '开始渡劫', 'primary'], ['rebirth', '返回转生']],
    rebirthResult: [['equipment', '查看属性', 'primary'], ['rebirthConfirm', '再次渡劫']],
    gemSelect: [['element', '镶嵌宝石', 'primary'], ['gemMerge', '去合成']],
    gemMerge: [['gemSelect', '合成并选择', 'primary'], ['element', '返回元素']],
    qiRecovery: [['element', '返回元素', 'primary'], ['vip', '查看月卡加成']],
    outfitWardrobe: [['titleSelect', '切换称号', 'primary'], ['vip', '返回VIP']],
    titleSelect: [['outfitWardrobe', '查看时装', 'primary'], ['vip', '返回VIP']],
    dungeonSelect: [['dungeonStrategy', '选择策略', 'primary'], ['dungeon', '返回副本']],
    dungeonStrategy: [['dungeonRun', '进入战斗', 'primary'], ['dungeonSelect', '重选副本']],
    bossRank: [['bossReward', '查看奖励', 'primary'], ['boss', '返回BOSS']],
    bossReward: [['mail', '奖励邮件', 'primary'], ['bossRank', '返回排行']],
    tideLoading: [['tideSkillChoice', '加载完成', 'primary'], ['tide', '返回魔潮']],
    tideSkillChoice: [['tide', '继续试炼', 'primary'], ['tideLoading', '资源加载']],
    smithOrderDetail: [['smithDeliverConfirm', '交付订单', 'primary'], ['smith', '返回铁匠铺']],
    smithDeliverConfirm: [['smith', '确认交付', 'primary'], ['smithOrderDetail', '查看详情']],
    dailyTaskDetail: [['boss', '前往完成', 'primary'], ['daily', '返回日常']],
    signInCalendar: [['daily', '签到领取', 'primary'], ['battlePassRewards', '查看战令']],
    battlePassRewards: [['daily', '领取奖励', 'primary'], ['payment', '解锁高级']],
    achievementDetail: [['share', '分享成就', 'primary'], ['daily', '返回成就']],
    offlineConfirm: [['home', '领取收益', 'primary'], ['mail', '背包满转邮件']],
    mailDetail: [['mail', '领取附件', 'primary'], ['mailBatchClaim', '批量领取']],
    mailBatchClaim: [['mail', '完成领取', 'primary'], ['mailExpired', '过期记录']],
    mailExpired: [['mail', '返回邮件', 'primary'], ['settings', '联系客服']],
    friendSearch: [['friendRequest', '发送申请', 'primary'], ['friends', '返回好友']],
    friendRequest: [['privateChat', '同意并私聊', 'primary'], ['friends', '返回好友']],
    privateChat: [['friends', '返回好友', 'primary'], ['friendRequest', '查看申请']],
    guildApply: [['guild', '提交申请', 'primary'], ['guildMemberManage', '成员管理']],
    guildShop: [['guild', '兑换完成', 'primary'], ['payment', '补充资源']],
    guildMemberManage: [['guild', '保存调整', 'primary'], ['guildApply', '审批申请']],
    rankDetail: [['privateChat', '私聊玩家', 'primary'], ['rank', '返回排行']],
    seasonSnapshot: [['rank', '查看排行', 'primary'], ['battlePassRewards', '赛季战令']],
    tradeSearch: [['tradeFilter', '高级筛选', 'primary'], ['tradeItemDetail', '查看商品']],
    tradeFilter: [['tradeItemDetail', '应用筛选', 'primary'], ['tradeSearch', '返回搜索']],
    tradeItemDetail: [['tradeConfirm', '购买确认', 'primary'], ['tradeTaxDetail', '税费明细']],
    tradeMyListings: [['tradeListItem', '继续上架', 'primary'], ['tradeListingExpired', '过期下架']],
    tradeListItem: [['tradePriceReference', '设置价格', 'primary'], ['tradeMyListings', '我的寄售']],
    tradePriceReference: [['tradeListingConfirm', '确认价格', 'primary'], ['tradeFilter', '参考市场']],
    tradeListingConfirm: [['tradeListingSuccess', '确认上架', 'primary'], ['tradePriceReference', '修改价格']],
    tradeListingSuccess: [['tradeMyListings', '查看寄售', 'primary'], ['trade', '返回交易行']],
    tradeListingExpired: [['tradeSellerMail', '查看邮件', 'primary'], ['tradeMyListings', '返回寄售']],
    tradeRiskHold: [['tradeMyListings', '查看冻结', 'primary'], ['settings', '申诉']],
    tradeSellerMail: [['mail', '打开邮件', 'primary'], ['tradeHistory', '成交记录']],
    tradeHistory: [['tradeTaxDetail', '查看税费', 'primary'], ['trade', '返回交易行']],
    tradeTaxDetail: [['tradeHistory', '返回记录', 'primary'], ['adminAssetLedger', '资产流水']],
    vipBenefitDetail: [['monthlyClaim', '领取权益', 'primary'], ['vip', '返回VIP']],
    monthlyClaim: [['vip', '领取完成', 'primary'], ['offlineConfirm', '离线加成']],
    adminMfa: [['admin', '校验通过', 'primary'], ['adminNoPermission', '权限异常']],
    adminNoPermission: [['adminLogin', '返回登录', 'primary'], ['adminAudit', '查看审计']],
    adminConfigDiff: [['adminConfigSimulation', '运行仿真', 'primary'], ['adminConfig', '返回配置']],
    adminConfigSimulation: [['adminConfigRollback', '回滚预案', 'primary'], ['adminConfig', '发布配置']],
    adminConfigRollback: [['adminConfig', '确认回滚', 'primary'], ['adminAuditDetail', '审计详情']],
    adminOrderDetail: [['adminManualReissue', '手动补单', 'primary'], ['adminPayment', '返回订单']],
    adminManualReissue: [['adminPayment', '补单完成', 'primary'], ['adminAssetLedger', '资产流水']],
    adminTicketDetail: [['adminGmApproval', '生成GM审批', 'primary'], ['adminCs', '返回工单']],
    adminGmApproval: [['adminGm', '审批通过', 'primary'], ['adminAssetLedger', '资产流水']],
    adminAssetLedger: [['adminGm', '返回GM', 'primary'], ['adminAuditDetail', '审计详情']],
    adminEventCreate: [['adminAbReport', '创建实验', 'primary'], ['adminActivity', '返回活动']],
    adminAbReport: [['adminActivity', '查看活动', 'primary'], ['adminRiskDetail', '风险详情']],
    adminRiskDetail: [['adminEconomy', '处置风险', 'primary'], ['adminReportDetail', '举报证据']],
    adminReportDetail: [['adminReport', '处理举报', 'primary'], ['adminAuditDetail', '审计详情']],
    adminAuditDetail: [['adminAudit', '返回审计', 'primary'], ['adminAssetLedger', '资产流水']],
  };
  return actions[key] || [[back, '返回流程', 'primary']];
}

function richExtraScreen({ key, id, title, priority, summary, image, nav, back }) {
  const kind = inferExtraKind(key, nav);
  const rows = [
    ['页面编号', id],
    ['优先级', priority],
    ['入口', back],
  ];
  const samples = {
    notice: `<div class="notice-panel ${key}"><strong>${title}</strong><p>${summary}</p>${richRows([['恢复时间', key === 'maintenance' ? '预计 18:30' : '资源包 32MB'], ['用户动作', '重试 / 更新 / 返回登录']])}</div>`,
    form: `<div class="form-grid ${key}"><label>输入项<span>${key.includes('Name') ? '角色名' : key.includes('Mfa') ? '动态验证码' : '确认信息'}</span></label><label>校验状态<span>服务端校验 + requestId</span></label><label>异常反馈<span>弱网、重复提交、权限不足</span></label></div>${timelineList(['填写或选择必要信息', '展示风险与消耗', '二次确认', '服务端写入状态'])}`,
    reward: `<div class="reward-grid ${key}"><div class="reward-card">${img(assets.chest, '奖励')}<h3>奖励预览</h3><p>货币、材料、装备或邮件兜底。</p></div><div class="reward-card">${img(assets.spiritStone, '流水')}<h3>资产流水</h3><p>领取后写入日志并刷新红点。</p></div></div>`,
    forge: `<div class="forge-console ${key}"><div><b>runId</b><span>forge_20260505_001</span></div><div><b>真气/次数</b><span>86% / 3次</span></div><div><b>兜底</b><span>背包满进入临时掉落区</span></div></div>${timelineList(['创建熔炼', '同步掉落', '进入三选一', '结算并展示结果'])}`,
    growth: `<div class="compare-grid ${key}"><div><h3>当前</h3>${richRows([['战力', '18.2万'], ['锁定', '已校验'], ['属性区', '加算/乘算分区']])}</div><div><h3>操作后</h3>${richRows([['战力变化', '+3200'], ['消耗', '材料 + 货币'], ['结果', '成功/失败均刷新']])}</div></div>`,
    storage: `<div class="storage-board ${key}">${richRows([['容量', '56/100'], ['保护', '锁定物品不可误操作'], ['兜底', '临时区可转仓库或邮件']])}</div>`,
    task: `<div class="calendar-board ${key}">${Array.from({ length: 7 }, (_, i) => `<span class="${i < 4 ? 'done' : ''}">D${i + 1}</span>`).join('')}</div>${timelineList(['查看进度', '领取奖励', '刷新红点', '赛季结束补发'])}`,
    mail: `<div class="mail-detail ${key}"><h3>邮件正文与附件</h3>${richRows([['来源', '支付/交易/BOSS/运营'], ['附件', '可领、过期、撤回'], ['背包满', '保留附件并提示清理']])}</div>`,
    social: key === 'privateChat'
      ? `<div class="chat-thread private-chat"><div class="chat-bubble other">今晚 20:00 行会魔渊集合。</div><div class="chat-bubble mine">收到，我先处理寄售。</div><div class="chat-input">输入私聊内容，敏感词和频控实时校验</div></div>`
      : `<div class="social-panel ${key}">${richRows([['关系状态', '在线 / 申请中 / 已加入'], ['权限', '会长、长老、成员或陌生人'], ['合规', '举报、屏蔽、未成年人限制']])}</div>`,
    battle: `<div class="battle-board ${key}"><div class="meter" style="--value:68%"><span></span></div>${timelineList(['选择目标', '加载资源', '执行战斗策略', '结算奖励并写邮件'])}</div>`,
    trade: `<div class="market-board ${key}"><div class="market-row"><b>炎魂巨剑 +10</b><span>参考价 1800-2200</span><em>锁单中</em></div><div class="market-row"><b>玄铁战甲 +8</b><span>税费 5% + 摊位费</span><em>可上架</em></div></div>${richRows([['风控', '低价/关联账号冻结'], ['背包满', '转邮件'], ['流水', '买卖双方均记录']])}`,
    commerce: `<div class="commerce-board ${key}">${richRows([['权益', 'VIP、月卡、称号、时装'], ['限制', '高阶权益可隐藏/置灰'], ['展示', '角色名、排行、聊天同步刷新']])}</div>`,
    admin: `<div class="admin-workbench ${key}"><div class="ledger-table"><div><b>操作对象</b><span>${title}</span></div><div><b>审批链</b><span>提交 -> 复核 -> 审计</span></div><div><b>风险级别</b><span>${priority}</span></div></div></div>`,
    default: `<div class="section-panel ${key}">${richRows(rows)}</div>`,
  };
  const specificBodies = {
    forgeWeakNetwork: `
      <div class="forge-console forgeWeakNetwork">
        <div><b>requestId</b><span>forge_20260505_001</span></div>
        <div><b>本地反馈</b><span>战斗动画继续，按钮进入排队态</span></div>
        <div><b>最终一致</b><span>恢复后只查询服务端结算，不重复发奖</span></div>
      </div>
      ${timelineList(['检测到 3G/高延迟', '保留熔炉进度与弱网条', '禁用重复领取按钮', '按 requestId 查询最终掉落'])}
    `,
    forgeTempLoot: `
      <div class="forge-console forgeTempLoot">
        <div><b>保留时间</b><span>23:42:10 后按分解预览转邮件</span></div>
        <div><b>容量状态</b><span>背包 120/120，仓库 56/100</span></div>
        <div><b>处理方式</b><span>清理背包、转入仓库或发送邮件</span></div>
      </div>
      <div class="inventory-row">${img(assets.weapon, '临时橙武')}<div><strong class="quality-orange">卓越·玄铁魔刃 +10</strong><span>临时掉落 · 暴击流 2/4 · 战力 +23,800</span></div><button class="minor-button" type="button" data-screen="warehouseTempStorage">入库</button></div>
      <div class="inventory-row">${img(assets.armor, '临时紫甲')}<div><strong class="quality-purple">寒晶战甲 +8</strong><span>临时掉落 · 冰抗 +8% · 可转邮件</span></div><button class="minor-button" type="button" data-screen="mail">邮件</button></div>
    `,
    forgeBuildHistory: `
      <div class="forge-console forgeBuildHistory">
        <div><b>本轮选择</b><span>雷霆回旋 -> 橙装倾向 -> 火雨祝福</span></div>
        <div><b>推荐原因</b><span>当前武器暴击流，寒霜怪物弱雷</span></div>
        <div><b>复用限制</b><span>仅保存推荐链路，不锁定掉落结果</span></div>
      </div>
      ${timelineList(['第 8 层触发三选一', '推荐雷霆回旋并自动兜底', '掉落橙武后生成分享入口', '历史可用于复盘和教学'])}
    `,
    forgeSharePreview: `
      <div class="section-panel light forgeSharePreview">
        <div class="refine-stage">
          ${img(assets.weapon, '分享橙武')}
          <div>
            <h3 class="quality-orange">卓越·玄铁魔刃 +10</h3>
            <p class="subtext">会心率 +5% · 攻击 +1280 · 来源：玄铁熔炉第08层</p>
            <div class="pill-row" style="gap:6px;flex-wrap:wrap"><span class="quality-tag orange">暴击流 2/4</span><span class="quality-tag blue">战力 +23,800</span></div>
          </div>
        </div>
      </div>
      <div class="detail-list">
        <div><span>文案检查</span><strong>长词条自动换行，避免第三方 IP 与夸大收益表述</strong></div>
        <div><span>输出比例</span><strong>900x500 分享卡，移动端预览保持完整边距</strong></div>
        <div><span>发送前</span><strong>展示来源场景、装备名、流派标签和合规提示</strong></div>
      </div>
    `,
  };
  const body = specificBodies[key] || samples[kind] || samples.default;
  return {
    id,
    title,
    priority,
    summary,
    flow: ['进入页面', '校验入口状态', '展示业务数据', '完成操作反馈', '返回上游流程'],
    states: ['默认', '处理中', '成功', '失败', '弱网/权限限制'],
    html: () => screenShell(`
      ${hero(image, title, summary, { compact: true })}
      <section class="content rich-screen rich-${kind}">
        <div class="section-panel light">
          <div class="section-head"><h3>${title}</h3><span>${id}</span></div>
          <p class="subtext">${summary}</p>
        </div>
        ${body}
        ${actionLinks(extraActions(key, back))}
      </section>
    `, nav),
  };
}

const screens = {
  login: {
    id: 'UI-002',
    title: '登录与角色创建',
    priority: 'P0',
    summary: '展示微信登录、协议勾选、实名/防沉迷状态和四职业创建入口，保证合规链路在首屏之前闭环。',
    flow: ['加载版本与配置', '微信登录或游客体验', '协议与隐私确认', '实名/防沉迷状态检查', '创建角色并进入新手引导'],
    states: ['未勾选协议', '登录失败重试', '未实名', '未成年人限制', '职业配置关闭'],
    html: () => `
      <article class="screen" style="--screen-bg:#14100c">
        ${hero(assets.forgeKeyart, '玄铁战纪', '轻量刷宝构筑 · 熔炉爆装 · 装备流派', { tall: true })}
        <section class="content">
          <div class="section-panel light">
            <button class="primary-button" type="button" data-screen="compliance">微信一键登录</button>
            <div class="action-row" style="margin-top:8px">
              <button class="ghost-button" type="button" data-screen="guide">游客体验</button>
              <button class="ghost-button" type="button" data-screen="compliance">实名状态</button>
            </div>
            <p class="small-copy" style="margin:10px 0 0">已阅读并同意用户协议、隐私政策和适龄提示。</p>
          </div>
          <div class="section-panel">
            <div class="section-head"><h3>选择职业</h3><span>创建后可立即进入熔炉</span></div>
            <div class="compact-row">${img(assets.sword, '剑修')}<div><strong>剑修</strong><span>均衡输出，推荐首发体验</span></div><button class="minor-button" type="button" data-screen="createRole">选择</button></div>
            <div class="compact-row">${img(assets.mage, '魔修')}<div><strong>魔修</strong><span>高爆发，魔潮清屏强</span></div><button class="minor-button" type="button" data-screen="createRole">选择</button></div>
            <div class="compact-row">${img(assets.archer, '弓修')}<div><strong>弓修</strong><span>高暴击，装备Build直观</span></div><button class="minor-button" type="button" data-screen="createRole">选择</button></div>
          </div>
        </section>
      </article>
    `,
  },

  home: {
    id: 'UI-005',
    title: '玩家主界面',
    priority: 'P0',
    summary: '首屏突出玄铁熔炉、掉落战报、装备入口、商城入口，并保留世界BOSS倒计时与红点聚合。',
    flow: ['查看等级/战力/真气', '进入玄铁熔炉', '滚动展示掉落战报', '处理装备推荐或红点', '进入副本、社交或商城'],
    states: ['正常', '真气不足', '弱网同步中', '背包满强提醒', '灰度入口关闭'],
    html: () => screenShell(`
      ${hero(assets.frozenMap, '冰封峡谷', '第08层熔炉预热 · BOSS 03:12 后刷新')}
      <section class="content">
        <div class="stat-grid">
          <div class="stat-box"><b>86%</b><span>真气</span></div>
          <div class="stat-box"><b>72%</b><span>修为</span></div>
          <div class="stat-box"><b>2/4</b><span>暴击流</span></div>
        </div>
        <div class="section-panel light">
          <div class="section-head"><h3>玄铁熔炉</h3><span>本轮：雷霆回旋 +1</span></div>
          <button class="primary-button" type="button" data-screen="forge">进入熔炉</button>
          <div class="pill-row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
            <span class="quality-tag orange">橙装概率提升</span>
            <span class="quality-tag blue">三选一待触发</span>
            <span class="quality-tag purple">分享卡可生成</span>
          </div>
        </div>
        <div class="section-panel">
          <div class="section-head"><h3>实时战报</h3><span>全服播报</span></div>
          <ul class="battle-feed">
            <li><span class="dot"></span><span>你击败寒霜巨人，获得 <b class="quality-purple">寒晶护腕</b></span><span>刚刚</span></li>
            <li><span class="dot ruby"></span><span>星河将炎魂巨剑淬炼至 +15</span><span>12秒</span></li>
            <li><span class="dot cyan"></span><span>冰霜巨龙将在 03:12 后出现</span><span>BOSS</span></li>
          </ul>
        </div>
        <div class="section-panel">
          <div class="section-head"><h3>今日入口</h3><span>红点聚合</span></div>
          ${featureGrid([
            ['pageCatalog', '页面清单', '100+页面核对'],
            ['daily', '日常', '签到/战令/成就'],
            ['offline', '离线收益', '8小时收益待领'],
            ['mail', '邮件', '2封附件未领'],
            ['settings', '设置客服', '实名/工单/低特效'],
          ])}
        </div>
      </section>
    `, 'home'),
  },

  forge: {
    id: 'UI-007',
    title: '玄铁熔炉战斗',
    priority: 'P0',
    summary: '高频主循环界面，以短战报、连击、真气和层数进度强化刷宝反馈。',
    flow: ['点击进入熔炉', '服务端创建本轮run', '展示怪物与连击反馈', '触发构筑选择', '完成层数并结算掉落'],
    states: ['战斗中', '阶段BOSS', '真气不足', '弱网本地反馈', '服务端结算失败'],
    html: () => screenShell(`
      ${hero(assets.forgeKeyart, '玄铁熔炉 第08层', '寒霜巨人 HP 42% · 连击 23 · 真气 68%', { compact: true })}
      <section class="content">
        <div class="section-panel">
          <div class="section-head"><h3>战斗进度</h3><span>自动战报</span></div>
          <div class="meter" style="--value:58%"><span></span></div>
          <div class="stat-grid" style="margin-top:10px">
            <div class="stat-box"><b>12,800</b><span>剑气连斩</span></div>
            <div class="stat-box"><b>23</b><span>连击</span></div>
            <div class="stat-box"><b>68%</b><span>真气</span></div>
          </div>
        </div>
        <div class="section-panel light">
          <div class="section-head"><h3>构筑触发</h3><span>8秒内选择</span></div>
          <button class="primary-button" type="button" data-screen="choice">选择熔炉祝福</button>
        </div>
        <div class="section-panel">
          <ul class="battle-feed">
            <li><span class="dot"></span><span>触发雷霆回旋，追加一段追击</span><span>+1</span></li>
            <li><span class="dot cyan"></span><span>寒霜巨人进入破甲状态</span><span>6秒</span></li>
            <li><span class="dot jade"></span><span>掉落预览：紫装权重提升</span><span>Build</span></li>
          </ul>
        </div>
        <div class="action-row">
          <button class="ghost-button" type="button" data-screen="choice">自动推进</button>
          <button class="ghost-button" type="button" data-screen="loot">退出结算</button>
        </div>
      </section>
    `, 'home'),
  },

  choice: {
    id: 'UI-008',
    title: '三选一构筑',
    priority: 'P0',
    summary: '新手前3次默认推荐，倒计时结束后服务端按推荐项补选。',
    flow: ['展示三项祝福', '标出推荐理由', '玩家选择或倒计时', '提交forge_choice', '刷新本轮构筑标签'],
    states: ['推荐项', '倒计时', '超时自动选择', '配置变更', '提交失败'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '选择熔炉祝福', '根据武器、怪物弱点和当前流派推荐', { compact: true })}
      <section class="content">
        <div class="choice-card is-recommended">
          ${img(assets.critIcon, '雷霆回旋')}
          <div><h3>雷霆回旋</h3><p>技能追加1段追击，本轮对冰系怪物收益最高。</p></div>
        </div>
        <div class="choice-card">
          ${img(assets.fireIcon, '祝福火花')}
          <div><h3>祝福火花</h3><p>低阶淬炼返还 +10%，适合新手强化。</p></div>
        </div>
        <div class="choice-card">
          ${img(assets.legendaryIcon, '紫装倾向')}
          <div><h3>紫装倾向</h3><p>本轮紫装权重提升，适合补齐流派部位。</p></div>
        </div>
        <div class="section-panel light">
          <div class="section-head"><h3>自动选择</h3><span>剩余 08 秒</span></div>
          <button class="primary-button" type="button" data-screen="forge">确认推荐项</button>
        </div>
      </section>
    `, 'home'),
  },

  loot: {
    id: 'UI-009',
    title: '掉落结算与分享',
    priority: 'P0',
    summary: '高价值掉落明确展示来源、品质、战力变化和分享入口，背包满时进入临时区或邮件兜底。',
    flow: ['服务端返回结算', '展示装备和材料', '判断背包容量', '装备对比或全部领取', '生成分享卡'],
    states: ['普通掉落', '高价值掉落', '背包满', '领取失败', '分享生成失败'],
    html: () => screenShell(`
      ${hero(assets.forgeKeyart, '本轮结算', '第08层通关 · 用时 01:42 · 战力 +18,600', { compact: true })}
      <section class="content">
        <div class="reward-grid">
          <div class="reward-card">${img(assets.weapon, '橙武')}<h3 class="quality-orange">卓越·玄铁魔刃 +10</h3><p>暴击流 2/4 · 攻击 +1280</p></div>
          <div class="reward-card">${img(assets.armor, '紫甲')}<h3 class="quality-purple">寒晶护腕 +7</h3><p>冰抗 +8% · 可替换</p></div>
          <div class="reward-card">${img(assets.refineStone, '淬炼石')}<h3>淬炼石 ×8</h3><p>用于 +1 至 +6 淬炼</p></div>
          <div class="reward-card">${img(assets.spiritStone, '灵石')}<h3>灵石 ×120</h3><p>日常养成货币</p></div>
        </div>
        <div class="action-row" style="margin-top:10px">
          <button class="primary-button" type="button" data-screen="equipment">装备对比</button>
          <button class="ghost-button" type="button" data-screen="share">分享</button>
        </div>
      </section>
    `, 'home'),
  },

  share: {
    id: 'UI-016',
    title: '装备分享卡',
    priority: 'P0',
    summary: '分享卡包含装备名、品质、主词条、流派、战力变化和来源场景，文案避开高风险IP表达。',
    flow: ['选择分享', '生成静态卡片', '展示装备与流派', '保存图片或发送好友', '记录share_card埋点'],
    states: ['生成中', '长词条换行', '发送取消', '图片保存失败', '合规文案'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '装备战报', '卓越·玄铁魔刃 +10 · 暴击流 2/4', { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="refine-stage">
            ${img(assets.weapon, '玄铁魔刃')}
            <div>
              <h3 class="quality-orange">卓越·玄铁魔刃 +10</h3>
              <p class="subtext">会心率 +5% · 攻击 +1280 · 来源：玄铁熔炉第08层</p>
              <div class="pill-row" style="gap:6px;flex-wrap:wrap"><span class="quality-tag orange">暴击流 2/4</span><span class="quality-tag blue">战力 +23,800</span></div>
            </div>
          </div>
        </div>
        <div class="action-row">
          <button class="primary-button" type="button" data-screen="forgeSharePreview">保存图片</button>
          <button class="ghost-button" type="button" data-screen="social">发送好友</button>
        </div>
      </section>
    `, 'home'),
  },

  equipment: {
    id: 'UI-011',
    title: '装备与流派',
    priority: 'P0',
    summary: '展示装备槽位、当前流派、推荐替换和下一件目标，解决新用户装备Build理解问题。',
    flow: ['查看装备槽位', '识别可替换装备', '查看流派标签', '一键装备推荐', '进入淬炼或继承'],
    states: ['空槽', '可替换', '流派可激活', '装备锁定', '职业不匹配'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '装备', '暴击流 2/4 · 下一件推荐：戒指', { compact: true })}
      <section class="content">
        <div class="equip-preview">
          <div class="character-art" style="background-image:url('${assets.sword}')"></div>
          <div class="slot-grid">
            <div class="slot"><div><b class="quality-orange">武器 +10</b><span>玄铁魔刃</span></div><span>橙</span></div>
            <div class="slot"><div><b class="quality-purple">铠甲 +8</b><span>寒晶战甲</span></div><span>紫</span></div>
            <div class="slot"><div><b class="quality-purple">头盔 +7</b><span>霜痕盔</span></div><span>紫</span></div>
            <div class="slot"><div><b>戒指</b><span>空槽</span></div><span>+</span></div>
            <div class="slot"><div><b class="quality-blue">项链 +5</b><span>试炼链</span></div><span>蓝</span></div>
            <div class="slot"><div><b class="quality-purple">战靴 +4</b><span>寒晶靴</span></div><span>紫</span></div>
          </div>
        </div>
        <div class="section-panel light" style="margin-top:10px">
          <div class="section-head"><h3>流派激活</h3><span>暴击流 2/4</span></div>
          <p class="subtext">推荐替换橙武后战力 +23,800。下一件戒指可激活 3/4 效果。</p>
          <div class="action-row"><button class="primary-button" type="button" data-screen="equipDetail">装备详情</button><button class="ghost-button" type="button" data-screen="refine">淬炼</button></div>
        </div>
        <div class="section-panel">
          <div class="section-head"><h3>养成入口</h3><span>按解锁阶段</span></div>
          ${featureGrid([
            ['skill', '技能', '升级与战报预览'],
            ['rebirth', '转生', '渡劫/保护符'],
            ['element', '元素', '宝石/真气'],
            ['warehouse', '仓库', '存取与扩容'],
          ])}
        </div>
      </section>
    `, 'equipment'),
  },

  bag: {
    id: 'UI-012',
    title: '背包与临时掉落',
    priority: 'P0',
    summary: '提供筛选、批量分解、仓库和临时掉落区入口，避免爆装链路因背包满断裂。',
    flow: ['查看背包容量', '筛选品质/部位/可交易', '点击装备详情', '批量分解预览', '背包满转仓库或邮件'],
    states: ['背包满', '临时掉落', '锁定保护', '已上架不可操作', '批量分解确认'],
    html: () => screenShell(`
      ${hero(assets.tradeKeyart, '背包 86/120', '筛选、锁定、临时区和仓库入口', { compact: true })}
      <section class="content">
        <div class="segmented"><button class="segment-button is-active" type="button">全部</button><button class="segment-button" type="button">装备</button><button class="segment-button" type="button">材料</button><button class="segment-button" type="button">可交易</button></div>
        <div class="inventory-row">${img(assets.weapon, '橙武')}<div><strong class="quality-orange">卓越·玄铁魔刃 +10</strong><span>可替换 · 暴击流</span></div><button class="minor-button" type="button" data-screen="equipDetail">查看</button></div>
        <div class="inventory-row">${img(assets.armor, '紫甲')}<div><strong class="quality-purple">寒晶护腕 +7</strong><span>已锁定 · 不可分解</span></div><button class="minor-button" type="button" data-screen="decompose">分解</button></div>
        <div class="inventory-row">${img(assets.refineStone, '淬炼石')}<div><strong>淬炼石 ×58</strong><span>可用于低阶淬炼</span></div><button class="minor-button" type="button" data-screen="refine">使用</button></div>
        <div class="action-row"><button class="ghost-button" type="button" data-screen="warehouse">仓库</button><button class="ghost-button" type="button" data-screen="mail">邮件兜底</button><button class="ghost-button" type="button" data-screen="decompose">批量分解</button></div>
      </section>
    `, 'bag'),
  },

  refine: {
    id: 'UI-013',
    title: '装备淬炼',
    priority: 'P0',
    summary: '+7及以上展示二次确认、成功率、祝福值、保护道具和失败规则，弱网重试使用同一requestId。',
    flow: ['选择装备', '预览成功率与消耗', '高等级二次确认', '提交refine/execute', '展示成功或祝福值变化'],
    states: ['材料不足', '二次确认', '成功', '失败', '弱网重试'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '装备淬炼', '玄铁魔刃 +10 → +11 · 成功率 38%', { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="refine-stage">
            ${img(assets.weapon, '玄铁魔刃')}
            <div>
              <h3 class="quality-orange">卓越·玄铁魔刃 +10</h3>
              <p class="subtext">失败不掉级，祝福值 +12。高等级可使用神佑符。</p>
            </div>
          </div>
        </div>
        <div class="section-panel">
          <div class="section-head"><h3>祝福值</h3><span>62/100</span></div>
          <div class="meter" style="--value:62%"><span></span></div>
          <div class="stat-grid" style="margin-top:10px">
            <div class="stat-box"><b>38%</b><span>成功率</span></div>
            <div class="stat-box"><b>×1</b><span>天淬晶石</span></div>
            <div class="stat-box"><b>500</b><span>灵石</span></div>
          </div>
        </div>
        <div class="action-row"><button class="ghost-button" type="button">使用神佑符</button><button class="primary-button" type="button" data-screen="equipment">确认淬炼</button></div>
      </section>
    `, 'equipment'),
  },

  map: {
    id: 'UI-024',
    title: '地图与NPC入口',
    priority: 'P1',
    summary: '地图即时切换，不设计跑图；NPC以功能入口承载铁匠、交易、仓库和行会。',
    flow: ['打开地图', '查看解锁条件与主产出', '切换地图', '选择NPC功能', '返回主界面'],
    states: ['地图锁定', '切换中', 'NPC未解锁', '灰度功能关闭', '配置刷新'],
    html: () => screenShell(`
      ${hero(assets.forestMap, '地图与NPC', '即时切换 · 产出清晰 · 城镇功能聚合', { compact: true })}
      <section class="content">
        <div class="map-grid">
          <div class="map-tile" style="background-image:url('${assets.forestMap}')"><span>勇者之森 · 初始</span></div>
          <div class="map-tile" style="background-image:url('${assets.frozenMap}')"><span>冰封峡谷 · 当前</span></div>
          <div class="map-tile" style="background-image:url('${assets.demonMap}')"><span>地下魔渊 · 二转</span></div>
          <div class="map-tile" style="background-image:url('${assets.skyMap}')"><span>苍穹之境 · 四转</span></div>
        </div>
        <div class="section-panel" style="margin-top:10px">
          <div class="section-head"><h3>功能NPC</h3><span>勇者之森</span></div>
          <div class="compact-row">${img(assets.blacksmith, '铁匠')}<div><strong>铁匠·汉斯</strong><span>淬炼 / 继承 / 订单</span></div><button class="minor-button" type="button" data-screen="smith">前往</button></div>
          <div class="compact-row">${img(assets.warehouse, '仓库')}<div><strong>仓库管家</strong><span>装备存取 / 临时区</span></div><button class="minor-button" type="button" data-screen="warehouse">打开</button></div>
          <div class="compact-row">${img(assets.merchant, '商人')}<div><strong>神秘商人</strong><span>商城 / 交易行 / 活动</span></div><button class="minor-button" type="button" data-screen="shop">前往</button></div>
        </div>
      </section>
    `, 'map'),
  },

  dungeon: {
    id: 'UI-025',
    title: '副本与活动入口',
    priority: 'P1',
    summary: '副本列表展示次数、开放时间、推荐战力和奖励重点，短局战斗以文字战报和策略切换呈现。',
    flow: ['选择副本', '校验次数/门票/开放时间', '选择层级和策略', '自动战斗', '评价结算和奖励发放'],
    states: ['次数不足', '门票不足', '未到开放时间', '策略冷却', '奖励转邮件'],
    html: () => screenShell(`
      ${hero(assets.demonMap, '副本', '血影秘境 / 恶魔深渊 / 赤炎战场 / 元素试炼', { compact: true })}
      <section class="content">
        <div class="dungeon-card"><h3>血影秘境 IV</h3><p>次数 3/3 · 推荐战力 12万 · 奖励：装备碎片、天淬晶石</p><button class="primary-button" type="button" data-screen="boss">挑战</button></div>
        <div class="dungeon-card"><h3>恶魔深渊</h3><p>次数 2/2 · 高密度刷怪 · 大量修为和金币</p><button class="ghost-button" type="button" data-screen="dungeonSelect">挑战</button></div>
        <div class="dungeon-card"><h3>魔潮试炼</h3><p>P0可录屏原型 · 低特效模式 · 三选一技能升级</p><button class="ghost-button" type="button" data-screen="tide">进入</button></div>
        <div class="dungeon-card"><h3>铁匠铺订单</h3><p>消耗普通装备和绑定材料，奖励回流养成</p><button class="ghost-button" type="button" data-screen="smith">查看订单</button></div>
      </section>
    `, 'dungeon'),
  },

  boss: {
    id: 'UI-027',
    title: '世界BOSS',
    priority: 'P1',
    summary: '全服共享血量、伤害排行和刷新倒计时，实时失败时支持排行榜快照和轮询降级。',
    flow: ['查看刷新倒计时', '进入挑战', '服务端记录伤害贡献', '刷新排行快照', '结算参与和排名奖励'],
    states: ['未刷新', '存活中', '已击杀', '排行延迟', '轮询降级'],
    html: () => screenShell(`
      ${hero(assets.frostBoss, '冰霜巨龙·赛伦', '刷新中 03:12 · 火弱点 · 推荐战力 10万', { compact: true })}
      <section class="content">
        <div class="boss-art" style="background-image:url('${assets.frostBoss}')"></div>
        <div class="section-panel">
          <div class="section-head"><h3>伤害排行</h3><span>5秒快照</span></div>
          <div class="compact-row"><span class="quality-tag orange">1</span><div><strong>星河</strong><span>12.8% 伤害贡献</span></div><span>橙装池</span></div>
          <div class="compact-row"><span class="quality-tag purple">2</span><div><strong>玄铁客</strong><span>9.4% 伤害贡献</span></div><span>技能残页</span></div>
        </div>
        <button class="primary-button" type="button" data-screen="dungeon">进入挑战</button>
      </section>
    `, 'dungeon'),
  },

  tide: {
    id: 'UI-028',
    title: '魔潮试炼',
    priority: 'P1',
    summary: 'P0阶段作为15-30秒可录屏原型，未通过素材和性能门禁前不接正式资产奖励。',
    flow: ['进入试录版', '加载分包与低特效', '自动清怪', '触发技能三选一', '生成录屏和评审数据'],
    states: ['仅原型', '低特效', '分包加载', '性能告警', '灰度奖励关闭'],
    html: () => screenShell(`
      ${hero(assets.tideKeyart, '魔潮试炼', '00:21 · 击杀 128 · 火雨流 + 雷霆回旋', { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="stat-grid">
            <div class="stat-box"><b>128</b><span>击杀</span></div>
            <div class="stat-box"><b>00:21</b><span>时长</span></div>
            <div class="stat-box"><b>30fps</b><span>低端机</span></div>
          </div>
        </div>
        <div class="choice-card is-recommended">${img(assets.fireIcon, '火雨')}<div><h3>火雨扩散</h3><p>范围伤害提升，最适合录屏清屏表现。</p></div></div>
        <div class="choice-card">${img(assets.leechIcon, '吸血')}<div><h3>血契回流</h3><p>击杀回复真气，提高持续时间。</p></div></div>
        <button class="primary-button" type="button" data-screen="tideSkillChoice">继续试炼</button>
      </section>
    `, 'dungeon'),
  },

  smith: {
    id: 'UI-029',
    title: '铁匠铺订单',
    priority: 'P1',
    summary: '订单只消耗绑定材料和普通装备，奖励回流装备养成，避免和刷宝主线割裂。',
    flow: ['打开今日订单', '检查材料和装备', '预览消耗与奖励', '服务端扣除并发奖', '刷新活跃度和订单进度'],
    states: ['材料不足', '装备锁定', '订单过期', '广告加速失败', '奖励转邮件'],
    html: () => screenShell(`
      ${hero(assets.smithKeyart, '铁匠铺订单', '今日订单 2/5 · 刷新 03:22', { compact: true })}
      <section class="content">
        <div class="compact-row">${img(assets.blacksmith, '铁匠')}<div><strong>铁匠·汉斯</strong><span>交付普通装备，换取养成材料</span></div><span>NPC</span></div>
        <div class="dungeon-card"><h3>普通订单</h3><p>交付蓝装 ×3 · 奖励：淬炼石 ×8、灵石 ×100</p><button class="primary-button" type="button" data-screen="smithOrderDetail">交付</button></div>
        <div class="dungeon-card"><h3>稀有订单</h3><p>打造暴击流戒指 · 奖励：灵韵石碎片 ×2</p><button class="ghost-button" type="button" data-screen="equipment">前往装备</button></div>
      </section>
    `, 'dungeon'),
  },

  social: {
    id: 'UI-032',
    title: '社交、邮件与排行',
    priority: 'P1',
    summary: '聚合聊天、好友、行会、排行榜和邮件，支持敏感词过滤、举报、禁言和附件领取。',
    flow: ['进入社交入口', '查看聊天或邮件红点', '处理附件或举报', '进入行会目标', '查看排行榜快照'],
    states: ['频控', '敏感词过滤', '禁言', '附件过期', '排行结算中'],
    html: () => screenShell(`
      ${hero(assets.guildKeyart, '社交', '行会、聊天、邮件、排行榜聚合', { compact: true })}
      <section class="content">
        <div class="segmented"><button class="segment-button is-active" type="button" data-screen="social">聊天</button><button class="segment-button" type="button" data-screen="guild">行会</button><button class="segment-button" type="button" data-screen="mail">邮件</button><button class="segment-button" type="button" data-screen="rank">排行</button></div>
        <div class="section-panel">
          <div class="compact-row"><span class="quality-tag blue">世界</span><div><strong>玄铁客</strong><span>刚出了橙武，战力直接提升。</span></div><button class="minor-button" type="button" data-screen="adminReportDetail">举报</button></div>
          <div class="compact-row"><span class="quality-tag orange">系统</span><div><strong>全服播报</strong><span>星河成功淬炼 +15。</span></div><span>12秒</span></div>
        </div>
        <div class="mail-row"><span class="quality-tag orange">未读</span><div><strong>支付补单到账</strong><span>附件保留30天 · 已写资产流水</span></div><button class="minor-button" type="button" data-screen="mail">领取</button></div>
        <div class="guild-card"><h3>玄铁盟 Lv.3</h3><p>成员 42/45 · 今日集会 20:00 · 魔渊进度 68%</p><button class="ghost-button" type="button" data-screen="guild">进入行会</button></div>
        ${featureGrid([
          ['friends', '好友', '申请/私聊/黑名单'],
          ['rank', '排行榜', '实时/赛季快照'],
          ['trade', '交易行', '购买/寄售/风控'],
          ['settings', '客服', '工单与反馈'],
        ])}
      </section>
    `, 'social'),
  },

  shop: {
    id: 'UI-017',
    title: '商城与商业化',
    priority: 'P0',
    summary: '展示首充、月卡、战令、基金等核心商品，并明确未成年限制、限购和支付状态。',
    flow: ['进入商城', '读取服务端商品配置', '选择商品', '创建支付订单', '支付结果与补单状态'],
    states: ['商品关闭', '限购已达', '价格不一致', '未成年限额', '支付中'],
    html: () => screenShell(`
      ${hero(assets.firstCharge, '商城', '首充、月卡、战令、基金', { compact: true })}
      <section class="content">
        <div class="shop-card"><img src="${assets.firstCharge}" alt="首充礼包" /><div class="shop-card-body"><h3>首充·试炼之刃 ￥6</h3><p>+10成长橙武、20连击上限、限定外观。</p><button class="primary-button" type="button" data-screen="payment">购买</button></div></div>
        <div class="shop-card"><img src="${assets.monthly}" alt="月卡" /><div class="shop-card-body"><h3>月卡 ￥30</h3><p>自动连击、离线收益提升、每日灵石。</p><button class="ghost-button" type="button" data-screen="payment">购买</button></div></div>
        <div class="action-row"><button class="ghost-button" type="button" data-screen="vip">VIP权益</button><button class="ghost-button" type="button" data-screen="daily">战令任务</button></div>
      </section>
    `, 'shop'),
  },

  payment: {
    id: 'UI-018',
    title: '支付结果与补单',
    priority: 'P0',
    summary: '客户端只展示订单状态，不决定发货；paid但未delivered时进入补单队列并可查询。',
    flow: ['服务端创建订单', '调起微信支付', '支付回调验签', '幂等发货', '超时进入补单队列'],
    states: ['支付成功', '支付取消', '发货中', '补单中', '退款负资产'],
    html: () => screenShell(`
      ${hero(assets.firstCharge, '支付结果', '订单 P202605050001 · paid / delivering', { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="section-head"><h3>支付成功，正在发货</h3><span>12秒</span></div>
          <div class="meter" style="--value:70%"><span></span></div>
          <p class="subtext" style="margin-top:10px">若发货超过10分钟，订单自动进入补单队列。请不要重复支付。</p>
        </div>
        <div class="inventory-row">${img(assets.jade, '仙玉')}<div><strong>仙玉 +60</strong><span>待发货 · payment/createOrder</span></div><span>paid</span></div>
        <div class="inventory-row">${img(assets.weapon, '橙武')}<div><strong>+10成长橙武</strong><span>背包满时转邮件</span></div><span>queued</span></div>
        <div class="action-row"><button class="primary-button" type="button" data-screen="shop">查询订单</button><button class="ghost-button" type="button" data-screen="home">返回主界面</button></div>
      </section>
    `, 'shop'),
  },

  admin: {
    id: 'AD-002',
    title: '运营后台数据看板',
    priority: 'P0',
    summary: '后台聚合DAU、留存、付费、熔炉闭环、支付异常、云函数性能和灰度入口状态。',
    flow: ['后台登录并校验RBAC', '查看核心指标', '识别异常订单或经济预警', '进入配置/补单/GM工具', '写入审计日志'],
    states: ['权限不足', '指标延迟', '订单未发货', '经济黄灯', '审计不可删除'],
    html: () => `
      <article class="screen admin-screen">
        <header class="admin-header">
          <p class="eyebrow">Admin Console</p>
          <h2>运营数据看板</h2>
          <p class="subtext">S1 · cfg_20260505_01 · 灰度 5%</p>
        </header>
        <section class="content">
          <div class="admin-grid">
            <div class="admin-metric"><b>12,864</b><span>DAU</span></div>
            <div class="admin-metric"><b>45.2%</b><span>D1留存</span></div>
            <div class="admin-metric"><b>72%</b><span>5分钟熔炉闭环</span></div>
            <div class="admin-metric"><b>380ms</b><span>云函数P95</span></div>
          </div>
          <div class="section-panel" style="margin-top:10px">
            <div class="admin-row"><span class="quality-tag orange">支付</span><div><strong>2单 paid 未 delivered</strong><span>超过10分钟自动补单并告警</span></div><button class="minor-button" type="button" data-screen="adminPayment">查看</button></div>
            <div class="admin-row"><span class="quality-tag purple">配置</span><div><strong>橙装权重变更待审核</strong><span>需30日经济仿真通过</span></div><button class="minor-button" type="button" data-screen="adminConfig">审核</button></div>
            <div class="admin-row"><span class="quality-tag blue">GM</span><div><strong>高价值补偿待二审</strong><span>角色 R1000123 · 500仙玉等值</span></div><button class="minor-button" type="button" data-screen="adminGm">处理</button></div>
            <div class="admin-row"><span class="quality-tag blue">客服</span><div><strong>3个工单待处理</strong><span>支付、资产、交易申诉</span></div><button class="minor-button" type="button" data-screen="adminCs">接单</button></div>
          </div>
          <div class="section-panel">
            <div class="section-head"><h3>运营模块</h3><span>完整后台链路</span></div>
            ${featureGrid([
              ['adminActivity', '活动/A-B', '分组/暂停/扩量'],
              ['adminEconomy', '经济风控', '红黄灯/冻结'],
              ['adminReport', '举报处理', '禁言/封禁/词库'],
              ['adminAudit', '审计日志', '查询/导出/追溯'],
            ])}
          </div>
        </section>
      </article>
    `,
  },

  adminConfig: {
    id: 'AD-003',
    title: '配置发布',
    priority: 'P0',
    summary: '配置发布必须经过Schema校验、引用完整性、经济仿真、审核、灰度、监控和可回滚记录。',
    flow: ['创建配置Diff', 'Schema校验', '引用完整性校验', '经济仿真', '灰度发布或回滚'],
    states: ['Schema失败', '引用缺失', '经济红灯', '审核中', '回滚'],
    html: () => `
      <article class="screen admin-screen">
        <header class="admin-header"><p class="eyebrow">Config Publish</p><h2>掉落配置发布</h2><p class="subtext">cfg_20260505_01 · 风险等级：高</p></header>
        <section class="content">
          <div class="section-panel light"><h3>Diff摘要</h3><p class="subtext">玄铁熔炉 1-30层橙装权重 +0.02%，紫装保底不变。</p></div>
          <div class="admin-row"><span class="quality-tag blue">通过</span><div><strong>Schema校验</strong><span>必填字段、枚举、上下限均通过</span></div><span>OK</span></div>
          <div class="admin-row"><span class="quality-tag blue">通过</span><div><strong>经济仿真</strong><span>30日橙装库存未触发红色预警</span></div><span>OK</span></div>
          <button class="primary-button" type="button" data-screen="admin">灰度发布 5%</button>
        </section>
      </article>
    `,
  },

  adminPayment: {
    id: 'AD-004',
    title: '订单与补单',
    priority: 'P0',
    summary: '展示订单状态机、支付回调、发货、补单队列和退款负资产处理。',
    flow: ['搜索订单', '核对支付回调', '查看发货状态', '补单重试', '写入审计日志'],
    states: ['paid未发货', '重复回调', '发货失败', '退款', '关闭商品入口'],
    html: () => `
      <article class="screen admin-screen">
        <header class="admin-header"><p class="eyebrow">Payment Ops</p><h2>订单与补单</h2><p class="subtext">支付异常优先级最高</p></header>
        <section class="content">
          <div class="admin-row"><span class="quality-tag orange">超时</span><div><strong>P202605050001</strong><span>paid · delivering · 超时12分钟</span></div><button class="minor-button" type="button" data-screen="adminManualReissue">补单</button></div>
          <div class="admin-row"><span class="quality-tag blue">正常</span><div><strong>P202605050002</strong><span>delivered · 幂等回调1次</span></div><span>OK</span></div>
          <div class="admin-row"><span class="quality-tag purple">退款</span><div><strong>P202605040388</strong><span>refunded · 负资产待处理</span></div><button class="minor-button" type="button" data-screen="adminRiskDetail">冻结</button></div>
          <button class="primary-button" type="button" data-screen="admin">返回看板</button>
        </section>
      </article>
    `,
  },

  adminGm: {
    id: 'AD-006',
    title: '客服工单与GM工具',
    priority: 'P0',
    summary: '客服先查日志再生成GM草案，高价值补偿进入二审，所有动作写资产流水与审计。',
    flow: ['打开工单', '查询订单/资产/日志', '判断系统责任', '生成GM草案', '二审后执行补偿'],
    states: ['无日志不得补发', '高价值二审', '权限不足', '封禁/解封', '审计导出'],
    html: () => `
      <article class="screen admin-screen">
        <header class="admin-header"><p class="eyebrow">CS / GM</p><h2>工单 T20260505001</h2><p class="subtext">分类 payment · 角色 R1000123</p></header>
        <section class="content">
          <div class="section-panel light"><h3>系统查询</h3><p class="subtext">订单 paid 未 delivered，背包容量充足，建议补单发货。</p></div>
          <div class="admin-row"><span class="quality-tag orange">草案</span><div><strong>补发首充礼包</strong><span>仙玉60、+10成长橙武、外观权益</span></div><span>待审</span></div>
          <div class="action-row"><button class="primary-button" type="button" data-screen="adminGmApproval">提交二审</button><button class="ghost-button" type="button" data-screen="admin">返回</button></div>
        </section>
      </article>
    `,
  },
};

Object.assign(screens, {
  launch: {
    id: 'UI-001',
    title: '启动加载',
    priority: 'P0',
    summary: '展示版本、资源、配置和维护状态，弱网时给出重试反馈，避免用户误以为卡死。',
    flow: ['打开游戏', '加载主包资源', '拉取配置版本', '检查维护与热更新', '进入登录页'],
    states: ['加载中', '弱网重试', '维护公告', '版本不兼容', '配置拉取失败'],
    html: () => `
      <article class="screen" style="--screen-bg:#100d0a">
        ${hero(assets.forgeKeyart, '玄铁战纪', '资源加载中 · 配置校验 · 分包预检', { tall: true })}
        <section class="content">
          <div class="section-panel light">
            <div class="section-head"><h3>加载进度</h3><span>68%</span></div>
            <div class="meter" style="--value:68%"><span></span></div>
            <p class="subtext" style="margin-top:10px">当前：核心配置、UI图集、熔炉素材。</p>
          </div>
          <div class="admin-row"><span class="quality-tag blue">网络</span><div><strong>弱网重试中</strong><span>资产类请求不会重复提交</span></div><span>retry</span></div>
          <button class="primary-button" type="button" data-screen="login">进入登录</button>
        </section>
      </article>
    `,
  },

  compliance: {
    id: 'UI-003',
    title: '实名与防沉迷',
    priority: 'P0',
    summary: '登录和支付前均可触发，明确实名、未成年人时间段和充值限额状态。',
    flow: ['查询实名状态', '未实名则弹窗认证', '未成年人校验时段', '支付校验单次/月额度', '通过后返回原流程'],
    states: ['未实名', '未成年人限时', '充值限额', '认证中', '认证失败'],
    html: () => screenShell(`
      ${hero(assets.forestMap, '实名与防沉迷', '平台合规校验 · 支付前二次检查', { compact: true })}
      <section class="content">
        <div class="section-panel light">
          <div class="section-head"><h3>当前状态</h3><span>待实名</span></div>
          <p class="subtext">根据平台要求，需要完成实名认证后继续游戏或支付。</p>
          <button class="primary-button" type="button" data-screen="createRole">去认证</button>
        </div>
        <div class="admin-row"><span class="quality-tag orange">未成年</span><div><strong>22:00-次日08:00禁止充值</strong><span>单次≤50元，单月≤200元</span></div><span>ERR_MINOR_LIMIT</span></div>
      </section>
    `, 'home'),
  },

  createRole: {
    id: 'UI-004',
    title: '创建角色',
    priority: 'P0',
    summary: '四职业清晰展示定位、主属性和上手推荐，创建成功后进入5分钟新手闭环。',
    flow: ['输入角色名', '选择职业', '预览初始属性', '服务端创建角色', '进入新手引导'],
    states: ['名称为空', '名称重复', '职业关闭', '创建中', '创建失败'],
    html: () => `
      <article class="screen" style="--screen-bg:#14100c">
        ${hero(assets.buildKeyart, '创建角色', '选择职业后立即进入玄铁熔炉教学', { compact: true })}
        <section class="content">
          <div class="section-panel light"><div class="section-head"><h3>角色名</h3><span>可随机</span></div><div class="admin-row"><span class="quality-tag blue">ID</span><div><strong>玄铁客</strong><span>名称可用，30天后可改名</span></div><button class="minor-button" type="button" data-screen="nameCheck">随机</button></div></div>
          <div class="compact-row">${img(assets.sword, '剑修')}<div><strong>剑修</strong><span>均衡输出，适合首发核心闭环</span></div><button class="minor-button" type="button" data-screen="guide">创建</button></div>
          <div class="compact-row">${img(assets.mage, '魔修')}<div><strong>魔修</strong><span>高爆发，魔潮清屏表现强</span></div><button class="minor-button" type="button" data-screen="nameCheck">选择</button></div>
          <div class="compact-row">${img(assets.archer, '弓修')}<div><strong>弓修</strong><span>高暴击，装备Build易理解</span></div><button class="minor-button" type="button" data-screen="nameCheck">选择</button></div>
          <div class="compact-row">${img(assets.demonSword, '魔剑仙')}<div><strong>魔剑仙</strong><span>混合属性，预留双形态表现</span></div><button class="minor-button" type="button">选择</button></div>
        </section>
      </article>
    `,
  },

  guide: {
    id: 'UI-006',
    title: '新手引导',
    priority: 'P0',
    summary: '前5分钟覆盖熔炉、三选一、爆装、穿戴、淬炼和战力提升，支持跳过但保留奖励闭环。',
    flow: ['选择职业', '首次熔炉', '三选一构筑', '爆蓝/紫装', '穿戴并淬炼', '进入日常入口'],
    states: ['强制引导', '可跳过', '步骤失败重试', '奖励转邮件', '跳过确认'],
    html: () => screenShell(`
      ${hero(assets.forgeKeyart, '新手引导 2/7', '点击玄铁熔炉，完成首次刷宝', { compact: true })}
      <section class="content">
        <div class="section-panel light"><div class="section-head"><h3>当前目标</h3><span>60秒</span></div><p class="subtext">完成首次熔炉挑战，必得蓝装和淬炼石。</p><button class="primary-button" type="button" data-screen="forge">进入熔炉</button></div>
        <div class="flow-card section-panel"><div class="section-head"><h3>阶段奖励</h3><span>绑定</span></div><div class="reward-grid"><div class="reward-card">${img(assets.weapon, '蓝装')}<h3>随机蓝装</h3><p>首次连击奖励</p></div><div class="reward-card">${img(assets.refineStone, '淬炼石')}<h3>淬炼石 ×10</h3><p>立即教学强化</p></div></div></div>
      </section>
    `, 'home'),
  },

  equipDetail: {
    id: 'UI-010',
    title: '装备详情与替换',
    priority: 'P0',
    summary: '单件装备详情展示品质、词条、流派、绑定/交易锁、战力对比和高风险操作入口。',
    flow: ['点击装备条目', '拉取最新装备快照', '展示当前装备对比', '选择穿戴/淬炼/继承/上架', '刷新战力和红点'],
    states: ['可穿戴', '等级不足', '职业不符', '交易锁定', '快照已变化'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '装备详情', '卓越·玄铁魔刃 +10 · 暴击流 2/4', { compact: true })}
      <section class="content">
        <div class="section-panel light"><div class="refine-stage">${img(assets.weapon, '玄铁魔刃')}<div><h3 class="quality-orange">卓越·玄铁魔刃 +10</h3><p class="subtext">攻击 +1280 · 会心率 +5% · 幸运：淬炼成功率 +5%</p><div class="pill-row" style="gap:6px;flex-wrap:wrap"><span class="quality-tag orange">战力 +23,800</span><span class="quality-tag blue">交易锁24小时</span></div></div></div></div>
        <div class="action-row"><button class="primary-button" type="button" data-screen="equipment">穿戴</button><button class="ghost-button" type="button" data-screen="refine">淬炼</button></div>
        <div class="action-row" style="margin-top:8px"><button class="ghost-button" type="button" data-screen="inherit">继承</button><button class="ghost-button" type="button" data-screen="trade">上架</button><button class="ghost-button" type="button" data-screen="share">分享</button></div>
      </section>
    `, 'equipment'),
  },

  inherit: {
    id: 'UI-014',
    title: '装备继承',
    priority: 'P0',
    summary: '展示源装备、目标装备、消耗、源装备处理方式和交易锁变化，必须二次确认。',
    flow: ['选择源装备', '选择目标装备', '预校验品质/等级/部位', '二次确认', '服务端执行继承并写流水'],
    states: ['源目标缺失', '品质不足', '材料不足', '继承保护', '交易锁变化'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '装备继承', '玄铁魔刃 +10 → 炎魂巨剑', { compact: true })}
      <section class="content">
        <div class="inventory-row">${img(assets.weapon, '源装备')}<div><strong class="quality-orange">源：玄铁魔刃 +10</strong><span>继承后淬炼/追加清零</span></div><span>源</span></div>
        <div class="inventory-row">${img(assets.weapon, '目标装备')}<div><strong class="quality-purple">目标：炎魂巨剑 +0</strong><span>继承后 +10，交易锁24小时</span></div><span>目标</span></div>
        <div class="section-panel light"><div class="section-head"><h3>消耗预览</h3><span>100%成功</span></div><p class="subtext">继承石 ×3、灵石 ×500。保护期内禁止分解、上架、再继承。</p><button class="primary-button" type="button" data-screen="equipment">确认继承</button></div>
      </section>
    `, 'equipment'),
  },

  decompose: {
    id: 'UI-015',
    title: '分解与回收',
    priority: 'P0',
    summary: '批量分解展示预计返还和高价值提醒，锁定、穿戴、上架、继承保护物品不可操作。',
    flow: ['选择分解物品', '过滤不可分解物品', '展示返还预览', '高价值二次确认', '写资产流水并刷新背包'],
    states: ['高价值确认', '锁定拦截', '上架拦截', '部分成功', '背包刷新'],
    html: () => screenShell(`
      ${hero(assets.tradeKeyart, '批量分解', '已选蓝装12件、紫装2件', { compact: true })}
      <section class="content">
        <div class="reward-grid"><div class="reward-card">${img(assets.refineStone, '淬炼石')}<h3>淬炼石 ×18</h3><p>预计返还</p></div><div class="reward-card">${img(assets.inheritStone, '继承石')}<h3>继承石 ×2</h3><p>紫装分解产出</p></div></div>
        <div class="admin-row"><span class="quality-tag orange">提醒</span><div><strong>紫色以上装备需确认</strong><span>已激活流派装备不能批量分解</span></div><span>P0</span></div>
        <button class="primary-button" type="button" data-screen="bag">确认分解</button>
      </section>
    `, 'bag'),
  },

  skill: {
    id: 'UI-021',
    title: '技能系统',
    priority: 'P1',
    summary: '展示职业技能、触发方式、升级材料和推荐加点，支持主动/被动/终极技能状态。',
    flow: ['打开技能页', '查看技能类型', '预览升级效果', '校验材料', '升级并刷新战斗表现'],
    states: ['材料不足', '等级上限', '职业限制', '配置未开放', '推荐升级'],
    html: () => screenShell(`
      ${hero(assets.buildKeyart, '技能', '剑修 · 技能点 12 · 真气自动恢复', { compact: true })}
      <section class="content">
        <div class="compact-row">${img(`${A}/skills/skill_sword_combo.png`, '剑气连斩')}<div><strong>剑气连斩 Lv.5</strong><span>连击10触发，追加物理伤害</span></div><button class="minor-button" type="button" data-screen="skillDetail">升级</button></div>
        <div class="compact-row">${img(`${A}/skills/skill_fire_rain.png`, '火雨')}<div><strong>火雨扩散 Lv.2</strong><span>魔潮/副本范围清场</span></div><button class="minor-button" type="button" data-screen="skillUpgradeConfirm">升级</button></div>
        <div class="section-panel light"><div class="section-head"><h3>推荐</h3><span>本轮熔炉</span></div><p class="subtext">优先升级剑气连斩，提高熔炉前10层清怪速度。</p></div>
      </section>
    `, 'home'),
  },

  rebirth: {
    id: 'UI-022',
    title: '角色属性与转生',
    priority: 'P1',
    summary: '展示等级、属性、转生条件、成功率、保护符和转生后地图/连击上限变化。',
    flow: ['查看属性', '检查转生条件', '选择保护符', '提交渡劫', '成功/失败刷新属性'],
    states: ['条件不足', '保护符勾选', '成功', '失败', '属性刷新'],
    html: () => screenShell(`
      ${hero(assets.skyMap, '角色属性', '剑修 Lv.150 · 一转·筑基 · 连击上限20', { compact: true })}
      <section class="content">
        <div class="stat-grid"><div class="stat-box"><b>320</b><span>力量</span></div><div class="stat-box"><b>120</b><span>敏捷</span></div><div class="stat-box"><b>80</b><span>智力</span></div></div>
        <div class="section-panel light"><div class="section-head"><h3>下一转：金丹</h3><span>成功率85%</span></div><p class="subtext">条件：Lv.180、悟道丹 ×5。使用渡劫护符可保成功。</p><button class="primary-button" type="button" data-screen="rebirthConfirm">渡劫转生</button></div>
      </section>
    `, 'home'),
  },

  element: {
    id: 'UI-023',
    title: '元素与真气',
    priority: 'P1',
    summary: '展示元素克制、宝石槽、真气上限和恢复效率，支撑元素试炼与技能消耗理解。',
    flow: ['查看当前元素', '镶嵌/拆卸宝石', '合成宝石', '查看真气恢复', '进入元素试炼'],
    states: ['宝石槽为空', '拆卸确认', '合成材料不足', '真气不足', '克制推荐'],
    html: () => screenShell(`
      ${hero(assets.seaMap, '元素与真气', '火 Lv.3 · 克制冰/风/毒 · 真气恢复30/分钟', { compact: true })}
      <section class="content">
        <div class="slot-grid"><div class="slot"><div><b>火攻宝石 3级</b><span>伤害 +12%</span></div><span>已镶嵌</span></div><div class="slot"><div><b>冰抗宝石 2级</b><span>抗性 +8%</span></div><span>已镶嵌</span></div><div class="slot"><div><b>空槽</b><span>可镶嵌</span></div><span>+</span></div><div class="slot"><div><b>真气上限</b><span>1200</span></div><span>86%</span></div></div>
        <div class="action-row" style="margin-top:10px"><button class="primary-button" type="button" data-screen="gemMerge">宝石合成</button><button class="ghost-button" type="button" data-screen="gemSelect">宝石选择</button><button class="ghost-button" type="button" data-screen="qiRecovery">真气恢复</button><button class="ghost-button" type="button" data-screen="dungeonRun">元素试炼</button></div>
      </section>
    `, 'home'),
  },

  dungeonRun: {
    id: 'UI-026',
    title: '副本战斗与结算',
    priority: 'P1',
    summary: '短局副本用进度、评价、策略切换和阶段战报表达，不做复杂跑图。',
    flow: ['进入副本', '选择稳健/爆发/省真气', '服务端结算阶段', '评价预览', '奖励发放'],
    states: ['战斗中', '策略冷却', '死亡复活', '超时结算', 'S评价'],
    html: () => screenShell(`
      ${hero(assets.demonMap, '血影秘境 IV', '剩余 04:32 · 阶段：挑战魔将 · 评价预估 A', { compact: true })}
      <section class="content"><div class="section-panel"><div class="section-head"><h3>阶段进度</h3><span>魔将 HP 36%</span></div><div class="meter" style="--value:64%"><span></span></div></div><div class="segmented"><button class="segment-button is-active" type="button">稳健</button><button class="segment-button" type="button">爆发</button><button class="segment-button" type="button">省真气</button></div><ul class="battle-feed"><li><span class="dot ruby"></span><span>击破血门，血桥魔将出现</span><span>阶段3</span></li><li><span class="dot"></span><span>连击峰值42，评价提升至A</span><span>奖励</span></li></ul><button class="primary-button" type="button" data-screen="loot">完成结算</button></section>
    `, 'dungeon'),
  },

  daily: {
    id: 'UI-030',
    title: '日常、签到、战令与成就',
    priority: 'P1',
    summary: '聚合每日任务、签到、七日任务、战令和成就，明确可领取与赛季剩余时间。',
    flow: ['打开日常入口', '查看活跃度宝箱', '领取签到/任务', '查看战令轨道', '进入成就详情'],
    states: ['可领取', '已领取', '赛季结束', '付费轨未解锁', '活动过期'],
    html: () => screenShell(`
      ${hero(assets.battlePass, '日常', '活跃度 80/100 · 战令 Lv.18 · 七日第3天', { compact: true })}
      <section class="content"><div class="segmented"><button class="segment-button is-active" type="button" data-screen="dailyTaskDetail">日常</button><button class="segment-button" data-screen="signInCalendar">签到</button><button class="segment-button" data-screen="battlePassRewards">战令</button><button class="segment-button" data-screen="achievementDetail">成就</button></div><div class="admin-row"><span class="quality-tag orange">领取</span><div><strong>每日砍伐 100/100</strong><span>修为灵液×1、灵石×50</span></div><button class="minor-button" data-screen="dailyTaskDetail">领取</button></div><div class="admin-row"><span class="quality-tag blue">前往</span><div><strong>世界BOSS 0/1</strong><span>活跃度 +25</span></div><button class="minor-button" data-screen="boss">前往</button></div><div class="section-panel light"><div class="section-head"><h3>战令奖励</h3><span>免费轨 / 高级轨</span></div><div class="meter" style="--value:36%"><span></span></div></div></section>
    `, 'home'),
  },

  offline: {
    id: 'UI-031',
    title: '离线收益',
    priority: 'P1',
    summary: '登录后弹出离线收益，展示计入时长、月卡加成、装备掉落和背包满兜底。',
    flow: ['登录后计算离线时长', '按上限截断收益', '展示货币/修为/装备', '领取或转邮件', '刷新日常红点'],
    states: ['背包满', '邮件兜底', '超过12小时', '月卡加成', '领取失败'],
    html: () => screenShell(`
      ${hero(assets.forgeKeyart, '离线收益', '离线 08:32:10 · 月卡加成 +50%', { compact: true })}
      <section class="content"><div class="reward-grid"><div class="reward-card">${img(assets.spiritStone, '灵石')}<h3>灵石 +320</h3><p>按在线效率折算</p></div><div class="reward-card">${img(assets.weapon, '装备')}<h3>蓝装×8 紫装×1</h3><p>背包满转邮件</p></div></div><button class="primary-button" type="button" data-screen="home">领取收益</button></section>
    `, 'home'),
  },

  mail: {
    id: 'UI-019',
    title: '邮件',
    priority: 'P0',
    summary: '邮件承担支付补单、背包满兜底、BOSS奖励和运营补偿，附件状态必须清晰。',
    flow: ['打开邮件', '筛选未读/附件', '领取单封或批量领取', '背包不足保留附件', '过期/撤回写记录'],
    states: ['附件可领', '附件过期', '背包不足', '批量部分成功', '邮件撤回'],
    html: () => screenShell(`
      ${hero(assets.guildKeyart, '邮件 32/100', '补单、奖励、公告、交易通知', { compact: true })}
      <section class="content"><div class="mail-row"><span class="quality-tag orange">未读</span><div><strong>支付补单到账</strong><span>附件保留30天 · 首充礼包</span></div><button class="minor-button" data-screen="mailDetail">详情</button></div><div class="mail-row"><span class="quality-tag blue">未读</span><div><strong>世界BOSS奖励</strong><span>附件保留7天 · 排名奖励</span></div><button class="minor-button" data-screen="mailDetail">详情</button></div><div class="action-row"><button class="primary-button" data-screen="mailBatchClaim">一键领取</button><button class="ghost-button" data-screen="mailExpired">过期邮件</button></div></section>
    `, 'social'),
  },

  settings: {
    id: 'UI-020',
    title: '设置与客服反馈',
    priority: 'P0',
    summary: '提供账号ID、音效、低特效、协议隐私、实名状态和客服工单提交入口。',
    flow: ['打开设置', '查看账号和实名状态', '切换音效/低特效', '选择反馈分类', '提交工单并获得ticketId'],
    states: ['工单提交', '实名状态', '低特效', '附件上传', '退出登录'],
    html: () => screenShell(`
      ${hero(assets.forestMap, '设置', '账号 R1000123 · 已实名 · 低特效关闭', { compact: true })}
      <section class="content"><div class="admin-row"><span class="quality-tag blue">账号</span><div><strong>R1000123 / S1</strong><span>隐私政策、用户协议、适龄提示</span></div><button class="minor-button" data-screen="compliance">实名</button></div><div class="admin-row"><span class="quality-tag orange">反馈</span><div><strong>充值/资产/交易/BUG</strong><span>可附订单号和截图</span></div><button class="minor-button" data-screen="adminGm">提交</button></div><div class="action-row"><button class="ghost-button">音效开关</button><button class="ghost-button">低特效模式</button></div></section>
    `, 'home'),
  },

  friends: {
    id: 'UI-033',
    title: '好友',
    priority: 'P1',
    summary: '好友页支持搜索、申请、私聊、黑名单和在线状态，未成年人私聊入口受限。',
    flow: ['搜索角色', '发送好友申请', '处理申请列表', '私聊或查看装备', '加入黑名单'],
    states: ['申请中', '在线/离线', '私聊限制', '黑名单', '陌生人关闭'],
    html: () => screenShell(`
      ${hero(assets.guildKeyart, '好友', '搜索角色ID或昵称 · 私聊受合规限制', { compact: true })}
      <section class="content"><div class="admin-row"><span class="quality-tag blue">在线</span><div><strong>星河</strong><span>战力28.6万 · 可私聊</span></div><button class="minor-button" data-screen="privateChat">私聊</button></div><div class="admin-row"><span class="quality-tag purple">离线</span><div><strong>玄火</strong><span>离线2小时 · 可留言</span></div><button class="minor-button" data-screen="privateChat">留言</button></div><div class="action-row"><button class="ghost-button" data-screen="friendSearch">好友搜索</button><button class="ghost-button" data-screen="friendRequest">申请列表</button></div></section>
    `, 'social'),
  },

  guild: {
    id: 'UI-034',
    title: '行会',
    priority: 'P1',
    summary: '行会页覆盖创建/加入、签到、捐献、商店、魔渊和赛季预告，权限入口明确。',
    flow: ['查看是否加入行会', '签到/捐献', '查看成员和申请', '进入行会魔渊', '查看赛季预告'],
    states: ['未加入', '创建条件不足', '权限不足', '魔渊开启', '奖励分配'],
    html: () => screenShell(`
      ${hero(assets.guildKeyart, '玄铁盟 Lv.3', '成员 42/45 · 今日集会 20:00 · 魔渊进度68%', { compact: true })}
      <section class="content"><div class="stat-grid"><div class="stat-box"><b>42/45</b><span>成员</span></div><div class="stat-box"><b>68%</b><span>魔渊</span></div><div class="stat-box"><b>Lv.3</b><span>行会</span></div></div><div class="action-row" style="margin-top:10px"><button class="primary-button" data-screen="guildApply">申请/签到</button><button class="ghost-button" data-screen="guildShop">行会商店</button></div><div class="action-row" style="margin-top:8px"><button class="ghost-button" data-screen="dungeonRun">行会魔渊</button><button class="ghost-button" data-screen="guildMemberManage">成员管理</button></div></section>
    `, 'social'),
  },

  rank: {
    id: 'UI-035',
    title: '排行榜',
    priority: 'P1',
    summary: '覆盖战力、等级、财富、行会、BOSS和赛季榜，结算时展示快照状态。',
    flow: ['选择榜单', '拉取实时或快照数据', '查看个人排名', '查看角色详情', '每日/赛季奖励结算'],
    states: ['实时榜', '每日榜', '赛季榜', '结算中', '快照延迟'],
    html: () => screenShell(`
      ${hero(assets.skyMap, '排行榜', '战力榜 · 我的排名 128 · 18.2万', { compact: true })}
      <section class="content"><div class="segmented"><button class="segment-button is-active" data-screen="rankDetail">战力</button><button class="segment-button" data-screen="rankDetail">等级</button><button class="segment-button" data-screen="tradeHistory">财富</button><button class="segment-button" data-screen="guild">行会</button></div><div class="admin-row"><span class="quality-tag orange">1</span><div><strong>星河</strong><span>战力 28.6万</span></div><button class="minor-button" data-screen="rankDetail">查看</button></div><div class="admin-row"><span class="quality-tag purple">2</span><div><strong>玄铁客</strong><span>战力 18.2万 · 我的排名128</span></div><button class="minor-button" data-screen="seasonSnapshot">快照</button></div></section>
    `, 'social'),
  },

  trade: {
    id: 'UI-036',
    title: '交易行与摆摊',
    priority: 'P1',
    summary: '交易行支持搜索、筛选、寄售、购买确认、价格变更和风控冻结。',
    flow: ['搜索/筛选商品', '查看商品快照', '二次确认购买', '服务端锁单', '成交或风控冻结'],
    states: ['锁单', '价格变化', '风控冻结', '背包满转邮件', '交易锁24小时'],
    html: () => screenShell(`
      ${hero(assets.tradeKeyart, '交易行', '寄售、购买、成交记录 · 非绑仙玉结算', { compact: true })}
      <section class="content"><div class="trade-row">${img(assets.weapon, '炎魂巨剑')}<div><strong class="quality-orange">炎魂巨剑 +10</strong><span>1888仙玉 · 参考价内</span></div><button class="minor-button" data-screen="tradeItemDetail">详情</button></div><div class="trade-row">${img(assets.armor, '寒晶戒指')}<div><strong class="quality-purple">寒晶戒指 +7</strong><span>320仙玉 · 交易锁预览</span></div><button class="minor-button" data-screen="tradeItemDetail">查看</button></div><div class="action-row"><button class="ghost-button" data-screen="tradeMyListings">我的寄售</button><button class="ghost-button" data-screen="tradeListItem">上架物品</button></div>${featureGrid([['tradeSearch','搜索筛选','品质/部位/价格'],['tradeHistory','成交记录','购买/售出/冻结'],['tradeRiskHold','风控冻结','异常交易审核'],['tradeSellerMail','收入邮件','扣税后到账']])}</section>
    `, 'social'),
  },

  tradeConfirm: {
    id: 'UI-036A',
    title: '交易购买确认',
    priority: 'P1',
    summary: '成交前展示价格、税费、绑定状态、交易锁和价格风险，价格变化需重新确认。',
    flow: ['拉取最新订单快照', '展示价格和风险', '确认购买', '锁单扣款转移物品', '写交易流水'],
    states: ['价格变化', '锁单超时', '低价冻结', '余额不足', '成交成功'],
    html: () => screenShell(`
      ${hero(assets.tradeKeyart, '购买确认', '炎魂巨剑 +10 · 1888仙玉', { compact: true })}
      <section class="content"><div class="inventory-row">${img(assets.weapon, '炎魂巨剑')}<div><strong class="quality-orange">炎魂巨剑 +10</strong><span>成交后交易锁24小时，背包满转邮件</span></div><span>1888</span></div><div class="section-panel light"><p class="subtext">价格在参考区间内。若确认时价格变化，返回 ERR_TRADE_PRICE_CHANGED。</p><button class="primary-button" data-screen="tradeHistory">确认购买</button></div><button class="ghost-button" data-screen="tradeItemDetail">返回详情</button></section>
    `, 'social'),
  },

  warehouse: {
    id: 'UI-037',
    title: '仓库',
    priority: 'P1',
    summary: '仓库解决长期爆装和材料积累压力，支持存取、整理、扩容和锁定保护。',
    flow: ['打开仓库', '筛选装备/材料', '一键入库或取出', '容量扩容', '写存取资产日志'],
    states: ['容量不足', '锁定物品', '已上架不可存取', '扩容确认', '临时区转存'],
    html: () => screenShell(`
      ${hero(assets.tradeKeyart, '仓库 56/100', '装备、材料、临时掉落区转存', { compact: true })}
      <section class="content"><div class="inventory-row">${img(assets.armor, '玄铁战甲')}<div><strong class="quality-orange">玄铁战甲 +8</strong><span>已锁定，不可误分解</span></div><button class="minor-button">取出</button></div><div class="inventory-row">${img(assets.inheritStone, '继承石')}<div><strong>继承石 ×12</strong><span>材料仓库</span></div><button class="minor-button">取出</button></div><div class="action-row"><button class="primary-button" data-screen="warehouseTempStorage">临时区入库</button><button class="ghost-button" data-screen="warehouseExpand">扩容</button></div></section>
    `, 'bag'),
  },

  vip: {
    id: 'UI-038',
    title: 'VIP、月卡、称号与时装',
    priority: 'P2',
    summary: '展示VIP权益、月卡领取、称号佩戴和时装衣柜，高阶权益早期可隐藏或置灰。',
    flow: ['查看VIP等级', '领取每日权益', '购买月卡或战令', '切换称号/时装', '刷新角色展示'],
    states: ['权益可领', '已领取', '高阶隐藏', '称号佩戴', '时装未拥有'],
    html: () => screenShell(`
      ${hero(assets.monthly, 'VIP V2', '累充 ￥6 · 下一档还差 ￥24 · 月卡未激活', { compact: true })}
      <section class="content"><div class="stat-grid"><div class="stat-box"><b>20</b><span>连击上限</span></div><div class="stat-box"><b>+20</b><span>背包</span></div><div class="stat-box"><b>0</b><span>副本次数</span></div></div><div class="shop-card" style="margin-top:10px"><img src="${assets.monthly}" alt="月卡" /><div class="shop-card-body"><h3>月卡 ￥30/月</h3><p>自动连击、真气消耗降低、离线收益提升。</p><button class="primary-button" data-screen="payment">购买</button></div></div><div class="action-row"><button class="ghost-button" data-screen="vipBenefitDetail">权益详情</button><button class="ghost-button" data-screen="monthlyClaim">月卡领取</button></div><div class="action-row"><button class="ghost-button" data-screen="titleSelect">称号</button><button class="ghost-button" data-screen="outfitWardrobe">时装衣柜</button></div></section>
    `, 'shop'),
  },

  adminLogin: {
    id: 'AD-001',
    title: '后台登录与RBAC',
    priority: 'P0',
    summary: '后台登录校验账号、密码、MFA和角色权限，敏感操作必须二次确认。',
    flow: ['输入账号密码', 'MFA校验', '加载角色权限', '进入对应菜单', '权限不足拦截'],
    states: ['MFA失败', '权限不足', '只读角色', '会话过期', '敏感操作二次确认'],
    html: () => `
      <article class="screen admin-screen"><header class="admin-header"><p class="eyebrow">Admin Login</p><h2>后台登录</h2><p class="subtext">超级管理员 / 运营 / 客服 / 只读</p></header><section class="content"><div class="section-panel light"><div class="admin-row"><span class="quality-tag blue">账号</span><div><strong>ops_admin</strong><span>需要MFA动态码</span></div><span>RBAC</span></div><div class="admin-row"><span class="quality-tag orange">MFA</span><div><strong>******</strong><span>敏感操作二次校验</span></div><span>required</span></div><button class="primary-button" data-screen="admin">登录后台</button></div></section></article>
    `,
  },

  adminCs: {
    id: 'AD-005',
    title: '客服工单',
    priority: 'P0',
    summary: '客服工单支持支付、资产、交易、活动、封禁申诉等分类，并串联GM草案。',
    flow: ['搜索工单', '查询证据日志', '选择处理结论', '必要时生成GM草案', '回复并关闭'],
    states: ['待处理', '处理中', '二审', '已解决', '已关闭'],
    html: () => `
      <article class="screen admin-screen">
        <header class="admin-header"><p class="eyebrow">Customer Support</p><h2>客服工单</h2><p class="subtext">支付、资产、交易、封禁申诉统一入口</p></header>
        <section class="content">
          <div class="admin-row"><span class="quality-tag orange">待处理</span><div><strong>T20260505001 支付未到账</strong><span>订单 P202605050001 · paid未delivered</span></div><button class="minor-button" type="button" data-screen="adminPayment">查订单</button></div>
          <div class="admin-row"><span class="quality-tag blue">资产</span><div><strong>背包满奖励未见</strong><span>需查询邮件和资产流水</span></div><button class="minor-button" type="button" data-screen="adminGm">查资产</button></div>
          <div class="action-row"><button class="primary-button" type="button" data-screen="adminGm">生成GM草案</button><button class="ghost-button" type="button" data-screen="admin">返回看板</button></div>
        </section>
      </article>
    `,
  },

  adminActivity: {
    id: 'AD-007',
    title: '活动与A/B实验',
    priority: 'P1',
    summary: '活动和实验配置展示样本量、显著性、护栏指标、暂停/扩量/报告动作。',
    flow: ['创建实验', '分配样本', '监控核心指标', '检查护栏', '扩量或回滚'],
    states: ['观察中', '显著提升', '护栏恶化', '暂停', '生成报告'],
    html: () => `
      <article class="screen admin-screen"><header class="admin-header"><p class="eyebrow">A/B Experiment</p><h2>魔潮 vs 铁匠铺订单</h2><p class="subtext">50/50 · 每组1200人 · 观察中</p></header><section class="content"><div class="admin-grid"><div class="admin-metric"><b>+2.1%</b><span>D7留存差异</span></div><div class="admin-metric"><b>p=0.12</b><span>显著性</span></div><div class="admin-metric"><b>0.8%</b><span>崩溃率</span></div><div class="admin-metric"><b>￥0.18</b><span>DAU成本</span></div></div><div class="action-row" style="margin-top:10px"><button class="primary-button" data-screen="admin">生成报告</button><button class="ghost-button" data-screen="admin">暂停实验</button></div></section></article>
    `,
  },

  adminEconomy: {
    id: 'AD-008',
    title: '经济监控与风控',
    priority: 'P1',
    summary: '经济看板监控仙玉、灵石、橙装、交易税、异常账号和工作室风险。',
    flow: ['查看经济日报', '识别红黄灯', '定位异常来源', '冻结配置或账号', '生成处理记录'],
    states: ['绿灯', '黄灯', '红灯', '冻结配置', '异常账号'],
    html: () => `
      <article class="screen admin-screen"><header class="admin-header"><p class="eyebrow">Economy Risk</p><h2>经济与风控</h2><p class="subtext">交易税、橙装库存、非绑仙玉监控</p></header><section class="content"><div class="admin-grid"><div class="admin-metric"><b>+18%</b><span>非绑仙玉日环比</span></div><div class="admin-metric"><b>黄灯</b><span>橙装新增</span></div><div class="admin-metric"><b>6</b><span>低价冻结交易</span></div><div class="admin-metric"><b>3</b><span>高频封禁</span></div></div><div class="action-row" style="margin-top:10px"><button class="primary-button" data-screen="admin">生成经济日报</button><button class="ghost-button" data-screen="trade">查看交易</button></div></section></article>
    `,
  },

  adminReport: {
    id: 'AD-009',
    title: '举报与内容安全',
    priority: 'P1',
    summary: '处理聊天举报、交易举报、广告刷屏、诈骗和敏感词命中，支持禁言、封禁和词库更新。',
    flow: ['查看举报', '比对过滤前后内容', '命中规则判断', '执行禁言/封禁/驳回', '写审计日志'],
    states: ['待处理', '自动命中', '禁言', '封禁', '驳回'],
    html: () => `
      <article class="screen admin-screen"><header class="admin-header"><p class="eyebrow">Content Safety</p><h2>举报处理</h2><p class="subtext">聊天广告 / 交易欺诈 / 外链诱导</p></header><section class="content"><div class="admin-row"><span class="quality-tag orange">命中</span><div><strong>世界频道广告</strong><span>过滤前包含外链与诱导加群文本</span></div><button class="minor-button" data-screen="adminAudit">禁言</button></div><div class="admin-row"><span class="quality-tag purple">交易</span><div><strong>低价转移举报</strong><span>成交价低于参考价30%</span></div><button class="minor-button" data-screen="adminEconomy">冻结</button></div><button class="primary-button" data-screen="adminAudit">加入词库并审计</button></section></article>
    `,
  },

  adminAudit: {
    id: 'AD-010',
    title: '审计日志',
    priority: 'P0',
    summary: '展示配置发布、GM补偿、封禁、补单和活动操作记录，普通管理员不可删除。',
    flow: ['筛选操作类型', '查看操作人和目标', '导出审计记录', '追溯资产前后摘要', '只读不可删除'],
    states: ['不可删除', '导出', '高风险', '审批链', '版本快照'],
    html: () => `
      <article class="screen admin-screen"><header class="admin-header"><p class="eyebrow">Audit Log</p><h2>审计日志</h2><p class="subtext">配置、GM、支付、封禁全链路</p></header><section class="content"><div class="admin-row"><span class="quality-tag orange">高</span><div><strong>admin 发布 cfg_20260505_01</strong><span>掉落配置 · 灰度5% · reviewer: lead</span></div><span>10:20</span></div><div class="admin-row"><span class="quality-tag blue">中</span><div><strong>cs01 补偿 R1000123</strong><span>首充礼包补发 · 二审通过</span></div><span>10:32</span></div><div class="action-row"><button class="primary-button" data-screen="admin">导出审计</button><button class="ghost-button" data-screen="adminConfig">查看版本</button></div></section></article>
    `,
  },
});

const extraScreenDefinitions = [
  ['pageCatalog', '页面清单', 'PX-000', '完整页面清单', 'P0', '按模块汇总 100+ 原型页面，用于评审时核对页面覆盖、入口和跳转。', assets.forgeKeyart, 'home', 'home'],
  ['maintenance', '维护公告', 'UI-001A', '维护公告', 'P0', '启动阶段展示维护窗口、预计恢复时间和重试入口。', assets.forgeKeyart, 'home', 'login'],
  ['versionUpdate', '版本更新', 'UI-001B', '版本更新', 'P0', '处理配置版本不兼容、资源热更新和强更提示。', assets.forgeKeyart, 'home', 'login'],
  ['realNameForm', '实名表单', 'UI-003A', '实名表单', 'P0', '补录姓名、证件信息和平台实名 SDK 状态。', assets.forestMap, 'home', 'createRole'],
  ['minorLimit', '未成年限制', 'UI-003B', '未成年限制提示', 'P0', '展示时段、时长和充值限额拦截结果。', assets.forestMap, 'home', 'home'],
  ['nameCheck', '名称校验', 'UI-004A', '角色名称校验', 'P0', '处理名称为空、重复、敏感词和创建失败重试。', assets.forgeKeyart, 'home', 'createRole'],
  ['guideReward', '引导奖励', 'UI-006A', '新手引导奖励', 'P0', '展示步骤奖励、背包满转邮件和跳过确认。', assets.forgeKeyart, 'home', 'home'],
  ['forgeEntryCheck', '熔炉校验', 'UI-007A', '熔炉进入校验', 'P0', '进入熔炉前校验真气、次数、灰度和服务端 run 创建。', assets.forgeKeyart, 'home', 'forge'],
  ['forgeWeakNetwork', '熔炉弱网', 'UI-007B', '熔炉弱网重试', 'P0', '弱网时保留本地反馈并查询服务端最终结算。', assets.forgeKeyart, 'home', 'forge'],
  ['forgeRunResult', '熔炉结果', 'UI-009A', '熔炉结算明细', 'P0', '展示经验、材料、装备和资产流水。', assets.forgeKeyart, 'home', 'loot'],
  ['forgeTempLoot', '临时掉落', 'UI-009B', '临时掉落区', 'P0', '背包满时暂存装备，支持清理后领取或转邮件。', assets.tradeKeyart, 'bag', 'bag'],
  ['forgeBuildHistory', '构筑历史', 'UI-008A', '构筑历史', 'P1', '展示本轮三选一记录和推荐原因。', assets.buildKeyart, 'home', 'forge'],
  ['forgeSharePreview', '分享预览', 'UI-016A', '分享卡预览', 'P0', '发送前检查长词条换行、合规文案和来源场景。', assets.buildKeyart, 'home', 'share'],
  ['equipmentCompare', '装备对比', 'UI-010A', '装备对比', 'P0', '对比当前装备、推荐替换、战力变化和流派激活。', assets.buildKeyart, 'equipment', 'equipDetail'],
  ['equipmentLock', '装备锁定', 'UI-010B', '装备锁定状态', 'P0', '展示交易锁、继承保护、上架锁和可解除时间。', assets.buildKeyart, 'equipment', 'equipment'],
  ['refineConfirm', '淬炼确认', 'UI-013A', '高阶淬炼确认', 'P0', '展示成功率、祝福值、消耗和二次确认。', assets.buildKeyart, 'equipment', 'refine'],
  ['refineResult', '淬炼结果', 'UI-013B', '淬炼结果', 'P0', '展示成功、失败、祝福值变化和资产流水。', assets.buildKeyart, 'equipment', 'equipment'],
  ['inheritSelect', '继承选择', 'UI-014A', '继承源目标选择', 'P0', '选择源装备与目标装备并预校验部位、品质和锁定状态。', assets.buildKeyart, 'equipment', 'inherit'],
  ['inheritConfirm', '继承确认', 'UI-014B', '继承二次确认', 'P0', '展示继承结果、消耗、源装备处理和交易锁变化。', assets.buildKeyart, 'equipment', 'equipment'],
  ['decomposeBatch', '批量分解', 'UI-015A', '批量分解预览', 'P0', '展示批量选择、高价值排除和材料返还。', assets.tradeKeyart, 'bag', 'decompose'],
  ['decomposeConfirm', '分解确认', 'UI-015B', '高价值分解确认', 'P0', '紫装以上分解需要二次确认和锁定校验。', assets.tradeKeyart, 'bag', 'bag'],
  ['warehouseExpand', '仓库扩容', 'UI-037A', '仓库扩容确认', 'P1', '展示扩容档位、消耗和容量变化。', assets.tradeKeyart, 'bag', 'warehouse'],
  ['warehouseTempStorage', '临时区入库', 'UI-037B', '临时掉落转仓库', 'P1', '把临时掉落区物品转存仓库或邮件。', assets.tradeKeyart, 'bag', 'warehouse'],
  ['skillDetail', '技能详情', 'UI-021A', '技能详情', 'P1', '查看技能触发条件、战报模板和升级收益。', assets.tideKeyart, 'equipment', 'skill'],
  ['skillUpgradeConfirm', '技能升级确认', 'UI-021B', '技能升级确认', 'P1', '校验修为、铜币和职业限制后升级。', assets.tideKeyart, 'equipment', 'skill'],
  ['rebirthConfirm', '渡劫确认', 'UI-022A', '转生渡劫确认', 'P1', '展示成功率、护符、材料和失败规则。', assets.skyMap, 'equipment', 'rebirth'],
  ['rebirthResult', '渡劫结果', 'UI-022B', '转生结果', 'P1', '刷新境界、属性、地图和连击上限。', assets.skyMap, 'equipment', 'equipment'],
  ['gemSelect', '宝石选择', 'UI-023A', '元素宝石选择', 'P1', '选择孔位、宝石和职业/部位限制。', assets.seaMap, 'equipment', 'element'],
  ['gemMerge', '宝石合成', 'UI-023B', '宝石合成', 'P1', '批量合成低级宝石并刷新元素属性。', assets.seaMap, 'equipment', 'element'],
  ['qiRecovery', '真气恢复', 'UI-023C', '真气恢复说明', 'P1', '说明真气恢复、消耗降低和付费权益叠加。', assets.seaMap, 'equipment', 'element'],
  ['outfitWardrobe', '时装衣柜', 'UI-038A', '称号与时装衣柜', 'P2', '切换称号、时装和角色展示边框。', assets.monthly, 'shop', 'vip'],
  ['dungeonSelect', '副本选择', 'UI-025A', '副本层级选择', 'P1', '选择副本、层级、次数和门票。', assets.demonMap, 'dungeon', 'dungeon'],
  ['dungeonStrategy', '副本策略', 'UI-026A', '副本策略选择', 'P1', '选择稳健、爆发、省真气策略后进入战斗。', assets.demonMap, 'dungeon', 'dungeonRun'],
  ['bossRank', 'BOSS排行', 'UI-027A', '世界BOSS排行', 'P1', '展示伤害贡献、个人排名和奖励预览。', assets.frostBoss, 'dungeon', 'boss'],
  ['bossReward', 'BOSS奖励', 'UI-027B', '世界BOSS奖励', 'P1', '展示参与奖、排名奖和邮件兜底。', assets.frostBoss, 'dungeon', 'loot'],
  ['tideLoading', '魔潮加载', 'UI-028A', '魔潮分包加载', 'P1', '检查资源包、低特效和失败降级。', assets.tideKeyart, 'dungeon', 'tide'],
  ['tideSkillChoice', '魔潮技能选择', 'UI-028B', '魔潮技能三选一', 'P1', '短局升级节点选择技能或增益。', assets.tideKeyart, 'dungeon', 'tide'],
  ['smithOrderDetail', '订单详情', 'UI-029A', '铁匠铺订单详情', 'P1', '展示材料缺口、装备来源和奖励。', assets.smithKeyart, 'dungeon', 'smith'],
  ['smithDeliverConfirm', '交付确认', 'UI-029B', '订单交付确认', 'P1', '交付绑定材料并刷新活跃度。', assets.smithKeyart, 'dungeon', 'smith'],
  ['dailyTaskDetail', '任务详情', 'UI-030A', '日常任务详情', 'P1', '查看任务进度、前往入口和奖励。', assets.battlePass, 'home', 'daily'],
  ['signInCalendar', '签到日历', 'UI-030B', '签到日历', 'P1', '展示七日、月签到和补签状态。', assets.battlePass, 'home', 'daily'],
  ['battlePassRewards', '战令奖励', 'UI-030C', '战令奖励轨道', 'P1', '展示免费轨、高级轨、赛季结束补发。', assets.battlePass, 'shop', 'vip'],
  ['achievementDetail', '成就详情', 'UI-030D', '成就详情', 'P1', '展示长期目标、奖励和分享入口。', assets.chest, 'home', 'daily'],
  ['offlineConfirm', '离线领取', 'UI-031A', '离线收益领取确认', 'P1', '确认领取、背包满兜底和月卡加成。', assets.forgeKeyart, 'home', 'home'],
  ['mailDetail', '邮件详情', 'UI-019A', '邮件详情', 'P0', '查看邮件正文、附件、来源和过期时间。', assets.guildKeyart, 'social', 'mail'],
  ['mailBatchClaim', '批量领取', 'UI-019B', '邮件批量领取', 'P0', '货币直接入账，物品在背包不足时保留。', assets.guildKeyart, 'social', 'mail'],
  ['mailExpired', '过期邮件', 'UI-019C', '邮件过期记录', 'P0', '查看已过期附件和客服可查记录。', assets.guildKeyart, 'social', 'mail'],
  ['friendSearch', '好友搜索', 'UI-033A', '好友搜索', 'P1', '按角色ID或昵称搜索并发起申请。', assets.guildKeyart, 'social', 'friends'],
  ['friendRequest', '好友申请', 'UI-033B', '好友申请处理', 'P1', '同意、拒绝、拉黑和私聊限制提示。', assets.guildKeyart, 'social', 'friends'],
  ['privateChat', '好友私聊', 'UI-033C', '好友私聊', 'P1', '与好友进行一对一聊天，敏感词、频控、未成年人限制和举报入口保持可见。', assets.guildKeyart, 'social', 'friends'],
  ['guildApply', '申请行会', 'UI-034A', '行会申请/创建', 'P1', '申请加入或创建行会并校验条件。', assets.guildKeyart, 'social', 'guild'],
  ['guildShop', '行会商店', 'UI-034B', '行会商店', 'P1', '使用行会贡献兑换材料和赛季道具。', assets.guildKeyart, 'social', 'guild'],
  ['guildMemberManage', '成员管理', 'UI-034C', '行会成员管理', 'P1', '审批申请、调整职位和发布公告。', assets.guildKeyart, 'social', 'guild'],
  ['rankDetail', '排行详情', 'UI-035A', '排行榜角色详情', 'P1', '查看榜单玩家装备、流派、行会信息。', assets.skyMap, 'social', 'rank'],
  ['seasonSnapshot', '赛季快照', 'UI-035B', '赛季榜单快照', 'P1', '展示结算中、已归档和奖励状态。', assets.skyMap, 'social', 'rank'],
  ['tradeSearch', '交易搜索', 'UI-036B', '交易搜索筛选', 'P1', '按品质、部位、等级、价格和流派筛选商品。', assets.tradeKeyart, 'social', 'trade'],
  ['tradeFilter', '高级筛选', 'UI-036C', '交易高级筛选', 'P1', '保存筛选条件并排序展示市场列表。', assets.tradeKeyart, 'social', 'tradeSearch'],
  ['tradeItemDetail', '物品详情', 'UI-036D', '交易物品详情查看', 'P1', '查看装备属性、词条、绑定状态、卖家和价格风险。', assets.tradeKeyart, 'social', 'tradeConfirm'],
  ['tradeMyListings', '我的寄售', 'UI-036E', '我的寄售', 'P1', '查看上架中、已售出、已过期和风控冻结商品。', assets.tradeKeyart, 'social', 'trade'],
  ['tradeListItem', '上架物品', 'UI-036F', '上架物品', 'P1', '从背包选择非绑定物品并进入价格设置。', assets.tradeKeyart, 'social', 'tradePriceReference'],
  ['tradePriceReference', '价格参考', 'UI-036G', '价格参考', 'P1', '展示系统参考价、最低价、最高价和税费预估。', assets.tradeKeyart, 'social', 'tradeListingConfirm'],
  ['tradeListingConfirm', '上架确认', 'UI-036H', '上架确认', 'P1', '二次确认摊位费、税费、价格带和交易锁。', assets.tradeKeyart, 'social', 'tradeListingSuccess'],
  ['tradeListingSuccess', '上架成功', 'UI-036I', '上架成功', 'P1', '商品进入交易列表并写交易流水。', assets.tradeKeyart, 'social', 'tradeMyListings'],
  ['tradeListingExpired', '过期下架', 'UI-036J', '过期下架', 'P1', '24小时未售出自动下架并邮件通知。', assets.tradeKeyart, 'social', 'tradeSellerMail'],
  ['tradeRiskHold', '风控冻结', 'UI-036K', '风控冻结', 'P1', '异常价格或关联账号命中后冻结购买和下架。', assets.tradeKeyart, 'social', 'tradeMyListings'],
  ['tradeSellerMail', '卖家邮件', 'UI-036L', '卖家收入邮件', 'P1', '成交收入扣税后通过邮件到账。', assets.tradeKeyart, 'social', 'mail'],
  ['tradeHistory', '交易记录', 'UI-036M', '交易成交记录', 'P1', '查看购买、出售、下架、过期和冻结记录。', assets.tradeKeyart, 'social', 'tradeTaxDetail'],
  ['tradeTaxDetail', '税费明细', 'UI-036N', '交易税费明细', 'P1', '展示成交税、摊位费、收入和资产流水。', assets.tradeKeyart, 'social', 'tradeHistory'],
  ['vipBenefitDetail', 'VIP权益详情', 'UI-038B', 'VIP权益详情', 'P2', '查看连击上限、背包、离线收益和副本次数。', assets.monthly, 'shop', 'vip'],
  ['monthlyClaim', '月卡领取', 'UI-038C', '月卡每日领取', 'P2', '领取月卡每日资源和离线加成。', assets.monthly, 'shop', 'vip'],
  ['titleSelect', '称号选择', 'UI-038D', '称号选择', 'P2', '切换称号、属性和排行榜展示。', assets.monthly, 'shop', 'outfitWardrobe'],
  ['adminMfa', 'MFA校验', 'AD-001A', '后台MFA校验', 'P0', '输入二次验证码并加载角色权限。', assets.forgeKeyart, 'home', 'admin'],
  ['adminNoPermission', '权限不足', 'AD-001B', '后台权限不足', 'P0', '无模块权限时展示403和申请路径。', assets.forgeKeyart, 'home', 'adminLogin'],
  ['adminConfigDiff', '配置Diff', 'AD-003A', '配置Diff预览', 'P0', '展示字段级差异和风险等级。', assets.forgeKeyart, 'home', 'adminConfig'],
  ['adminConfigSimulation', '经济仿真', 'AD-003B', '经济仿真结果', 'P0', '展示7日/30日仿真和红黄灯。', assets.forgeKeyart, 'home', 'adminConfig'],
  ['adminConfigRollback', '配置回滚', 'AD-003C', '配置回滚确认', 'P0', '选择版本并二次确认回滚。', assets.forgeKeyart, 'home', 'adminConfig'],
  ['adminOrderDetail', '订单详情', 'AD-004A', '后台订单详情', 'P0', '查看订单状态机、回调和发货记录。', assets.forgeKeyart, 'home', 'adminPayment'],
  ['adminManualReissue', '手动补单', 'AD-004B', '手动补单确认', 'P0', '校验幂等后手动重试发货。', assets.forgeKeyart, 'home', 'adminPayment'],
  ['adminTicketDetail', '工单详情', 'AD-005A', '客服工单详情', 'P0', '查看玩家描述、证据和处理记录。', assets.forgeKeyart, 'home', 'adminCs'],
  ['adminGmApproval', 'GM审批', 'AD-006A', 'GM补偿审批', 'P0', '高价值补偿进入二审审批链。', assets.forgeKeyart, 'home', 'adminGm'],
  ['adminAssetLedger', '资产流水', 'AD-006B', '玩家资产流水', 'P0', '追踪支付、交易、邮件、GM补偿资产变化。', assets.forgeKeyart, 'home', 'adminGm'],
  ['adminEventCreate', '创建活动', 'AD-007A', '创建活动', 'P1', '配置活动时间、人群、奖励和文案key。', assets.forgeKeyart, 'home', 'adminActivity'],
  ['adminAbReport', '实验报告', 'AD-007B', 'A/B实验报告', 'P1', '查看显著性、护栏和扩量建议。', assets.forgeKeyart, 'home', 'adminActivity'],
  ['adminRiskDetail', '风险详情', 'AD-008A', '风控详情', 'P1', '查看异常交易、设备指纹和处理建议。', assets.forgeKeyart, 'home', 'adminEconomy'],
  ['adminReportDetail', '举报详情', 'AD-009A', '举报详情', 'P1', '查看聊天/交易举报证据和处罚动作。', assets.forgeKeyart, 'home', 'adminReport'],
  ['adminAuditDetail', '审计详情', 'AD-010A', '审计日志详情', 'P0', '查看操作人、目标、审批链和前后状态。', assets.forgeKeyart, 'home', 'adminAudit'],
];

Object.assign(
  screens,
  Object.fromEntries(
    extraScreenDefinitions.map(([key, label, id, title, priority, summary, image, nav, back]) => [
      key,
      prototypeScreen({
        id,
        title,
        priority,
        summary,
        image,
        nav,
        flow: ['进入页面', '查看关键数据', '完成确认或处理', '写入状态记录', '返回上一流程'],
        states: ['默认', '处理中', '成功', '失败', '弱网/权限限制'],
        primary: [back, '返回流程'],
        secondary: key === 'pageCatalog' ? [] : [[back, '返回', '回到所属模块']],
        rows: [
          ['页面编号', id],
          ['模块', nav === 'social' ? '社交/交易' : nav === 'shop' ? '商业化' : nav === 'equipment' ? '养成' : nav === 'dungeon' ? '副本活动' : nav === 'bag' ? '背包仓库' : nav === 'home' ? '全局/后台' : '玩家端'],
          ['入口校验', '已纳入原型路由检查'],
        ],
      }),
    ]),
  ),
);

Object.assign(
  screens,
  Object.fromEntries(
    extraScreenDefinitions
      .filter(([key]) => key !== 'pageCatalog')
      .map(([key, label, id, title, priority, summary, image, nav, back]) => [
        key,
        richExtraScreen({ key, label, id, title, priority, summary, image, nav, back }),
      ]),
  ),
);

screens.pageCatalog.html = () => screenShell(`
  ${hero(assets.forgeKeyart, '完整页面清单', '一级页面、二级页面和关键状态页统一核对', { compact: true })}
  <section class="content">
    <div class="section-panel light">
      <div class="section-head"><h3>页面总览</h3><span>${Object.keys(screens).length} 页</span></div>
      <p class="subtext">用于检查所有模块的页面结构、入口和状态页是否完整。重点交易行子页面已在交易模块内提供直接入口。</p>
    </div>
    ${featureGrid(extraScreenDefinitions.filter(([key]) => key !== 'pageCatalog').map(([key, label, id]) => [key, label, id]))}
  </section>
`, 'home');

const screenCatalog = [
  ['pageCatalog', '清单'],
  ['launch', '启动'],
  ['login', '登录'],
  ['compliance', '实名'],
  ['createRole', '创建角色'],
  ['guide', '新手'],
  ['home', '主界面'],
  ['forge', '熔炉'],
  ['choice', '三选一'],
  ['loot', '结算'],
  ['equipDetail', '装备详情'],
  ['equipment', '装备'],
  ['bag', '背包'],
  ['refine', '淬炼'],
  ['inherit', '继承'],
  ['decompose', '分解'],
  ['share', '分享卡'],
  ['skill', '技能'],
  ['rebirth', '转生'],
  ['element', '元素'],
  ['map', '地图'],
  ['dungeon', '副本'],
  ['dungeonRun', '副本战斗'],
  ['boss', 'BOSS'],
  ['tide', '魔潮'],
  ['smith', '订单'],
  ['daily', '日常'],
  ['offline', '离线'],
  ['social', '社交'],
  ['mail', '邮件'],
  ['friends', '好友'],
  ['guild', '行会'],
  ['rank', '排行'],
  ['trade', '交易行'],
  ['tradeConfirm', '交易确认'],
  ['warehouse', '仓库'],
  ['shop', '商城'],
  ['payment', '支付'],
  ['vip', 'VIP/称号'],
  ['settings', '设置客服'],
  ['adminLogin', '后台登录'],
  ['admin', '数据看板'],
  ['adminConfig', '配置'],
  ['adminPayment', '补单'],
  ['adminCs', '客服'],
  ['adminGm', 'GM'],
  ['adminActivity', '活动AB'],
  ['adminEconomy', '经济风控'],
  ['adminReport', '举报'],
  ['adminAudit', '审计'],
];

screenCatalog.push(...extraScreenDefinitions.filter(([key]) => key !== 'pageCatalog').map(([key, label]) => [key, label]));

const phoneScreen = document.querySelector('#phoneScreen');

function setActiveButtons(screenKey) {
  document.querySelectorAll('[data-screen]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.screen === screenKey);
  });
}

function render(screenKey) {
  const key = screens[screenKey] ? screenKey : 'home';
  const screen = screens[key];
  phoneScreen.innerHTML = screen.html();
  setActiveButtons(key);
  window.location.hash = key;
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-screen]');
  if (!target) return;
  render(target.dataset.screen);
});

window.addEventListener('hashchange', () => {
  const key = window.location.hash.replace('#', '');
  if (screens[key]) render(key);
});

window.__highFidelityPrototype = { screens, screenCatalog, render };

render(window.location.hash.replace('#', '') || 'home');
