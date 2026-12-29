# 核心循环 / 战斗 / 熔炉 / BOSS / 副本 / 离线收益 —— 文档 vs 代码核查

核查范围：docs/01-产品定位与核心玩法.md、docs/game-design-balance.md、docs/03-世界副本与社交系统.md（地图/怪物/BOSS/副本数值规则）、docs/02-角色装备与养成系统.md（§24.3/§24.4，作为交叉引用）。
代码范围：client/src/systems/CombatSystem.js、client/src/scenes/{BattleScene,BossScene,LootScene,ForgeScene,MainScene}.js、client/src/core/{GameState,SaveManager,SceneManager}.js、client/src/config/{data,constants}.js。
方式：只读静态核查 + 调用链取证（Grep 全项目引用）。未修改任何代码。

| 偏差ID | 主题 | 文档断言(带出处章节) | 代码实际(文件:行号+关键代码) | 判定 | 严重度 |
|---|---|---|---|---|---|
| C-01 | 世界BOSS挑战入口 | doc03 §14.3.3 世界BOSS可被挑战、按累计伤害结算 | BossScene.js:279-291 `game.scene.update({currentBoss})` 后 `game.scene.goto('battle')` **未传 {type:'boss',bossId}**；BattleScene.js:66 `this._type = params.type 或 'boss'`、:68 bossId 为 null；:342 `if (this._type==='boss' && this._bossId)` 为假 → :392-408 兜底「未知敌人」hp1000/power50；:628 同条件为假 → 不发 boss.rewards、不写 bossDamage；BattleScene.js:751 from='boss' 也因 _type 判断失效。调用链：BOSS卡片点击 → _challengeBoss → goto('battle' 无参) → onEnter(params={}) → _initEnemy 兜底。currentBoss 仅写不读（全项目唯一写入点 :279-290） | 不一致(文档对/代码错) | P0阻断 |
| C-02 | 副本入口 | doc03 §16.2-16.6 副本可从主城进入并消耗次数/门票 | MainScene.js:62 `{ name:'副本', scene:'battle' }` 无 params；全项目仅 BossScene.js:291 一处 `goto('battle')`，无 `goto('battle',{type:'dungeon',dungeonId})`；BattleScene.js:68 dungeonId=null → :365 分支不进 → :392-408 打兜底假敌人；data.js:411-416 的 4 个 DUNGEONS 由主城入口完全不可达 | 不一致(文档对/代码错) | P0阻断 |
| C-03 | 难度曲线公式 | balance·难度曲线：怪物 HP=基数×(1+层数/10)^1.5、攻击×(1+层数/10)^1.2、金币×(1+层数/10)、经验×(1+层数/10)^1.1 | ForgeScene.js:384 `scale = 1 + (layer-1)*0.08`（线性 8%/层）；:398 `_monsterMaxHp = floor(baseHp*scale)`；:671 `monsterAtk = floor(basePower*scale)`；:711 `gold = floor((30+layer*10)*(1+goldBonus))`；:712 `exp = 20+layer*8`；全程无指数项、无基数(1+layer/10) | 不一致(文档对/代码错) | P1影响玩法 |
| C-04 | 熔炉怪物轮换 | balance 难度应随层数单调递增 | ForgeScene.js:382 `idx = (layer-1) % M_DATA.length`（22 只循环）；第22层凤凰(baseHp2800, scale2.68) HP≈7504，第23层回到野狼(baseHp80, scale2.76) HP≈220 → 难度断崖 34 倍 | 不一致(文档对/代码错) | P1影响玩法 |
| C-05 | 推荐战力表 | balance·推荐战力：1层100 / 10层500 / 20层2000 / 30层5000 / 50层15000 / 100层100000 | 代码无推荐战力字段与门槛校验；GameState.js:189-205 `total = level*10 + Σ装备power + 套装`，战力即攻击力；ForgeScene 无战力/生存校验，仅 `AUTO_STOP_HP_RATIO=0.3` 控制自动战斗停止 | 文档未实现 | P1影响玩法 |
| C-06 | 暴击伤害系数 | balance·伤害公式：暴击伤害 = 基础×(1.5+暴击伤害加成) | constants.js `COMBAT.CRIT_DMG_MULT: 2`；GameState.js:getCombatStats `critDmgMult = 2 + critDmgBonus`；ForgeScene.js:674/750 `if (isCrit) rawDmg *= critMult`；BattleScene 走 CombatSystem.js:66 默认值同为 2 | 不一致(文档对/代码错) | P1影响玩法 |
| C-07 | 减伤与元素克制 | balance·伤害公式：最终 = 暴击×(1-敌人减伤)×元素克制系数 | ForgeScene.js:749-772 玩家伤害仅 `playerAtk*atkMult*(0.8+rand0.4)`，无 elementMult、无敌人 def；BattleScene.js:501-517 构造 monster 只传 hp/maxHp/power/element，未传 def；CombatSystem 内部也不读 monster.def，元素倍率仅 :343 在 doBattle 内使用，而熔炉不调用 doBattle | 不一致(文档对/代码错) | P1影响玩法 |
| C-08 | 攻击力取值来源 | balance 公式以「攻击力」为基数（doc02 §4/§7 另设物攻/魔攻/力量智力） | GameState.js:189-205 战力=等级×10+装备power+套装，ForgeScene.js:672 `playerAtk = playerStats.power`；伤害基数直接取战力，全项目无物攻/魔攻/力量属性参与战斗 | 不一致(需用户裁决) | P2文案或细节 |
| C-09 | 战斗回合节奏 | balance·战斗节奏：普通3-5回合、精英5-10回合、BOSS10-20回合 | 第1层怪 HP80、初始 power100、ForgeScene.js:749 每击≈80-120 → 1 回合结束；COMBAT.MAX_TURNS=20 且 ForgeScene.js:699 `turn >= MAX_TURNS` 即结束并 `won = monsterHp<=0` 判负，battle 场景同样受 20 回合硬顶 | 不一致(文档对/代码错) | P1影响玩法 |
| C-10 | 熔炉层数上限与阶段BOSS | doc01 §3.1.2 首版 1-30 层、每 10 层设阶段 BOSS | GameState.js:300-305 `advanceForge()` 无上限，通关即 +1 并同步 maxUnlockedLayer；ForgeScene 无任何 BOSS 代码（Grep 'boss' 仅命中 :1784 附近 `最高层: ${s.maxUnlockedLayer}` 文案） | 文档未实现 | P1影响玩法 |
| C-11 | 三选一构筑 | doc01 §3.1.3 24 个构筑项（攻击8/防御5/掉落6/淬炼5），8 秒未选自动选推荐 | data.js:233-252 CONSTRUCTION_CHOICES 仅 12 项（攻击/防御/掉落/淬炼各 3）；ForgeScene.js:1290-1293 过滤已完成后**全量平铺**（:1310/:1364 按 category 全列出，最多 12 卡，非三选一）；无 8 秒倒计时、无推荐项、无自动选择；:1132 `(layer-1) % LAYERS_PER_CONSTRUCTION === 0` 即每 5 层触发一次；:1414-1420 直接 `[effectField]: newVal` 永久写入；12 项选尽后 :1293 `if (available.length===0) return` 永不再弹 | 不一致(文档对/代码错) | P1影响玩法 |
| C-12 | 魔潮试炼 | doc01 §3.1.4 P0 可录屏原型：90-180 秒、6 主动 4 被动、20 怪 1 终局BOSS、支持扫荡 | client/src 全项目零实现（Grep「魔潮」「tide」0 命中；main.js 仅注册 11 个场景，无魔潮场景/入口） | 文档未实现 | P1影响玩法 |
| C-13 | 铁匠铺 | doc01 §3.1.5 P1 灰度：订单/图纸/工坊 1-5 级 | 无实现（Grep「铁匠铺」「blacksmith」0 命中；MainScene.js:41-80 FUNC_CATEGORIES 无入口） | 文档未实现 | P1影响玩法 |
| C-14 | 战报分享/全服播报 | doc01 §3.1.6 P0 橙装全服播报 + 分享卡 | LootScene.js 全篇无分享/播报逻辑；assets.js:86 有 `share_card_bg` 资源、wechat-adapter.js:151 `shareAppMessage()` 有定义但全项目无调用；服务端无 broadcast 逻辑 | 文档未实现 | P1影响玩法 |
| C-15 | 品质概率分布 | balance·掉率：白50/绿30/蓝15/紫4/橙1（新手期60/25/10/4/1） | constants.js `LOOT.QUALITY_RATES={orange:0.01,purple:0.06,blue:0.21,green:0.51}`；ForgeScene.js:1029-1036 按累计阈值判定 → 实际 橙1%、紫5%、蓝15%、绿30%、白49%；doc02 §24.3 又写 60/20/10/8/2，文档自身冲突 | 不一致(需用户裁决) | P2文案或细节 |
| C-16 | 掉落保底计数口径 | balance·保底：每 50 次战斗必出 1 紫、每 200 次必出 1 橙 | ForgeScene.js:1021/1054 `newPity = quality==='orange' ? 0 : quality==='purple' ? 0 : pity+1`，且仅在**已掉落**时执行 → 按「掉落次数」累加；CombatSystem.js:282 `calculateLootChance(...,pityCount)` 的按战斗保底实现全项目无调用（死代码） | 不一致(文档对/代码错) | P1影响玩法 |
| C-17 | 装备档位随层数成长 | doc02 §7.3 装备按佩戴等级档位生成、需随进度提升档位 | data.js:60 E_POOL 无 level/tier 字段（仅 quality/basePower/affixes/setName）；ForgeScene.js:1039 仅 `E_POOL.filter(e=>e.quality===quality)`；掉落物强度/档位不随熔炉层数提升 | 文档未实现 | P1影响玩法 |
| C-18 | 世界BOSS机制 | doc03 §14.3.3 固定时段（12:30/18:30）、存活 30/60 分钟、全服共享血量、伤害排名、参与奖、最后一击奖、70/40/10% 阶段技能、超时狂暴+50%；§21.6 参与满 60 秒才有基础奖励 | data.js:402-408 WORLD_BOSSES 字段仅 id/name/icon/level/hp/atk/def/element/rewards，无时段/存活/每日次数/排名；bossDamage 存于本地 GameState.js:82，纯单机累计；BossScene 无刷新倒计时/次数/排名/参与奖/阶段技能/狂暴代码 | 文档未实现 | P1影响玩法 |
| C-19 | 世界BOSS等级阶梯 | doc03 §14.3.3 WB001-005 为 Lv120/180/260/380/520 | data.js:403-407 为 Lv120/220/320/420/520（第 2/3/4 档不符）；名称/HP/攻击文档未给具体值，未比对 | 不一致(文档对/代码错) | P2文案或细节 |
| C-20 | 世界BOSS击杀后血量 | doc03 §14.3.3 由刷新与存活窗口决定可挑战次数（非常驻） | BattleScene.js:636 胜利时 `bossDamage[id] = boss.hp`；:347-348 `previousDmg = bossDamage[id] 或 0`、`remainingHp = Math.max(1, boss.hp - previousDmg)` → 击杀后永久 1HP；无刷新/重置逻辑 → 可反复秒杀领奖（rewards 每次照发） | 不一致(文档对/代码错) | P1影响玩法 |
| C-21 | 副本内容与结构 | doc03 §16.2-16.6 共 5 类副本（血影秘境/恶魔深渊/赤炎战场/元素试炼/行会魔渊）、七层级 I-VII、难度系数1.0-9.0、奖励系数1.0-8.5 | data.js:411-416 DUNGEONS 仅 4 个日常副本（金币秘境/经验试炼/材料深渊/装备秘藏），无层级、难度系数、奖励系数、S/A/B/C 评价字段 | 不一致(需用户裁决) | P1影响玩法 |
| C-22 | 副本次数与门票 | doc03 §16.2 每日 3 次/令牌、§16.3 每日 2 次、§16.7 失败返还部分门票 | `dailyLimit` 仅定义于 data.js:412-415，全项目无读取比较（Grep 仅 data.js 命中）；BattleScene.js:665-667 `runs[id]=(runs[id]或0)+1` 只增不校验；无门票/失败返还逻辑 | 不一致(文档对/代码错) | P1影响玩法 |
| C-23 | 副本评价与限时 | doc03 §16.2 8 分钟、S-A-B-C 评价（按耗时/连斩） | BattleScene 无计时/连斩/评价字段，Grep 无 S/A/B/C 评价实现；副本胜利仅发 rewards 与 dungeonRuns+1（:645-667） | 文档未实现 | P1影响玩法 |
| C-24 | 离线收益触发 | doc01 §3.3 离线期间按「仙鹤衔信」发放收益 | MainScene.js:584 `state.lastSaveTime 或 0` 为全项目唯一读取点；SaveManager.js `save()` 仅写 localStorage 与 /api/save，从不写 lastSaveTime；GameState.js:9-99 INITIAL_STATE 无该字段、:166 `loadFrom` 只合并已存在的键（外部 lastSaveTime 被丢弃）→ 永远为 0，:585 `if (!lastSave 或 level<2) return` 直接返回，离线奖励永不弹出 | 不一致(文档对/代码错) | P1影响玩法 |
| C-25 | 离线收益公式 | doc02 §24.4 离线=在线效率×25%（月卡50%、终身卡60%上限）、时长上限 8小时（月卡24小时）、按10连击模拟装备掉落、服务端快照计算 | MainScene.js:592 `hours = Math.min(elapsed/3600000, 24)`（统一 24h）；:593-594 `gold = floor(50*level*hours)`、`exp = floor(20*level*hours)`（与在线效率无关）；无装备掉落模拟、无月卡/终身卡差异、无服务端快照；且因 C-24 实际永不执行 | 不一致(文档对/代码错) | P1影响玩法 |
| C-26 | 战斗引擎统一 | 文档伤害/掉落/保底均以单一结算规则描述 | ForgeScene.js:747-772 熔炉自实现伤害/暴击/减伤/吸血/荆棘，**不调用 CombatSystem.doBattle**（全项目 doBattle 仅 BattleScene.js:522 调用，且该路径在 C-01/C-02 下打假敌人）；CombatSystem.js:19 generateMonster、:211 applySkill、:267 calculateRewards、:282 calculateLootChance 全项目无调用（死代码） | 不一致(文档对/代码错) | P1影响玩法 |
| C-27 | 地图解锁与切换 | doc03 §14.1 M01-M07 按转生阶次解锁、各有主产出 | M_DATA（data.js:20）的 map 字段仅用于 ForgeScene.js:393 赋值与描述展示；无地图解锁条件、无地图切换、无转生数据校验（MainScene.js:53 转生按钮 scene:'main' 点击无效，SceneManager 同场景直接 return） | 文档未实现 | P2文案或细节 |
| C-28 | 精英怪体系 | doc03 §14.3.2 E001-E007 精英怪，刷新 30-120 分钟 | 无精英怪数据与刷新逻辑（data.js 无精英池，Grep 无 E001/精英 实现） | 文档未实现 | P2文案或细节 |
| C-29 | BOSS击杀事件与成就 | 文档含首杀/成就类奖励（doc03 BOSS 分类与奖励体系） | BattleScene.js:643 `game.events.emit('boss:killed', this._bossId)` 全项目无 listener；GameState.js:78 `achievements: {}` 无任何读写；data.js:419 ACHIEVEMENTS 含 bossKill 条件项但无判定方 → 成就永不达成 | 代码实现但文档未写 | P2文案或细节 |
| C-30 | 连击/灵气补充规则 | 文档未写（属额外系统） | GameState.js:330 `comboBonus = min(floor(comboCount/10)*0.01, 0.1)` 汇入 critRate；constants.js `QI_COST:5` 与 `QI_REFUND_WIN:5` 相等 → 胜利后全额返还；ForgeScene.js:718-719 胜利回血 50%、回灵 5；熔炉战斗本身不扣灵气（仅 BattleScene.js:495 扣） | 代码实现但文档未写 | P2文案或细节 |
| C-31 | 自动战斗/回合上限 | 文档未写（属额外系统） | ForgeScene.js:555 `_startAutoBattle(rounds)`，:1508 轮数档位 5/10/20/50，灵气不足或 HP<30% 停止；COMBAT.MAX_TURNS=20，ForgeScene.js:699 到 20 回合仍未击杀即判负 | 代码实现但文档未写 | P2文案或细节 |
| C-32 | 熔炉每层怪物数量 | doc01 §3.1.2 每轮自动战斗约 30 秒（暗示多怪/多回合）；文档未明确每层怪物数量 | ForgeScene 每层固定 1 只怪（_initMonsterData 单只），击杀即 :720 advanceForge 进入下一层；数量断言文档缺失，无法判定文档对错 | 不一致(需用户裁决) | P2文案或细节 |
| C-33 | 熔炉战斗时长 | doc01 §3.1.2 每轮自动战斗约 30 秒 | ForgeScene.js 顶部 `BATTLE_DELAY = 300`（毫秒/回合），第 1 层 1 回合结束 → 单轮 <1-3 秒 | 不一致(文档对/代码错) | P2文案或细节 |
| C-34 | BOSS挑战等级门槛 | doc03 §14.3.3 BOSS 有等级设定 | BossScene.js:118-119 `isLocked = playerLevel < boss.level`，:245 锁定显示「🔒 等级不足」，:441-456 详情页同逻辑；门槛规则文档未写明属实现补充 | 代码实现但文档未写 | P2文案或细节 |
| V-01 | 熔炉失败结算 | doc01 §3.1.2 失败保留绑定材料、不掉装备、不发首通 | ForgeScene.js:733-738 失败仅 `game.state.set('hp', max(1, floor(maxHp*0.3)))`、`forgeCombo=0`、`resetCombo()`；不扣装备、不掉层、无奖励发放 → 与「不掉装备」断言一致 | 一致 | P2文案或细节 |

