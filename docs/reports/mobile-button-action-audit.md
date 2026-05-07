# Mobile Button Action Audit

Generated from `docs/prototypes/high-fidelity/app.js` and checked against `client/assets/script/game/mobile/mobilePrototypeData.ts`.

## Summary

| Metric | Value |
| --- | ---: |
| Prototype screens | 135 |
| Prototype player screens | 110 |
| Runtime player screens | 110 |
| Missing runtime player screens | 0 |
| Player buttons | 1116 |
| Player navigation buttons | 1103 |
| Player-to-player navigation implemented | 1085 |
| Player-to-admin navigation filtered | 18 |
| Prototype control buttons | 13 |
| Runtime control buttons implemented | 13 |
| Prototype control buttons pending behavior | 0 |
| Visible user action buttons after dedupe/filter | 343 |

## Top User Screens By Visible Actions

| Source | Title | Visible actions | Admin filtered | Controls |
| --- | --- | ---: | ---: | ---: |
| pageCatalog | 完整页面清单 | 70 | 15 | 0 |
| bag | 背包与临时掉落 | 10 | 0 | 4 |
| social | 社交、邮件与排行 | 10 | 1 | 0 |
| trade | 交易行与摆摊 | 8 | 0 | 0 |
| daily | 日常、签到、战令与成就 | 6 | 0 | 0 |
| equipment | 装备与流派 | 6 | 0 | 0 |
| home | 玩家主界面 | 6 | 0 | 0 |
| rank | 排行榜 | 6 | 0 | 0 |
| equipDetail | 装备详情与替换 | 5 | 0 | 0 |
| vip | VIP、月卡、称号与时装 | 5 | 0 | 0 |
| createRole | 创建角色 | 4 | 0 | 1 |
| dungeon | 副本与活动入口 | 4 | 0 | 0 |
| dungeonRun | 副本战斗与结算 | 4 | 0 | 3 |
| element | 元素与真气 | 4 | 0 | 0 |
| forgeTempLoot | 临时掉落区 | 4 | 0 | 0 |
| friends | 好友 | 4 | 0 | 0 |
| guild | 行会 | 4 | 0 | 0 |
| login | 登录与角色创建 | 4 | 0 | 0 |
| forge | 玄铁熔炉战斗 | 3 | 0 | 0 |
| mail | 邮件 | 3 | 0 | 0 |

## Button-Level Action Table

