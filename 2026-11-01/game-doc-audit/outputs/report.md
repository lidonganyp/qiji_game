# 《玄铁战纪》文档口径裁定、存档安全与占位素材报告

- 日期：2026-11-01
- 项目路径：`d:\CODE\qiji`
- 文档基准：`docs/`；养成数值以 `docs/02-角色装备与养成系统.md` 为权威源，`docs/game-design-balance.md` 为辅助源
- 代码基准：`client/src`（Vite5 + PixiJS7，Playwright 实际测试目标）、`server.js`（Express5 + Socket.IO + better-sqlite3）
- 本轮未执行 `git commit`；改动前已核对 `git status`，未覆盖任何既有未提交改动

---

## 0. 结论（先看这里）

三件事均已完成代码 / 文档 / 测试闭环，但仍有明确未验证项，见 §4。

| 事项 | 状态 | 证据 |
|---|---|---|
| 一、17 项文档冲突裁定 | **已完成（17/17）** | 新增 `docs/10-文档口径裁定表.md`；11 处 docs 最小交叉引用；逐项见 §1 |
| 二、存档安全改造 | **已完成并验证** | `server.js` 权威校验 + 战力重算 + 拒绝伪造；JWT 走环境变量；榜单鉴权；新增 10 条自动化用例全过 |
| 三、统一占位素材 | **已完成并验证加载链路** | 36 图 / 15 SVG / 19 音频 / 1 字体，合计 0.88MB；开发服务器与生产 `dist` 均 200；6 条自动化用例全过 |
| 全量 E2E | **通过** | `npx playwright test --reporter=list` → **41 passed (3.5m)**，4 workers，0 failed |
| 生产构建 | **通过** | `npx vite build` → **523 modules transformed，2.09s** |

**明确未完成 / 未验证（不计入通过）：**

- 音频文件已生成并可被 HTTP / ffmpeg 正常读取，但**游戏内没有播放器**（无 `AudioManager`、音量 / 静音开关），因此“能播放”未验证。
- 占位图已进入预加载 / 清单，但除占位字体外，**没有场景实际渲染**这些新图（导航图集、商城卡、NPC 立绘均未接 UI）。
- 服务端已能拒绝伪造的等级 / 战力 / 五维 / 装备 / 经济越界值，但**经济与掉落仍是“上限校验”而非“产出重算”**；带内合法值仍可由客户端决定。
- 未用真实玩家全量存档回放验证容差；仅用构造存档验证合法 / 非法边界。
- 移动端真机、弱网、真实登录态榜单渲染未在本轮复测。

---

## 1. 文档口径裁定表