## 存疑未验证

- 品质权重文档自相冲突：game-design-balance 写 白50/绿30/蓝15/紫4/橙1，doc02 §24.3 写 白60/绿20/蓝10/紫8/橙2；代码实际 1/5/15/30/49。以哪份为权威需产品或策划裁决（本表 C-15 暂按 balance 计）。
- doc01 §3.4「首 60 分钟 3 紫 1 橙」：无时长模拟或节奏验证代码，且保底按掉落次数（C-16），无法通过静态阅读验证是否能达成。
- 熔炉失败是否应掉层：doc01/balance 均未写明「失败是否掉层」，仅在 §3.1.2 写不丢装备/材料。代码不掉层，无法判定对错。
- 熔炉战斗是否应消耗灵气：文档未写；代码在 ForgeScene 不扣灵气，仅在 BattleScene 扣 5。需确认是否为设计意图。
- 世界BOSS 是否为首版有意降级为「单机本地累计血量」：文档写全服共享/时段/排名，代码为本地单机；是否有意降级需产品裁决。
- doc03 §14.3.3 世界BOSS 的 HP/攻击/防御具体数值与名称：文档表格未给出可直接比对的数值，仅等级阶梯可比（见 C-19），其余未验证。
- 「装备等级随层数成长」的口径：E_POOL 无等级字段，是否允许以「品质概率随层数变化」替代「装备档位成长」，需裁决（本表 C-17 按文档档位口径记为未实现）。
- 精英怪 E001-E007、地图 M01-M07 的主产出清单未逐项比对（client 端无对应数据，仅有文档）。
- BOSS 回合数（doc 10-20 回合）无法在真实 BOSS 场景验证：因 C-01 导致实际进入的是兜底假敌人（1000HP），仅能确认 20 回合硬上限存在。