| Source | Title | Index | Button | Area | Kind | Target | Target Title | Runtime Status | User Runtime | Notes |
| --- | --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| login | 登录与角色创建 | 0 | 微信一键登录 | primary | navigation | compliance | 实名与防沉迷 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| login | 登录与角色创建 | 1 | 游客体验 | ghost | navigation | guide | 新手引导 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| login | 登录与角色创建 | 2 | 实名状态 | ghost | navigation | compliance | 实名与防沉迷 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| login | 登录与角色创建 | 3 | 选择 | minor | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| login | 登录与角色创建 | 4 | 选择 | minor | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| login | 登录与角色创建 | 5 | 选择 | minor | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 0 | 进入熔炉 | primary | navigation | forge | 玄铁熔炉战斗 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 1 | 页面清单 100+页面核对 | featureGrid | navigation | pageCatalog | 完整页面清单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 2 | 日常 签到/战令/成就 | featureGrid | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 3 | 离线收益 8小时收益待领 | featureGrid | navigation | offline | 离线收益 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 4 | 邮件 2封附件未领 | featureGrid | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 5 | 设置客服 实名/工单/低特效 | featureGrid | navigation | settings | 设置与客服反馈 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 6 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 7 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 8 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 9 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 10 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 11 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| home | 玩家主界面 | 12 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 0 | 选择熔炉祝福 | primary | navigation | choice | 三选一构筑 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 1 | 自动推进 | ghost | navigation | choice | 三选一构筑 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 2 | 退出结算 | ghost | navigation | loot | 掉落结算与分享 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 3 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 4 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 5 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 6 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 7 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 8 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forge | 玄铁熔炉战斗 | 9 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 0 | 确认推荐项 | primary | navigation | forge | 玄铁熔炉战斗 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| choice | 三选一构筑 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 0 | 装备对比 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 1 | 分享 | ghost | navigation | share | 装备分享卡 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| loot | 掉落结算与分享 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 0 | 保存图片 | primary | navigation | forgeSharePreview | 分享卡预览 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 1 | 发送好友 | ghost | navigation | social | 社交、邮件与排行 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| share | 装备分享卡 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 0 | 装备详情 | primary | navigation | equipDetail | 装备详情与替换 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 1 | 淬炼 | ghost | navigation | refine | 装备淬炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 2 | 技能 升级与战报预览 | featureGrid | navigation | skill | 技能系统 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 3 | 转生 渡劫/保护符 | featureGrid | navigation | rebirth | 角色属性与转生 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 4 | 元素 宝石/真气 | featureGrid | navigation | element | 元素与真气 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 5 | 仓库 存取与扩容 | featureGrid | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 6 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 7 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 8 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 9 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 10 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 11 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipment | 装备与流派 | 12 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 0 | 全部 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| bag | 背包与临时掉落 | 1 | 装备 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| bag | 背包与临时掉落 | 2 | 材料 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| bag | 背包与临时掉落 | 3 | 可交易 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| bag | 背包与临时掉落 | 4 | 查看 | minor | navigation | equipDetail | 装备详情与替换 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 5 | 分解 | minor | navigation | decompose | 分解与回收 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 6 | 使用 | minor | navigation | refine | 装备淬炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 7 | 仓库 | ghost | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 8 | 邮件兜底 | ghost | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 9 | 批量分解 | ghost | navigation | decompose | 分解与回收 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 10 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 11 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 12 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 13 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 14 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 15 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bag | 背包与临时掉落 | 16 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 0 | 使用神佑符 | ghost | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| refine | 装备淬炼 | 1 | 确认淬炼 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refine | 装备淬炼 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 0 | 前往 | minor | navigation | smith | 铁匠铺订单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 1 | 打开 | minor | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 2 | 前往 | minor | navigation | shop | 商城与商业化 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 3 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 4 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 5 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 6 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 7 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 8 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| map | 地图与NPC入口 | 9 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 0 | 挑战 | primary | navigation | boss | 世界BOSS | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 1 | 挑战 | ghost | navigation | dungeonSelect | 副本层级选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 2 | 进入 | ghost | navigation | tide | 魔潮试炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 3 | 查看订单 | ghost | navigation | smith | 铁匠铺订单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeon | 副本与活动入口 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 0 | 进入挑战 | primary | navigation | dungeon | 副本与活动入口 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| boss | 世界BOSS | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 0 | 继续试炼 | primary | navigation | tideSkillChoice | 魔潮技能三选一 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tide | 魔潮试炼 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 0 | 交付 | primary | navigation | smithOrderDetail | 铁匠铺订单详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 1 | 前往装备 | ghost | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smith | 铁匠铺订单 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 0 | 聊天 | segment | navigation | social | 社交、邮件与排行 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 1 | 行会 | segment | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 2 | 邮件 | segment | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 3 | 排行 | segment | navigation | rank | 排行榜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 4 | 举报 | minor | navigation | adminReportDetail | 举报详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| social | 社交、邮件与排行 | 5 | 领取 | minor | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 6 | 进入行会 | ghost | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 7 | 好友 申请/私聊/黑名单 | featureGrid | navigation | friends | 好友 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 8 | 排行榜 实时/赛季快照 | featureGrid | navigation | rank | 排行榜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 9 | 交易行 购买/寄售/风控 | featureGrid | navigation | trade | 交易行与摆摊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 10 | 客服 工单与反馈 | featureGrid | navigation | settings | 设置与客服反馈 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 11 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 12 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 13 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 14 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 15 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 16 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| social | 社交、邮件与排行 | 17 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 0 | 购买 | primary | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 1 | 购买 | ghost | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 2 | VIP权益 | ghost | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 3 | 战令任务 | ghost | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| shop | 商城与商业化 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 0 | 查询订单 | primary | navigation | shop | 商城与商业化 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 1 | 返回主界面 | ghost | navigation | home | 玩家主界面 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| payment | 支付结果与补单 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| launch | 启动加载 | 0 | 进入登录 | primary | navigation | login | 登录与角色创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 0 | 去认证 | primary | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| compliance | 实名与防沉迷 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| createRole | 创建角色 | 0 | 随机 | minor | navigation | nameCheck | 角色名称校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| createRole | 创建角色 | 1 | 创建 | minor | navigation | guide | 新手引导 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| createRole | 创建角色 | 2 | 选择 | minor | navigation | nameCheck | 角色名称校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| createRole | 创建角色 | 3 | 选择 | minor | navigation | nameCheck | 角色名称校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| createRole | 创建角色 | 4 | 选择 | minor | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| guide | 新手引导 | 0 | 进入熔炉 | primary | navigation | forge | 玄铁熔炉战斗 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guide | 新手引导 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 0 | 穿戴 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 1 | 淬炼 | ghost | navigation | refine | 装备淬炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 2 | 继承 | ghost | navigation | inherit | 装备继承 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 3 | 上架 | ghost | navigation | trade | 交易行与摆摊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 4 | 分享 | ghost | navigation | share | 装备分享卡 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 5 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 6 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 7 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 8 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 9 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 10 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipDetail | 装备详情与替换 | 11 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 0 | 确认继承 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inherit | 装备继承 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 0 | 确认分解 | primary | navigation | bag | 背包与临时掉落 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decompose | 分解与回收 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 0 | 升级 | minor | navigation | skillDetail | 技能详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 1 | 升级 | minor | navigation | skillUpgradeConfirm | 技能升级确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skill | 技能系统 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 0 | 渡劫转生 | primary | navigation | rebirthConfirm | 转生渡劫确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirth | 角色属性与转生 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 0 | 宝石合成 | primary | navigation | gemMerge | 宝石合成 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 1 | 宝石选择 | ghost | navigation | gemSelect | 元素宝石选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 2 | 真气恢复 | ghost | navigation | qiRecovery | 真气恢复说明 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 3 | 元素试炼 | ghost | navigation | dungeonRun | 副本战斗与结算 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| element | 元素与真气 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 0 | 稳健 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| dungeonRun | 副本战斗与结算 | 1 | 爆发 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| dungeonRun | 副本战斗与结算 | 2 | 省真气 | segment | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| dungeonRun | 副本战斗与结算 | 3 | 完成结算 | primary | navigation | loot | 掉落结算与分享 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonRun | 副本战斗与结算 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 0 | 日常 | segment | navigation | dailyTaskDetail | 日常任务详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 1 | 签到 | segment | navigation | signInCalendar | 签到日历 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 2 | 战令 | segment | navigation | battlePassRewards | 战令奖励轨道 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 3 | 成就 | segment | navigation | achievementDetail | 成就详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 4 | 领取 | minor | navigation | dailyTaskDetail | 日常任务详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 5 | 前往 | minor | navigation | boss | 世界BOSS | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 6 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 7 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 8 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 9 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 10 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 11 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| daily | 日常、签到、战令与成就 | 12 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 0 | 领取收益 | primary | navigation | home | 玩家主界面 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 1 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 2 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 3 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 4 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 5 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 6 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offline | 离线收益 | 7 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 0 | 详情 | minor | navigation | mailDetail | 邮件详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 1 | 详情 | minor | navigation | mailDetail | 邮件详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 2 | 一键领取 | primary | navigation | mailBatchClaim | 邮件批量领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 3 | 过期邮件 | ghost | navigation | mailExpired | 邮件过期记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mail | 邮件 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 0 | 实名 | minor | navigation | compliance | 实名与防沉迷 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 1 | 提交 | minor | navigation | adminGm | 客服工单与GM工具 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| settings | 设置与客服反馈 | 2 | 音效开关 | ghost | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| settings | 设置与客服反馈 | 3 | 低特效模式 | ghost | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| settings | 设置与客服反馈 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| settings | 设置与客服反馈 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 0 | 私聊 | minor | navigation | privateChat | 好友私聊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 1 | 留言 | minor | navigation | privateChat | 好友私聊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 2 | 好友搜索 | ghost | navigation | friendSearch | 好友搜索 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 3 | 申请列表 | ghost | navigation | friendRequest | 好友申请处理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friends | 好友 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 0 | 申请/签到 | primary | navigation | guildApply | 行会申请/创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 1 | 行会商店 | ghost | navigation | guildShop | 行会商店 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 2 | 行会魔渊 | ghost | navigation | dungeonRun | 副本战斗与结算 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 3 | 成员管理 | ghost | navigation | guildMemberManage | 行会成员管理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guild | 行会 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 0 | 战力 | segment | navigation | rankDetail | 排行榜角色详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 1 | 等级 | segment | navigation | rankDetail | 排行榜角色详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 2 | 财富 | segment | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 3 | 行会 | segment | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 4 | 查看 | minor | navigation | rankDetail | 排行榜角色详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 5 | 快照 | minor | navigation | seasonSnapshot | 赛季榜单快照 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 6 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 7 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 8 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 9 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 10 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 11 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rank | 排行榜 | 12 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 0 | 详情 | minor | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 1 | 查看 | minor | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 2 | 我的寄售 | ghost | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 3 | 上架物品 | ghost | navigation | tradeListItem | 上架物品 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 4 | 搜索筛选 品质/部位/价格 | featureGrid | navigation | tradeSearch | 交易搜索筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 5 | 成交记录 购买/售出/冻结 | featureGrid | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 6 | 风控冻结 异常交易审核 | featureGrid | navigation | tradeRiskHold | 风控冻结 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 7 | 收入邮件 扣税后到账 | featureGrid | navigation | tradeSellerMail | 卖家收入邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 8 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 9 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 10 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 11 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 12 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 13 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| trade | 交易行与摆摊 | 14 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 0 | 确认购买 | primary | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 1 | 返回详情 | ghost | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeConfirm | 交易购买确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 0 | 取出 | minor | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| warehouse | 仓库 | 1 | 取出 | minor | control | - | - | implemented-control | visible | runtime control is handled by MobilePrototypeApp state feedback |
| warehouse | 仓库 | 2 | 临时区入库 | primary | navigation | warehouseTempStorage | 临时掉落转仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 3 | 扩容 | ghost | navigation | warehouseExpand | 仓库扩容确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouse | 仓库 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 0 | 购买 | primary | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 1 | 权益详情 | ghost | navigation | vipBenefitDetail | VIP权益详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 2 | 月卡领取 | ghost | navigation | monthlyClaim | 月卡每日领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 3 | 称号 | ghost | navigation | titleSelect | 称号选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 4 | 时装衣柜 | ghost | navigation | outfitWardrobe | 称号与时装衣柜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 5 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 6 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 7 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 8 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 9 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 10 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vip | VIP、月卡、称号与时装 | 11 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 0 | 维护公告 UI-001A | featureGrid | navigation | maintenance | 维护公告 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 1 | 版本更新 UI-001B | featureGrid | navigation | versionUpdate | 版本更新 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 2 | 实名表单 UI-003A | featureGrid | navigation | realNameForm | 实名表单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 3 | 未成年限制 UI-003B | featureGrid | navigation | minorLimit | 未成年限制提示 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 4 | 名称校验 UI-004A | featureGrid | navigation | nameCheck | 角色名称校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 5 | 引导奖励 UI-006A | featureGrid | navigation | guideReward | 新手引导奖励 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 6 | 熔炉校验 UI-007A | featureGrid | navigation | forgeEntryCheck | 熔炉进入校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 7 | 熔炉弱网 UI-007B | featureGrid | navigation | forgeWeakNetwork | 熔炉弱网重试 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 8 | 熔炉结果 UI-009A | featureGrid | navigation | forgeRunResult | 熔炉结算明细 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 9 | 临时掉落 UI-009B | featureGrid | navigation | forgeTempLoot | 临时掉落区 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 10 | 构筑历史 UI-008A | featureGrid | navigation | forgeBuildHistory | 构筑历史 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 11 | 分享预览 UI-016A | featureGrid | navigation | forgeSharePreview | 分享卡预览 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 12 | 装备对比 UI-010A | featureGrid | navigation | equipmentCompare | 装备对比 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 13 | 装备锁定 UI-010B | featureGrid | navigation | equipmentLock | 装备锁定状态 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 14 | 淬炼确认 UI-013A | featureGrid | navigation | refineConfirm | 高阶淬炼确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 15 | 淬炼结果 UI-013B | featureGrid | navigation | refineResult | 淬炼结果 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 16 | 继承选择 UI-014A | featureGrid | navigation | inheritSelect | 继承源目标选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 17 | 继承确认 UI-014B | featureGrid | navigation | inheritConfirm | 继承二次确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 18 | 批量分解 UI-015A | featureGrid | navigation | decomposeBatch | 批量分解预览 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 19 | 分解确认 UI-015B | featureGrid | navigation | decomposeConfirm | 高价值分解确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 20 | 仓库扩容 UI-037A | featureGrid | navigation | warehouseExpand | 仓库扩容确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 21 | 临时区入库 UI-037B | featureGrid | navigation | warehouseTempStorage | 临时掉落转仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 22 | 技能详情 UI-021A | featureGrid | navigation | skillDetail | 技能详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 23 | 技能升级确认 UI-021B | featureGrid | navigation | skillUpgradeConfirm | 技能升级确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 24 | 渡劫确认 UI-022A | featureGrid | navigation | rebirthConfirm | 转生渡劫确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 25 | 渡劫结果 UI-022B | featureGrid | navigation | rebirthResult | 转生结果 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 26 | 宝石选择 UI-023A | featureGrid | navigation | gemSelect | 元素宝石选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 27 | 宝石合成 UI-023B | featureGrid | navigation | gemMerge | 宝石合成 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 28 | 真气恢复 UI-023C | featureGrid | navigation | qiRecovery | 真气恢复说明 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 29 | 时装衣柜 UI-038A | featureGrid | navigation | outfitWardrobe | 称号与时装衣柜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 30 | 副本选择 UI-025A | featureGrid | navigation | dungeonSelect | 副本层级选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 31 | 副本策略 UI-026A | featureGrid | navigation | dungeonStrategy | 副本策略选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 32 | BOSS排行 UI-027A | featureGrid | navigation | bossRank | 世界BOSS排行 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 33 | BOSS奖励 UI-027B | featureGrid | navigation | bossReward | 世界BOSS奖励 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 34 | 魔潮加载 UI-028A | featureGrid | navigation | tideLoading | 魔潮分包加载 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 35 | 魔潮技能选择 UI-028B | featureGrid | navigation | tideSkillChoice | 魔潮技能三选一 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 36 | 订单详情 UI-029A | featureGrid | navigation | smithOrderDetail | 铁匠铺订单详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 37 | 交付确认 UI-029B | featureGrid | navigation | smithDeliverConfirm | 订单交付确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 38 | 任务详情 UI-030A | featureGrid | navigation | dailyTaskDetail | 日常任务详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 39 | 签到日历 UI-030B | featureGrid | navigation | signInCalendar | 签到日历 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 40 | 战令奖励 UI-030C | featureGrid | navigation | battlePassRewards | 战令奖励轨道 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 41 | 成就详情 UI-030D | featureGrid | navigation | achievementDetail | 成就详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 42 | 离线领取 UI-031A | featureGrid | navigation | offlineConfirm | 离线收益领取确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 43 | 邮件详情 UI-019A | featureGrid | navigation | mailDetail | 邮件详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 44 | 批量领取 UI-019B | featureGrid | navigation | mailBatchClaim | 邮件批量领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 45 | 过期邮件 UI-019C | featureGrid | navigation | mailExpired | 邮件过期记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 46 | 好友搜索 UI-033A | featureGrid | navigation | friendSearch | 好友搜索 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 47 | 好友申请 UI-033B | featureGrid | navigation | friendRequest | 好友申请处理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 48 | 好友私聊 UI-033C | featureGrid | navigation | privateChat | 好友私聊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 49 | 申请行会 UI-034A | featureGrid | navigation | guildApply | 行会申请/创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 50 | 行会商店 UI-034B | featureGrid | navigation | guildShop | 行会商店 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 51 | 成员管理 UI-034C | featureGrid | navigation | guildMemberManage | 行会成员管理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 52 | 排行详情 UI-035A | featureGrid | navigation | rankDetail | 排行榜角色详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 53 | 赛季快照 UI-035B | featureGrid | navigation | seasonSnapshot | 赛季榜单快照 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 54 | 交易搜索 UI-036B | featureGrid | navigation | tradeSearch | 交易搜索筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 55 | 高级筛选 UI-036C | featureGrid | navigation | tradeFilter | 交易高级筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 56 | 物品详情 UI-036D | featureGrid | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 57 | 我的寄售 UI-036E | featureGrid | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 58 | 上架物品 UI-036F | featureGrid | navigation | tradeListItem | 上架物品 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 59 | 价格参考 UI-036G | featureGrid | navigation | tradePriceReference | 价格参考 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 60 | 上架确认 UI-036H | featureGrid | navigation | tradeListingConfirm | 上架确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 61 | 上架成功 UI-036I | featureGrid | navigation | tradeListingSuccess | 上架成功 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 62 | 过期下架 UI-036J | featureGrid | navigation | tradeListingExpired | 过期下架 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 63 | 风控冻结 UI-036K | featureGrid | navigation | tradeRiskHold | 风控冻结 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 64 | 卖家邮件 UI-036L | featureGrid | navigation | tradeSellerMail | 卖家收入邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 65 | 交易记录 UI-036M | featureGrid | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 66 | 税费明细 UI-036N | featureGrid | navigation | tradeTaxDetail | 交易税费明细 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 67 | VIP权益详情 UI-038B | featureGrid | navigation | vipBenefitDetail | VIP权益详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 68 | 月卡领取 UI-038C | featureGrid | navigation | monthlyClaim | 月卡每日领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 69 | 称号选择 UI-038D | featureGrid | navigation | titleSelect | 称号选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 70 | MFA校验 AD-001A | featureGrid | navigation | adminMfa | 后台MFA校验 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 71 | 权限不足 AD-001B | featureGrid | navigation | adminNoPermission | 后台权限不足 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 72 | 配置Diff AD-003A | featureGrid | navigation | adminConfigDiff | 配置Diff预览 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 73 | 经济仿真 AD-003B | featureGrid | navigation | adminConfigSimulation | 经济仿真结果 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 74 | 配置回滚 AD-003C | featureGrid | navigation | adminConfigRollback | 配置回滚确认 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 75 | 订单详情 AD-004A | featureGrid | navigation | adminOrderDetail | 后台订单详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 76 | 手动补单 AD-004B | featureGrid | navigation | adminManualReissue | 手动补单确认 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 77 | 工单详情 AD-005A | featureGrid | navigation | adminTicketDetail | 客服工单详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 78 | GM审批 AD-006A | featureGrid | navigation | adminGmApproval | GM补偿审批 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 79 | 资产流水 AD-006B | featureGrid | navigation | adminAssetLedger | 玩家资产流水 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 80 | 创建活动 AD-007A | featureGrid | navigation | adminEventCreate | 创建活动 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 81 | 实验报告 AD-007B | featureGrid | navigation | adminAbReport | A/B实验报告 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 82 | 风险详情 AD-008A | featureGrid | navigation | adminRiskDetail | 风控详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 83 | 举报详情 AD-009A | featureGrid | navigation | adminReportDetail | 举报详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 84 | 审计详情 AD-010A | featureGrid | navigation | adminAuditDetail | 审计日志详情 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| pageCatalog | 完整页面清单 | 85 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 86 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 87 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 88 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 89 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 90 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| pageCatalog | 完整页面清单 | 91 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 0 | 稍后重试 | primary | navigation | login | 登录与角色创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 1 | 查看更新 | ghost | navigation | versionUpdate | 版本更新 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| maintenance | 维护公告 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 0 | 更新完成 | primary | navigation | login | 登录与角色创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 1 | 维护公告 | ghost | navigation | maintenance | 维护公告 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| versionUpdate | 版本更新 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 0 | 提交实名 | primary | navigation | minorLimit | 未成年限制提示 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 1 | 返回创建 | ghost | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| realNameForm | 实名表单 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 0 | 我知道了 | primary | navigation | home | 玩家主界面 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 1 | 修改实名 | ghost | navigation | realNameForm | 实名表单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| minorLimit | 未成年限制提示 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 0 | 创建并进入 | primary | navigation | guide | 新手引导 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 1 | 重新输入 | ghost | navigation | createRole | 创建角色 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| nameCheck | 角色名称校验 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 0 | 领取奖励 | primary | navigation | home | 玩家主界面 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 1 | 背包满转邮件 | ghost | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guideReward | 新手引导奖励 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 0 | 模拟弱网 | primary | navigation | forgeWeakNetwork | 熔炉弱网重试 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 1 | 返回熔炉 | ghost | navigation | forge | 玄铁熔炉战斗 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeEntryCheck | 熔炉进入校验 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 0 | 查询结算 | primary | navigation | forgeRunResult | 熔炉结算明细 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 1 | 重新进入 | ghost | navigation | forgeEntryCheck | 熔炉进入校验 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeWeakNetwork | 熔炉弱网重试 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 0 | 查看掉落 | primary | navigation | forgeTempLoot | 临时掉落区 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 1 | 查看构筑 | ghost | navigation | choice | 三选一构筑 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeRunResult | 熔炉结算明细 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 0 | 入库 | minor | navigation | warehouseTempStorage | 临时掉落转仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 1 | 邮件 | minor | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 2 | 转入仓库 | primary | navigation | warehouseTempStorage | 临时掉落转仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 3 | 转邮件 | ghost | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 4 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 5 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 6 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 7 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 8 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 9 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeTempLoot | 临时掉落区 | 10 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 0 | 复用构筑 | primary | navigation | choice | 三选一构筑 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 1 | 分享预览 | ghost | navigation | forgeSharePreview | 分享卡预览 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeBuildHistory | 构筑历史 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 0 | 生成分享卡 | primary | navigation | share | 装备分享卡 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 1 | 返回历史 | ghost | navigation | forgeBuildHistory | 构筑历史 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| forgeSharePreview | 分享卡预览 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 0 | 替换装备 | primary | navigation | equipDetail | 装备详情与替换 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 1 | 查看锁定 | ghost | navigation | equipmentLock | 装备锁定状态 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentCompare | 装备对比 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 0 | 返回装备 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 1 | 存入仓库 | ghost | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| equipmentLock | 装备锁定状态 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 0 | 确认淬炼 | primary | navigation | refineResult | 淬炼结果 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 1 | 取消 | ghost | navigation | refine | 装备淬炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineConfirm | 高阶淬炼确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 0 | 查看装备 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 1 | 继续淬炼 | ghost | navigation | refineConfirm | 高阶淬炼确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| refineResult | 淬炼结果 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 0 | 下一步 | primary | navigation | inheritConfirm | 继承二次确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 1 | 返回继承 | ghost | navigation | inherit | 装备继承 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritSelect | 继承源目标选择 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 0 | 完成继承 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 1 | 重选装备 | ghost | navigation | inheritSelect | 继承源目标选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| inheritConfirm | 继承二次确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 0 | 批量分解 | primary | navigation | decomposeConfirm | 高价值分解确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 1 | 返回背包 | ghost | navigation | bag | 背包与临时掉落 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeBatch | 批量分解预览 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 0 | 确认分解 | primary | navigation | bag | 背包与临时掉落 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 1 | 重新选择 | ghost | navigation | decomposeBatch | 批量分解预览 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| decomposeConfirm | 高价值分解确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 0 | 确认扩容 | primary | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 1 | 购买仙玉 | ghost | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseExpand | 仓库扩容确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 0 | 入库完成 | primary | navigation | warehouse | 仓库 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 1 | 返回临时区 | ghost | navigation | forgeTempLoot | 临时掉落区 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| warehouseTempStorage | 临时掉落转仓库 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 0 | 升级技能 | primary | navigation | skillUpgradeConfirm | 技能升级确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 1 | 返回技能 | ghost | navigation | skill | 技能系统 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillDetail | 技能详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 0 | 确认升级 | primary | navigation | skill | 技能系统 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 1 | 查看详情 | ghost | navigation | skillDetail | 技能详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| skillUpgradeConfirm | 技能升级确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 0 | 开始渡劫 | primary | navigation | rebirthResult | 转生结果 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 1 | 返回转生 | ghost | navigation | rebirth | 角色属性与转生 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthConfirm | 转生渡劫确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 0 | 查看属性 | primary | navigation | equipment | 装备与流派 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 1 | 再次渡劫 | ghost | navigation | rebirthConfirm | 转生渡劫确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rebirthResult | 转生结果 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 0 | 镶嵌宝石 | primary | navigation | element | 元素与真气 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 1 | 去合成 | ghost | navigation | gemMerge | 宝石合成 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemSelect | 元素宝石选择 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 0 | 合成并选择 | primary | navigation | gemSelect | 元素宝石选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 1 | 返回元素 | ghost | navigation | element | 元素与真气 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| gemMerge | 宝石合成 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 0 | 返回元素 | primary | navigation | element | 元素与真气 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 1 | 查看月卡加成 | ghost | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| qiRecovery | 真气恢复说明 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 0 | 切换称号 | primary | navigation | titleSelect | 称号选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 1 | 返回VIP | ghost | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| outfitWardrobe | 称号与时装衣柜 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 0 | 选择策略 | primary | navigation | dungeonStrategy | 副本策略选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 1 | 返回副本 | ghost | navigation | dungeon | 副本与活动入口 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonSelect | 副本层级选择 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 0 | 进入战斗 | primary | navigation | dungeonRun | 副本战斗与结算 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 1 | 重选副本 | ghost | navigation | dungeonSelect | 副本层级选择 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dungeonStrategy | 副本策略选择 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 0 | 查看奖励 | primary | navigation | bossReward | 世界BOSS奖励 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 1 | 返回BOSS | ghost | navigation | boss | 世界BOSS | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossRank | 世界BOSS排行 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 0 | 奖励邮件 | primary | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 1 | 返回排行 | ghost | navigation | bossRank | 世界BOSS排行 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| bossReward | 世界BOSS奖励 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 0 | 加载完成 | primary | navigation | tideSkillChoice | 魔潮技能三选一 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 1 | 返回魔潮 | ghost | navigation | tide | 魔潮试炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideLoading | 魔潮分包加载 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 0 | 继续试炼 | primary | navigation | tide | 魔潮试炼 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 1 | 资源加载 | ghost | navigation | tideLoading | 魔潮分包加载 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tideSkillChoice | 魔潮技能三选一 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 0 | 交付订单 | primary | navigation | smithDeliverConfirm | 订单交付确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 1 | 返回铁匠铺 | ghost | navigation | smith | 铁匠铺订单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithOrderDetail | 铁匠铺订单详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 0 | 确认交付 | primary | navigation | smith | 铁匠铺订单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 1 | 查看详情 | ghost | navigation | smithOrderDetail | 铁匠铺订单详情 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| smithDeliverConfirm | 订单交付确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 0 | 前往完成 | primary | navigation | boss | 世界BOSS | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 1 | 返回日常 | ghost | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| dailyTaskDetail | 日常任务详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 0 | 签到领取 | primary | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 1 | 查看战令 | ghost | navigation | battlePassRewards | 战令奖励轨道 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| signInCalendar | 签到日历 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 0 | 领取奖励 | primary | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 1 | 解锁高级 | ghost | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| battlePassRewards | 战令奖励轨道 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 0 | 分享成就 | primary | navigation | share | 装备分享卡 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 1 | 返回成就 | ghost | navigation | daily | 日常、签到、战令与成就 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| achievementDetail | 成就详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 0 | 领取收益 | primary | navigation | home | 玩家主界面 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 1 | 背包满转邮件 | ghost | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| offlineConfirm | 离线收益领取确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 0 | 领取附件 | primary | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 1 | 批量领取 | ghost | navigation | mailBatchClaim | 邮件批量领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailDetail | 邮件详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 0 | 完成领取 | primary | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 1 | 过期记录 | ghost | navigation | mailExpired | 邮件过期记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailBatchClaim | 邮件批量领取 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 0 | 返回邮件 | primary | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 1 | 联系客服 | ghost | navigation | settings | 设置与客服反馈 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| mailExpired | 邮件过期记录 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 0 | 发送申请 | primary | navigation | friendRequest | 好友申请处理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 1 | 返回好友 | ghost | navigation | friends | 好友 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendSearch | 好友搜索 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 0 | 同意并私聊 | primary | navigation | privateChat | 好友私聊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 1 | 返回好友 | ghost | navigation | friends | 好友 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| friendRequest | 好友申请处理 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 0 | 返回好友 | primary | navigation | friends | 好友 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 1 | 查看申请 | ghost | navigation | friendRequest | 好友申请处理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| privateChat | 好友私聊 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 0 | 提交申请 | primary | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 1 | 成员管理 | ghost | navigation | guildMemberManage | 行会成员管理 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildApply | 行会申请/创建 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 0 | 兑换完成 | primary | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 1 | 补充资源 | ghost | navigation | payment | 支付结果与补单 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildShop | 行会商店 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 0 | 保存调整 | primary | navigation | guild | 行会 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 1 | 审批申请 | ghost | navigation | guildApply | 行会申请/创建 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| guildMemberManage | 行会成员管理 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 0 | 私聊玩家 | primary | navigation | privateChat | 好友私聊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 1 | 返回排行 | ghost | navigation | rank | 排行榜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| rankDetail | 排行榜角色详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 0 | 查看排行 | primary | navigation | rank | 排行榜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 1 | 赛季战令 | ghost | navigation | battlePassRewards | 战令奖励轨道 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| seasonSnapshot | 赛季榜单快照 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 0 | 高级筛选 | primary | navigation | tradeFilter | 交易高级筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 1 | 查看商品 | ghost | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSearch | 交易搜索筛选 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 0 | 应用筛选 | primary | navigation | tradeItemDetail | 交易物品详情查看 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 1 | 返回搜索 | ghost | navigation | tradeSearch | 交易搜索筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeFilter | 交易高级筛选 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 0 | 购买确认 | primary | navigation | tradeConfirm | 交易购买确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 1 | 税费明细 | ghost | navigation | tradeTaxDetail | 交易税费明细 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeItemDetail | 交易物品详情查看 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 0 | 继续上架 | primary | navigation | tradeListItem | 上架物品 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 1 | 过期下架 | ghost | navigation | tradeListingExpired | 过期下架 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeMyListings | 我的寄售 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 0 | 设置价格 | primary | navigation | tradePriceReference | 价格参考 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 1 | 我的寄售 | ghost | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListItem | 上架物品 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 0 | 确认价格 | primary | navigation | tradeListingConfirm | 上架确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 1 | 参考市场 | ghost | navigation | tradeFilter | 交易高级筛选 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradePriceReference | 价格参考 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 0 | 确认上架 | primary | navigation | tradeListingSuccess | 上架成功 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 1 | 修改价格 | ghost | navigation | tradePriceReference | 价格参考 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingConfirm | 上架确认 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 0 | 查看寄售 | primary | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 1 | 返回交易行 | ghost | navigation | trade | 交易行与摆摊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingSuccess | 上架成功 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 0 | 查看邮件 | primary | navigation | tradeSellerMail | 卖家收入邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 1 | 返回寄售 | ghost | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeListingExpired | 过期下架 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 0 | 查看冻结 | primary | navigation | tradeMyListings | 我的寄售 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 1 | 申诉 | ghost | navigation | settings | 设置与客服反馈 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeRiskHold | 风控冻结 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 0 | 打开邮件 | primary | navigation | mail | 邮件 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 1 | 成交记录 | ghost | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeSellerMail | 卖家收入邮件 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 0 | 查看税费 | primary | navigation | tradeTaxDetail | 交易税费明细 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 1 | 返回交易行 | ghost | navigation | trade | 交易行与摆摊 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeHistory | 交易成交记录 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 0 | 返回记录 | primary | navigation | tradeHistory | 交易成交记录 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 1 | 资产流水 | ghost | navigation | adminAssetLedger | 玩家资产流水 | filtered-admin | hidden-admin-target | target is admin-only and is filtered from the user runtime |
| tradeTaxDetail | 交易税费明细 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| tradeTaxDetail | 交易税费明细 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 0 | 领取权益 | primary | navigation | monthlyClaim | 月卡每日领取 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 1 | 返回VIP | ghost | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| vipBenefitDetail | VIP权益详情 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 0 | 领取完成 | primary | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 1 | 离线加成 | ghost | navigation | offlineConfirm | 离线收益领取确认 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| monthlyClaim | 月卡每日领取 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 0 | 查看时装 | primary | navigation | outfitWardrobe | 称号与时装衣柜 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 1 | 返回VIP | ghost | navigation | vip | VIP、月卡、称号与时装 | implemented | visible | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 2 | 装备 | bottomNav | navigation | equipment | 装备与流派 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 3 | 背包 | bottomNav | navigation | bag | 背包与临时掉落 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 4 | 技能 | bottomNav | navigation | skill | 技能系统 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 5 | 地图 | bottomNav | navigation | map | 地图与NPC入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 6 | 副本 | bottomNav | navigation | dungeon | 副本与活动入口 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 7 | 社交 | bottomNav | navigation | social | 社交、邮件与排行 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |
| titleSelect | 称号选择 | 8 | 商城 | bottomNav | navigation | shop | 商城与商业化 | implemented | bottom-nav | runtime navigation is implemented by MobilePrototypeApp |