判定原则：优先选**自洽、且与当前已实现代码和回归测试最接近**的一套；两套都有价值时收窄为“主口径 + 例外说明”。完整表在 [`docs/10-文档口径裁定表.md`](file:///d:/CODE/qiji/docs/10-%E6%96%87%E6%A1%A3%E5%8F%A3%E5%BE%84%E8%A3%81%E5%AE%9A%E8%A1%A8.md)，下表为结论摘要。

| ID | 冲突项 | 权威口径（最终选择） | 一句话理由 | 被否定口径的处理 |
|---|---|---|---|---|
| D1 | 会心率 ×100 vs “5% 代入 5” | 会心率**按百分比数值直接代入**（5% → 5）；战力项 = `会心率(百分比) × 会心伤害倍率 × 0.5`，不再乘 100 | 02 §24.1 示例、代码与测试三者一致；保留 ×100 会把会心项放大 100 倍 | 02 §24.1 公式中的 `×100` 标注为笔误并交叉引用 D1，原文保留 |
| D2 | 真气上限 §4.2 vs §13.2 | 采 **§4.2**：职业初始真气 + 每级真气成长；五维不参与真气上限 | 代码、测试与 §4.2 自洽；§13.2 公式与四职业初始 120/150/140/150 直接冲突 | §13.2 降级为**历史口径**（原文保留 + 注“非权威”） |
| D3 | 掉率 02 vs balance 两张表 | 采 **02 §7.2 / §24.3**：白 60 / 绿 20 / 蓝 10 / 紫 8 / 橙 2 | `LOOT.QUALITY_WEIGHTS` 与回归测试已锁定，且与 §24.3 连击表基础档一致 | balance 的 50/30/15/4/1 与新手表降级为**调优参考 / 历史方案** |
| D4 | 保底机制有无 | 采 **balance 的 50 场紫 / 200 场橙次数保底**；连击保底首发不实现 | 次数保底已实现且有测试；02 未定义次数保底，可叠加不冲突 | 02 / 01 的连击保底标注为“**后续版本可选**”；实现时取二者品质更高者 |
| D5 | 战力线性式 vs 连乘式 | 采 **02 §24.1 线性加权式**，为唯一战力公式；套装加成暂不计入（见 D6） | 线性式已实现并被测试锁定；balance 连乘式缺“基础战力 / 等级加成”定义，无法落地 | balance 连乘式标注为**已废弃（历史调优记录）** |
| D6 | 套装 10 套 vs 8 套、套装加成 | 02 §7.8 十套为长期目标；首发只落地 `E_POOL` 内 4 套；**套装加成暂不计入战力** | 代码 `setName` 仅 4 套，`_getSetBonus()` 定义但未调用；先冻结“未实现”避免战力虚高 | user-manual 八套降级为**旧版方案**；ADR-007 的 8/15/25% 标为**可选、未采纳** |
| D7 | 职业 4 vs 12 / 进化链 | 采 **02 §4.1 四职业**：剑修 / 魔修 / 弓修 / 魔剑仙 | 代码与测试按四职业落地，12 职业与进化链零实现 | 08 的“剑仙/法尊/弓灵”降级为**文案别名**；12 职业列为后续版本 |
| D8 | 装备槽 10 vs 8 | 首发采 **8 槽**：武器 / 铠甲 / 头盔 / 手套 / 靴子 / 护腿 / 戒指 / 项链 | 代码 `SLOT_LABELS`、`E_POOL`、界面均为 8 槽；双戒 / 副武器无数据无 UI | 02 §7.1 的副武器 / 双戒标为**长期目标** |
| D9 | 品质 5 档 vs 6 档（金） | 采 **5 档参与掉落**，**金不参与随机掉落** | 02 §7.2 与 `LOOT` 一致；金档缺系数与产出链路 | 01 / user-manual 六档收窄为“金仅活动 / 合成 / 顶级奖励” |
| D10 | 技能体系与解锁条件 | 采 **熔炉层 `unlockLayer`**（1/3/5/8/12/15）为当前权威；02 §5 等级 / 转生解锁为目标口径 | `_refreshSkillUnlocks()` 已实现且有测试；等级解锁未实现 | 02 §5 加注“首发按熔炉层”；等级阈值作为后续映射表 |
| D11 | 转生等级要求 | 采 **02 §6.1：150 / 300 / 450 / 600** | 02 是养成权威源，四转区段自洽 | user-manual 50/80/110/150 降级为**旧版**；09 的 “Lv.180” 标为**示例错误**；转生整体仍未实现 |
| D12 | 离线收益 8h/25% vs 12h/50% | 采 **02 §24.4：8 小时上限、25% 效率**；月卡 24h / 50% 首发不实现 | `OFFLINE` 常量与测试锁定 8h/25%；12h/50% 会翻倍且绑定付费权益 | user-manual / ADR-006 的 12h/50% 降级为**旧版**；月卡倍率标“未实现” |
| D13 | 淬炼失败降级 vs 不降级 | 采 **02 §7.4 降级规则** + 祝福值 | `REFINE` 全表与测试按 02 实现；“不掉级”会削弱淬炼石消耗模型 | 09 §4.13 / user-manual 的“不掉级”标注**与 02 冲突、以 02 为准，文案待改** |
| D14 | 副本每日次数与计数方式 | 采 **`DUNGEONS.dailyLimit`：3 / 3 / 2 / 1，按通关计** | 已实现并有等级 / 次数校验；03 五副本体系未落地 | 03 §16 的血影 3 / 恶魔 2 / 元素 2 与 VIP 加次标为**长期目标** |
| D15 | 装备基础属性公式 vs `basePower` | 首发采 **`E_POOL.basePower` 过渡口径**，战力叠加 `equipPower`；02 §7.3 档位公式为长期目标 | 仓库无 22 档基准值表，公式无法求值 | 02 §7.3 加注“首发未实现档位基准表”；`equipPower` 标为**过渡实现、战力偏高** |
| D16 | 服务端权威性 | 采 **服务端权威校验 + 战力重算**；等级 / 战力 / 经济 / 装备越界直接拒绝；榜单鉴权 | 05 要求掉落 / 真气 / 离线 / 淬炼 / 交易 / 支付服务端计算；客户端钳制无法阻止刷榜 | 原“客户端上报 + 静默钳制”废弃；无账号的单机离线收益仍客户端本地计算 |
| D17 | 元素 6 vs 8、克制系数 | 采 **8 元素**（火/冰/雷/风/暗/光/土/水），克制 **×1.3 / ×0.7** | `ELEMENTS` 与 22 个怪物已全量引用土 / 水，删减会破坏数据；02 系数可沿用 | 02 §11 六元素标为**早期版本**；user-manual / ADR-007 的 ×1.5 / ×0.5 废弃 |

### 1.1 本轮对 `docs/` 的全部改动（集中便于复核）

| 文件 | 位置 | 标注内容 |
|---|---|---|
| `docs/10-文档口径裁定表.md` | 新建 | 17 项裁定结论 + 标注位置 + 仍未实现清单 |
| `docs/02-角色装备与养成系统.md` | §13.2 真气公式 | 交叉引用 D2，声明以 §4.2 为准 |
| 同上 | §24.1 战力公式 | 交叉引用 D1 / D5，说明 ×100 为笔误 |
| 同上 | §24.3 品质权重 | 交叉引用 D3 / D4 |
| 同上 | §7.1 装备部位 | 交叉引用 D8 |
| 同上 | §7.3 装备基础属性公式 | 交叉引用 D15 |
| 同上 | §7.8 套装系统 | 交叉引用 D6 |
| `docs/game-design-balance.md` | 开头 | 交叉引用 D3 / D4 / D5，声明连乘式与掉率表为历史调优口径 |
| `docs/user-manual.md` | 开头 | 交叉引用 D11 / D12 / D17 |
| `docs/03-世界副本与社交系统.md` | 副本每日次数 | 交叉引用 D14 |
| `docs/09-界面原型与流程图.md` | 淬炼页 | 交叉引用 D13，声明以 02 为准 |
| `docs/README.md` | 文档索引 | 新增裁定表条目 |

**验证情况：** docs 改动已落盘，均为“加注 + 交叉引用”，未删除原有信息、未重写语义。**未验证**：没有文档 linter / 链接检查器，无法自动证明所有交叉引用锚点可达；人工复核已做。

---

## 2. 安全改动与验证证据

### 2.1 服务端行为（`server.js`）

`POST /api/save` 不再信任客户端上报的关键字段，改为**越界即拒绝**（返回 `400 { error, code }`），不再静默钳制。

| 字段 | 规则 | 错误码 |
|---|---|---|
| `saveData` 结构 | 必须是对象、可序列化、≤512KB | `ERR_SAVE_FORMAT` / `ERR_SAVE_TOO_LARGE` |
| `level` | 1–600 的整数 | `ERR_SAVE_LEVEL_INVALID` |
| `classId` | 四职业白名单 | `ERR_SAVE_CLASS_INVALID` |
| 五维 | 按职业成长计算，允许 `+5%` 或 `+10` 容差 | `ERR_SAVE_ATTR_INVALID` |
| `baseMaxHp / baseMaxQi` | 按等级成长计算，允许 `+5%` 或 `+50` 容差 | `ERR_SAVE_ATTR_INVALID` |
| 装备 / 背包 | 8 槽白名单、5 品质白名单、单件战力 ≤6000、词条合法；装备 ≤10、背包 ≤200 | `ERR_SAVE_ITEM_INVALID` |
| 金币 / 仙玉 / 淬炼石 / 元素石 / 宠物粮 / 羽翼 | 各自上限（金币 1e9、仙玉 1e7 等） | `ERR_SAVE_VALUE_INVALID` |
| `power` | 按 §24.1 用服务端属性 / 装备**重算**；上报值超过“重算值 + max(100, 2%)”即拒绝 | `ERR_SAVE_POWER_INVALID` / `ERR_SAVE_POWER_MISMATCH` |

- 入库的 `power` 使用服务端重算值，不采用客户端上报值。
- `JWT_SECRET` 改为 `process.env.JWT_SECRET`；缺失时生成进程内临时密钥，并打印 `[security]` 启动提示；仓库仅保留 [`.env.example`](file:///d:/CODE/qiji/.env.example) 示例值。
- `DB_PATH` / `PORT` 支持环境变量，测试使用临时库，不污染本地 `game.db`。
- `/api/leaderboard` 增加 `authMiddleware`；`limit` 收敛到 1–100；`game_saves` 仅 `POST /api/save` 一个写入口。

### 2.2 自动化验证证据

命令：`npx playwright test tests/e2e/save-security.spec.js --reporter=list`

```
10 passed (4.8s)
```

| 用例 | 结果 |
|---|---|
| 合法存档被接受，战力由服务端重算并回读（回读 power=255） | 通过 |
| 高等级但数值自洽的存档不被误判（level=600 边界） | 通过 |
| `level=1000` 直接拒绝并返回 `ERR_SAVE_LEVEL_INVALID` | 通过 |
| `level=1` 但 `power=1e9` 被重算校验拒绝（`ERR_SAVE_POWER_MISMATCH`） | 通过 |
| 五维 9999 超出等级上限被拒绝（`ERR_SAVE_ATTR_INVALID`） | 通过 |
| 伪造掉落装备（power=999999 / slot=wing）被拒绝（`ERR_SAVE_ITEM_INVALID`） | 通过 |
| gold=1e15 等超出经济上限被拒绝（`ERR_SAVE_VALUE_INVALID`） | 通过 |
| 排行榜无 token 返回 401 | 通过 |
| 鉴权后排行榜可用，且不出现被拒绝的伪造值 | 通过 |
| 缺少 `JWT_SECRET` 时启动打印明确提示 | 通过 |

全量回归：`npx playwright test --reporter=list` → **41 passed (3.5m)**，含原 25 条 + 新增 10 条安全 + 6 条占位素材。

### 2.3 兼容性核对

- **合法玩家不被误判**：`level=600` 的自洽存档、1 级合法存档均被接受；容差 `+5% / +10` 覆盖成长取整差异。
- **单机离线收益**：未改客户端 `GameState.getOfflineRewards()` / `SaveManager`；离线结算仍按 8h / 25% 正常可用（原回归用例“不足 5 分钟不结算、6 小时按 25%、超过 8 小时封顶”通过）。
- **榜单前端**：`SocialScene._fetchAndDisplayLeaderboard` 原本已带 `Authorization: Bearer`，加鉴权不会让正常登录玩家 404/401。**未在浏览器登录态下实测榜单渲染**。

### 2.4 残余风险（未解决，不写成通过）

1. **经济 / 掉落仍是“上限校验”，不是“服务端产出重算”**：客户端仍可在上限内决定金币、材料与掉落结果；真正的服务端权威模拟（战斗结算、掉落随机、交易）未实现。
2. **容差仍是启发式**：未用真实存档全集回放，极端但合法的词条 / 装备组合可能被拒；需要在接入真实玩家数据后回归。
3. **JWT 轮换**：未配置环境变量时使用临时密钥，重启后所有 token 失效（属预期行为，但需在部署文档中说明）。
4. **无账号的单机模式**不做鉴权，离线收益仍是本地计算，客户端改时钟仍可影响结算值。

---

## 3. 占位素材清单与替换方式

### 3.1 产出总账（已验证）

| 类别 | 数量 | 体积 | 说明 |
|---|---|---|---|
| 图片 | 36 | 580,080 字节 | PNG / 真 WebP；图标 / 道具 / 技能 / 行会图标带 alpha |
| SVG | 15 | 12,620 字节 | 对齐 `docs/assets/asset-manifest.json` 的 15 条路径 |
| 音频 | 19 | 316,899 字节 | 17 个 MP3 + 2 个 AAC；ffmpeg 解码 19/19 通过 |
| 字体 | 1 | 9,124 字节 | 纯占位 TTF，ASCII 方块字形；浏览器 `document.fonts.check` = true |
| **合计** | **71** | **918,723 字节（0.88MB）** | 构建产物同名路径全部存在 |

生成方式：本地脚本 [`scripts/generate_placeholders.py`](file:///d:/CODE/qiji/scripts/generate_placeholders.py)，不依赖网络 / 外部 API Key；连续两次生成 71 个文件 SHA-256 **完全一致（determinism: YES）**。

### 3.2 清单与映射

| 产物 | 用途 |
|---|---|
| [`docs/assets/placeholder-manifest.json`](file:///d:/CODE/qiji/docs/assets/placeholder-manifest.json) | 机器可读：每条含 `key / path / url / 尺寸 / 格式 / 优先级 / 用途或场景 / placeholder:true` |
| [`docs/assets/placeholder-assets.md`](file:///d:/CODE/qiji/docs/assets/placeholder-assets.md) | 人读清单：图→用途、音频→场景、替换说明 |
| [`client/src/config/placeholderAssets.js`](file:///d:/CODE/qiji/client/src/config/placeholderAssets.js) | 前端引用：`IMAGE_PATHS / AUDIO_PATHS / SVG_PATHS / FONT_ASSETS` |

### 3.3 引用链与验证证据

- **图片**：14 个游戏内会用到的图（4 图标 + 6 道具 + 2 技能 + 2 UI）已接入 [`client/src/config/assets.js`](file:///d:/CODE/qiji/client/src/config/assets.js) 的 `ICON_IMAGES / ITEM_IMAGES / SKILL_IMAGES / UI_IMAGES`，随 `PRELOAD_LIST` 预加载；其余商城 / NPC / 行会 / 地图 / 买量图通过清单登记，暂不预加载。
- **字体**：`client/index.html` 新增 `@font-face`（`./fonts/xuantie_placeholder.ttf`），并用于加载页标题字体栈；浏览器实测加载成功。
- **音频**：清单登记 `key → 文件 → 场景`，但游戏内**尚未接入播放器**（见 §4）。
- **验证（6 条用例全过）**：`npx playwright test tests/e2e/placeholder-assets.spec.js --reporter=list` → `6 passed (4.6s)`：
  1. 清单数量 / 路径唯一性（36 / 15 / 19 / 1）
  2. 开发服务器（vite publicDir）全部 200，无 404
  3. 扩展名与真实格式一致（PNG / WebP / MP3 / AAC / TTF）
  4. `client/dist` 包含全部同名路径
  5. 生产模式（`server.js` 托管 `dist`）全部 200
  6. 占位字体被浏览器实际加载（`@font-face` 生效）
- **构建产物核对**：`dist/images` 75 个（原 39 + 新 36）、`dist/audio` 19 个、`dist/resources` 15 个、`dist/fonts` 1 个；`dist/images` 合计 1.9MB。

### 3.4 替换方式（真素材到位后）

1. 按清单 `path` **同路径同名覆盖**（如 `client/assets/images/icons/icon_world_tree.png`）。
2. 重新执行 `cd client; npx vite build`；无需改 `assets.js`、清单或测试。
3. 若替换后尺寸 / 格式变化，只需保证扩展名与真实格式一致（测试会校验 magic bytes）。
4. 替换真实音频时保持文件名不变；接入播放器后再补播放回归。
5. 如误删占位，重新执行 `python scripts/generate_placeholders.py` 即可恢复。

### 3.5 待替换清单

**图片（36）**

- 图标 4：`icon_world_tree`、`icon_tide_trial`、`icon_smith_order`、`icon_world_boss`
- 道具 6：`item_jade_premium`、`item_blessing_oil`、`item_inherit_stone`、`item_orange_armor`、`item_wing_shard`、`item_pet_egg`
- 技能 2：`skill_piercing_arrow`、`skill_chaos_slash`
- UI 2：`ui_nav_icons_sheet`、`ui_refine_success_bg`
- 商城 4：`store_first_charge_card`、`store_monthly_card`、`store_battle_pass_card`、`store_growth_fund_card`
- NPC 4：`npc_blacksmith`、`npc_merchant`、`npc_guild_steward`、`npc_warehouse_keeper`
- 行会 3：`guild_banner_icon`、`guild_season_badge`、`guild_siege_card_bg`
- 地图 1：`map_underground_mine.webp`
- Keyart 6：`keyart_tide_trial_16x9`、`keyart_forge_loot_16x9`、`keyart_equipment_build_16x9`、`keyart_equipment_trade_16x9`、`keyart_smith_order_16x9`、`keyart_guild_season_16x9`
- 竖版广告 4：`ad_forge_vertical_9x16`、`ad_equipment_build_vertical_9x16`、`ad_tide_clear_vertical_9x16`、`ad_first_charge_vertical_9x16`

**音频（19）**

- P0 SFX 10：`sfx_forge_enter_01`、`sfx_choice_select_01`、`sfx_chop_hit_01`、`sfx_combo_10_01`、`sfx_combo_20_01`、`sfx_drop_orange_01`、`sfx_equip_01`、`sfx_refine_success_01`、`sfx_refine_fail_01`、`sfx_reward_claim_01`（`.mp3`）
- P1 SFX 7：`sfx_boss_intro_01`、`sfx_boss_phase_01`、`sfx_boss_enrage_01`、`sfx_skill_burst_01`、`sfx_tide_start_01`、`sfx_order_submit_01`、`sfx_dungeon_clear_01`（`.mp3`）
- P2 BGM 2：`bgm_town_darkstone_loop`、`bgm_boss_battle_loop`（`.aac`，占位为 12 秒循环；文档目标 30–60 秒）

**SVG（15）**

`icon_forge`、`icon_world_tree`、`icon_build_crit`、`icon_build_leech`、`icon_build_fire_rain`、`icon_build_counter`、`icon_legendary_drop`、`icon_tide_trial`、`icon_smith_order`、`icon_world_boss`、`ui_equipment_card`、`ui_share_card_bg`、`map_brave_forest`、`map_frozen_gorge`、`map_demon_rift`

**字体（1）**

`client/assets/fonts/xuantie_placeholder.ttf`（字族 `Xuantie Placeholder`；仅 ASCII 方块字形，中文回退系统字体）

---

## 4. 仍未实现 / 未验证（区分状态）

### 4.1 已验证

- 17 项口径裁定已落盘，docs 仅做加注与交叉引用。
- 服务端拒绝 `level=1000`、`power=1e9`、五维 9999、装备 power 999999 / slot wing、gold 1e15；合法 1 级与 level=600 存档被接受。
- 榜单无 token 401；有 token 200；JWT 缺失启动提示。
- 36 图 / 15 SVG / 19 音频 / 1 字体在开发服务器与生产 `dist` 均 200；构建产物齐全；扩展名与 magic bytes 一致。
- 占位字体被浏览器实际加载；生成脚本重复运行哈希一致。
- 全量 41 条 E2E 通过；`vite build` 成功。

### 4.2 未验证

| 项 | 状态 | 说明 |
|---|---|---|
| 音频在游戏内播放 | **未验证** | 无 `AudioManager` / 播放调用；仅验证文件可 HTTP 读取、ffmpeg 可解码 |
| 占位图在场景中实际渲染 | **未验证** | 14 张已进预加载；导航图集、商城卡、NPC、行会、地图、买量图未接 UI |
| 真实玩家存档回放 | **未验证** | 安全容差只用构造存档验证 |
| 登录态榜单前端渲染 | **未验证** | 仅核对 `SocialScene` 已带 Bearer；未在浏览器登录后拉榜 |
| 移动端真机 / 弱网 | **未验证（本轮）** | 未复跑历史移动端报告 |
| 服务端掉落 / 经济权威模拟 | **未实现** | 当前只做上限校验与战力重算 |

### 4.3 仍未实现（裁定不等于交付）

套装加成计入战力（D6）、转生整套（D11）、月卡 / 终身卡离线倍率（D12）、VIP 副本加次与五副本体系（D14）、22 档装备基准值表（D15）、连击保底（D4）、12 职业 / 进化链（D7）、音频播放与音量 / 静音、怪物立绘、日常 / 成就 / 邮件 / 红点、行会 / 交易行 / 支付 / 防沉迷等（详见原核查 §6.2 与 `work/` 中间产物）。

---

## 5. 本轮改动文件与产物

**文档**

- 新增 [`docs/10-文档口径裁定表.md`](file:///d:/CODE/qiji/docs/10-%E6%96%87%E6%A1%A3%E5%8F%A3%E5%BE%84%E8%A3%81%E5%AE%9A%E8%A1%A8.md)
- 修改 `docs/02-角色装备与养成系统.md`、`docs/03-世界副本与社交系统.md`、`docs/09-界面原型与流程图.md`、`docs/game-design-balance.md`、`docs/user-manual.md`、`docs/README.md`（均为加注 / 索引）
- 新增 `docs/assets/placeholder-manifest.json`、`docs/assets/placeholder-assets.md`

**服务端 / 配置**

- [`server.js`](file:///d:/CODE/qiji/server.js)：权威校验、战力重算、JWT 环境变量、`PORT/DB_PATH`、榜单鉴权
- 新增 [`.env.example`](file:///d:/CODE/qiji/.env.example)

**素材 / 前端**

- [`scripts/generate_placeholders.py`](file:///d:/CODE/qiji/scripts/generate_placeholders.py)：确定性生成 71 个占位文件
- `client/assets/images/**`（36 张新图）、`client/assets/audio/**`（19）、`client/assets/resources/art/**`（15）、`client/assets/fonts/xuantie_placeholder.ttf`
- [`client/src/config/placeholderAssets.js`](file:///d:/CODE/qiji/client/src/config/placeholderAssets.js)（自动生成）
- [`client/src/config/assets.js`](file:///d:/CODE/qiji/client/src/config/assets.js)：接入占位图
- [`client/index.html`](file:///d:/CODE/qiji/client/index.html)：`@font-face`

**测试**

- 新增 [`tests/e2e/save-security.spec.js`](file:///d:/CODE/qiji/tests/e2e/save-security.spec.js)（10 条）
- 新增 [`tests/e2e/placeholder-assets.spec.js`](file:///d:/CODE/qiji/tests/e2e/placeholder-assets.spec.js)（6 条）
- 原有 `game-test.spec.js`、`doc-alignment.spec.js` 未改，全部通过

**中间产物**

- `2026-11-01/game-doc-audit/work/doc-mechanics.md`、`verify-growth.md`、`verify-combat.md`、`verify-econ.md`、`asset-inventory.md`
- `2026-11-01/game-doc-audit/work/placeholder-hashes-before.txt`（确定性比对用）

---

## 6. 复现命令

```powershell
# 生成 / 恢复占位素材（确定性、离线）
python scripts/generate_placeholders.py

# 生产构建（会复制 client/assets 到 dist）
cd client; npx vite build

# 全量 E2E（自动起 vite:8080；占位用例要求先 build）
npx playwright test --reporter=list

# 仅安全用例
npx playwright test tests/e2e/save-security.spec.js --reporter=list

# 仅占位素材用例
npx playwright test tests/e2e/placeholder-assets.spec.js --reporter=list

# 服务端（生产 / 调试需设置密钥）
$env:JWT_SECRET="<your-secret>"; $env:PORT="3001"; node server.js
```