## User Buttons Filtered Because They Target Admin Screens

| Source | Label | Target | Status |
| --- | --- | --- | --- |
| social | 举报 | adminReportDetail | target is admin-only and is filtered from the user runtime |
| settings | 提交 | adminGm | target is admin-only and is filtered from the user runtime |
| pageCatalog | MFA校验 AD-001A | adminMfa | target is admin-only and is filtered from the user runtime |
| pageCatalog | 权限不足 AD-001B | adminNoPermission | target is admin-only and is filtered from the user runtime |
| pageCatalog | 配置Diff AD-003A | adminConfigDiff | target is admin-only and is filtered from the user runtime |
| pageCatalog | 经济仿真 AD-003B | adminConfigSimulation | target is admin-only and is filtered from the user runtime |
| pageCatalog | 配置回滚 AD-003C | adminConfigRollback | target is admin-only and is filtered from the user runtime |
| pageCatalog | 订单详情 AD-004A | adminOrderDetail | target is admin-only and is filtered from the user runtime |
| pageCatalog | 手动补单 AD-004B | adminManualReissue | target is admin-only and is filtered from the user runtime |
| pageCatalog | 工单详情 AD-005A | adminTicketDetail | target is admin-only and is filtered from the user runtime |
| pageCatalog | GM审批 AD-006A | adminGmApproval | target is admin-only and is filtered from the user runtime |
| pageCatalog | 资产流水 AD-006B | adminAssetLedger | target is admin-only and is filtered from the user runtime |
| pageCatalog | 创建活动 AD-007A | adminEventCreate | target is admin-only and is filtered from the user runtime |
| pageCatalog | 实验报告 AD-007B | adminAbReport | target is admin-only and is filtered from the user runtime |
| pageCatalog | 风险详情 AD-008A | adminRiskDetail | target is admin-only and is filtered from the user runtime |
| pageCatalog | 举报详情 AD-009A | adminReportDetail | target is admin-only and is filtered from the user runtime |
| pageCatalog | 审计详情 AD-010A | adminAuditDetail | target is admin-only and is filtered from the user runtime |
| tradeTaxDetail | 资产流水 | adminAssetLedger | target is admin-only and is filtered from the user runtime |

## Prototype Control Buttons Without data-screen And Pending Runtime Behavior

| Source | Label | Area | Status |
| --- | --- | --- | --- |
| none | none | none | none |
