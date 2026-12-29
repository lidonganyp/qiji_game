# 《玄铁战纪》素材盘点（2026-11-01）

> 盘点范围：`client/src/**`、`client/index.html`、`client/build/mvp-demo/index.html`、`client/assets/**`、`server.js`、`docs/`、`docs/assets/**`，以及构建产物 `client/dist/**`（仅用于核对生产链路）。
> 核对手段：静态检索 + 文件系统逐文件核对 + Python PIL 11.3.0 读取真实格式/分辨率/色彩模式 + MD5 去重。本机未安装 ImageMagick（`magick`/`identify` 均不存在），分辨率均来自 PIL 实测，非推测。
> 统计口径：一条“引用”= 一个素材路径声明或一个代码消费点。`assets.js` 中 10 个图片对象共 55 条路径声明；另有 5 处代码消费点、1 处系统字体、1 处 emoji 占位、1 个无任何代码引用的副本，合计 **63 处**。

---

## 引用清单

路径基准：`assets.js:7` 定义 `const IMG_BASE = './assets/images'`，下表“引用路径”按展开后的最终路径记录。

### A. `client/src/config/assets.js`（55 条路径声明）

| 引用位置 文件:行号 | 引用路径 | 文件存在? | 是否实际加载 |
|---|---|---|---|
| client/src/config/assets.js:11 | client/assets/images/characters/character_swordsman.png | 是 | 是（`main.js:100` 预加载，`MainScene.js:266` 实际渲染） |
| client/src/config/assets.js:12 | client/assets/images/characters/character_mage.png | 是 | 是（预加载；创建角色/主界面可渲染） |
| client/src/config/assets.js:13 | client/assets/images/characters/character_archer.png | 是 | 是（预加载；创建角色/主界面可渲染） |
| client/src/config/assets.js:14 | client/assets/images/characters/character_hybrid.png | 是 | 是（预加载；创建角色/主界面可渲染） |
| client/src/config/assets.js:21 | client/assets/images/maps/map_brave_forest.webp | 是（内容实为 PNG） | 是（经 `MAP_IMAGES` 预加载；`ForgeScene.js:85-93` 作为熔炉背景） |
| client/src/config/assets.js:23 | client/assets/images/maps/map_frozen_gorge.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:25 | client/assets/images/maps/map_enchanted_forest.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:27 | client/assets/images/maps/map_demon_rift.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:29 | client/assets/images/maps/map_deep_sea.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:31 | client/assets/images/maps/map_dead_desert.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:33 | client/assets/images/maps/map_sky_temple.webp | 是（内容实为 PNG） | 是（同上） |
| client/src/config/assets.js:38 | client/assets/images/bosses/boss_golden_dragon.png | 是 | 是（预加载）；**无任何场景使用** |
| client/src/config/assets.js:39 | client/assets/images/bosses/boss_frost_colossus.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:40 | client/assets/images/bosses/boss_rift_lord.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:41 | client/assets/images/bosses/boss_sea_emperor.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:42 | client/assets/images/bosses/boss_sky_sovereign.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:47 | client/assets/images/items/equip_white_sword.png | 是 | 是（预加载，`UIComponents.js:698` 品质图标实际渲染） |
| client/src/config/assets.js:48 | client/assets/images/items/equip_green_sword.png | 是 | 是（预加载 + 品质图标渲染） |
| client/src/config/assets.js:49 | client/assets/images/items/equip_blue_sword.png | 是 | 是（预加载 + 品质图标渲染） |
| client/src/config/assets.js:50 | client/assets/images/items/equip_purple_sword.png | 是 | 是（预加载 + 品质图标渲染） |
| client/src/config/assets.js:51 | client/assets/images/items/equip_orange_sword.png | 是 | 是（预加载 + 品质图标渲染） |
| client/src/config/assets.js:56 | client/assets/images/items/item_orange_weapon.png | 是 | 是（经 `ITEM_IMAGES` 预加载）；`SLOT_IMAGES` 本身无消费 |
| client/src/config/assets.js:57 | client/assets/images/items/equip_white_sword.png | 是 | 是（同路径已被预加载）；`SLOT_IMAGES` 无消费，且为武器占位 |
| client/src/config/assets.js:58 | client/assets/images/items/equip_white_sword.png | 是 | 是（同上）；头盔槽位用武器图占位 |
| client/src/config/assets.js:59 | client/assets/images/items/equip_white_sword.png | 是 | 是（同上）；手套槽位用武器图占位 |
| client/src/config/assets.js:60 | client/assets/images/items/equip_white_sword.png | 是 | 是（同上）；鞋子槽位用武器图占位 |
| client/src/config/assets.js:61 | client/assets/images/items/equip_white_sword.png | 是 | 是（同上）；腿甲槽位用武器图占位 |
| client/src/config/assets.js:62 | client/assets/images/items/item_spirit_stone.png | 是 | 是（经 `ITEM_IMAGES` 预加载）；`SLOT_IMAGES` 无消费 |
| client/src/config/assets.js:63 | client/assets/images/items/item_refine_stone.png | 是 | 是（经 `ITEM_IMAGES` 预加载）；`SLOT_IMAGES` 无消费 |
| client/src/config/assets.js:68 | client/assets/images/items/item_spirit_stone.png | 是 | 是（预加载）；**无任何场景直接使用** |
| client/src/config/assets.js:69 | client/assets/images/items/item_refine_stone.png | 是 | 是（预加载）；无任何场景直接使用 |
| client/src/config/assets.js:70 | client/assets/images/items/item_treasure_chest.png | 是 | 是（预加载）；无任何场景直接使用 |
| client/src/config/assets.js:71 | client/assets/images/items/item_orange_weapon.png | 是 | 是（预加载）；无任何场景直接使用 |
| client/src/config/assets.js:76 | client/assets/images/skills/skill_ground_slash.png | 是 | 是（预加载，且同一路径重复进入预加载）；渲染函数无调用 |
| client/src/config/assets.js:77 | client/assets/images/skills/skill_heal.png | 是 | 是（预加载）；渲染函数无调用 |
| client/src/config/assets.js:78 | client/assets/images/skills/skill_ground_slash.png | 是 | 是（与 :76 同路径，重复预加载）；暴击暂用斩击替代 |
| client/src/config/assets.js:79 | client/assets/images/skills/skill_fireball.png | 是 | 是（预加载）；渲染函数无调用 |
| client/src/config/assets.js:80 | client/assets/images/skills/skill_shield.png | 是 | 是（预加载）；渲染函数无调用 |
| client/src/config/assets.js:81 | client/assets/images/skills/skill_thunder.png | 是 | 是（预加载）；渲染函数无调用 |
| client/src/config/assets.js:86 | client/assets/images/ui/ui_share_card_bg.png | 是 | 是（预加载）；**无任何场景使用**（分享卡功能未实现） |
| client/src/config/assets.js:87 | client/assets/images/ui/ui_reward_popup_bg.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:88 | client/assets/images/ui/ui_equip_card_bg.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:93 | client/assets/images/icons/icon_forge.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:94 | client/assets/images/icons/icon_legendary_drop.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:95 | client/assets/images/icons/icon_build_crit.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:96 | client/assets/images/icons/icon_build_leech.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:97 | client/assets/images/icons/icon_build_fire.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:98 | client/assets/images/icons/icon_build_counter.png | 是 | 是（预加载）；无任何场景使用 |
| client/src/config/assets.js:103 | client/assets/images/maps/map_brave_forest.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:104 | client/assets/images/maps/map_frozen_gorge.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:105 | client/assets/images/maps/map_enchanted_forest.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:106 | client/assets/images/maps/map_demon_rift.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:107 | client/assets/images/maps/map_deep_sea.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:108 | client/assets/images/maps/map_dead_desert.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |
| client/src/config/assets.js:109 | client/assets/images/maps/map_sky_temple.webp | 是（内容实为 PNG） | 是（预加载；经 `ForgeScene` 使用） |

### B. 其他引用点

| 引用位置 文件:行号 | 引用路径 | 文件存在? | 是否实际加载 |
|---|---|---|---|
| client/src/config/assets.js:114-131 + client/src/main.js:100 | `PRELOAD_LIST`（40 个数组元素 / 39 个唯一路径） | 39/39 存在 | 是（启动时阻塞式全量预加载） |
| client/src/scenes/ForgeScene.js:85-93 | `MONSTER_IMAGES[monster.map]`（7 个地图键，与 `MAP_IMAGES` 完全重复） | 是 | 是（依赖 `MAP_IMAGES` 的缓存，alpha 0.15 作背景） |
| client/src/display/UIComponents.js:698-704 | `EQUIP_QUALITY_IMAGES[quality]`（5 张） | 是 | 是（`createItemIcon` 实际渲染） |
| client/src/display/UIComponents.js:765-771 | `CHARACTER_IMAGES[classId]`（4 张） | 是 | 是（`createCharacterImage`，仅 `MainScene.js:266` 调用） |
| client/src/display/UIComponents.js:794-802 | `SKILL_IMAGES[skillId]`（5 个唯一路径） | 是 | **否**（`createSkillImage` 全仓库无调用点） |
| client/src/core/AssetLoader.js:53-73 | 无硬编码路径；`img.src = path` 由调用方传入 | — | 加载器本身可工作；`preload` 捕获错误后仅 `console.warn`，静默降级 |
| client/index.html:38 | `font-family: "Microsoft YaHei", sans-serif` | 是（系统字体，非文件素材） | 是（不产生字体文件请求） |
| client/build/mvp-demo/index.html:244、875 等 82 行 | 无图片/音频路径，全部为 emoji（如 `⚔️`、`🛡️`）与 CSS 渐变 | — | 不加载任何素材文件 |
| client/assets/resources/art/generated/icons/icon_forge.png | 无代码引用（文件名与 `images/icons/icon_forge.png` 同名不同内容） | 是 | **否**（孤儿副本，无任何代码/配置引用） |

**引用结论**：63 处引用中，40 个文件真实存在且格式可解码；`SLOT_IMAGES`（8 条）与 `createSkillImage` 属于死代码/死配置；BOSS、道具、技能、UI、图标共 **23 张、约 54.8 MB** 被启动预加载但从未渲染。`mvp-demo` 单文件版零素材引用，完全依靠 emoji，是另一套“素材欠账”。

---

## 文档要求但缺失的素材

文档基准：`docs/assets/文生图生成规格.md`（64 张图，含文件名/尺寸/格式）、`docs/assets/asset-manifest.json`（15 个 SVG 占位）、`docs/08-开发规范与工具.md` §2（音频清单）、§10（资源排期与台账）、`docs/01`/`docs/02`/`docs/03`（地图、BOSS、装备/道具、NPC 的视觉要求）、`docs/09`（UI-001~038 页面）。

### 1. 图像缺口总账

| 口径 | 数量 |
|---|---|
| 文档要求的图片（`文生图生成规格.md`） | 64 |
| 同名文件已存在（其中 7 个 `.webp` 实为 PNG） | 15 |
| 有近似命名版本、可重命名/复检后复用 | 13 |
| **完全缺失（需新制作）** | **36** |
| 文档要求但仓库一个都没有的音频 | 19 |
| `asset-manifest.json` 声称“已生成”的 SVG 占位 | 15（实际 0 个存在） |

### 2. 完全缺失的图像（36）

| 类别 | 缺失文件 |
|---|---|
| 图标（4） | `icon_world_tree.png`、`icon_tide_trial.png`、`icon_smith_order.png`、`icon_world_boss.png` |
| 道具（6） | `item_jade_premium.png`、`item_blessing_oil.png`、`item_inherit_stone.png`、`item_orange_armor.png`、`item_wing_shard.png`、`item_pet_egg.png` |
| 技能（2） | `skill_piercing_arrow.png`、`skill_chaos_slash.png` |
| UI（2） | `ui_nav_icons_sheet.png`、`ui_refine_success_bg.png` |
| 商城（4） | `store_first_charge_card.png`、`store_monthly_card.png`、`store_battle_pass_card.png`、`store_growth_fund_card.png` |
| NPC（4） | `npc_blacksmith.png`、`npc_merchant.png`、`npc_guild_steward.png`、`npc_warehouse_keeper.png` |
| 行会（3） | `guild_banner_icon.png`、`guild_season_badge.png`、`guild_siege_card_bg.png` |
| 地图（1） | `map_underground_mine.webp` |
| 买量 Keyart（6） | `keyart_tide_trial_16x9.webp`、`keyart_forge_loot_16x9.webp`、`keyart_equipment_build_16x9.webp`、`keyart_equipment_trade_16x9.webp`、`keyart_smith_order_16x9.webp`、`keyart_guild_season_16x9.webp` |
| 买量竖版（4） | `ad_forge_vertical_9x16.webp`、`ad_equipment_build_vertical_9x16.webp`、`ad_tide_clear_vertical_9x16.webp`、`ad_first_charge_vertical_9x16.webp` |

### 3. 命名/扩展名不一致（13，已有近似版本）

| 文档要求文件 | 仓库现有文件 | 差异类型 |
|---|---|---|
| `icon_build_fire_rain.png` | `images/icons/icon_build_fire.png` | 名称截断 |
| `ui_equipment_card.png` | `images/ui/ui_equip_card_bg.png` | 名称不同 |
| `character_sword_cultivator.png` | `images/characters/character_swordsman.png` | 名称不同 |
| `character_mage_cultivator.png` | `images/characters/character_mage.png` | 名称不同 |
| `character_archer_cultivator.png` | `images/characters/character_archer.png` | 名称不同 |
| `character_demon_sword.png` | `images/characters/character_hybrid.png` | 名称不同（语义推测） |
| `boss_golden_dragon.webp` | `images/bosses/boss_golden_dragon.png` | 扩展名不同 |
| `boss_rift_lord.webp` | `images/bosses/boss_rift_lord.png` | 扩展名不同 |
| `boss_frost_golem.webp` | `images/bosses/boss_frost_colossus.png` | 名称不同 |
| `skill_sword_combo.png` | `images/skills/skill_ground_slash.png` | 名称不同 |
| `skill_fire_rain.png` | `images/skills/skill_fireball.png` | 名称不同 |
| `map_deepsea_ruins.webp` | `images/maps/map_deep_sea.webp` | 名称不同 |
| `map_death_sandsea.webp` | `images/maps/map_dead_desert.webp` | 名称不同 |

> 另有 `map_enchanted_forest.webp`（仓库有、文档规格无）与 `boss_sea_emperor.png`、`boss_sky_sovereign.png`、`skill_heal/shield/thunder/fireball`、`equip_*_sword` 等代码自造资产，未登记在 `image-generation-manifest.json`，属于“有素材无台账”。

### 4. 音频缺口（19 个，仓库 0 个）

| 优先级 | 文件 |
|---|---|
| P0（10，主包） | `sfx_forge_enter_01.mp3`、`sfx_choice_select_01.mp3`、`sfx_chop_hit_01.mp3`、`sfx_combo_10_01.mp3`、`sfx_combo_20_01.mp3`、`sfx_drop_orange_01.mp3`、`sfx_equip_01.mp3`、`sfx_refine_success_01.mp3`、`sfx_refine_fail_01.mp3`、`sfx_reward_claim_01.mp3` |
| P1（7，audio 分包） | `sfx_boss_intro_01.mp3`、`sfx_boss_phase_01.mp3`、`sfx_boss_enrage_01.mp3`、`sfx_skill_burst_01.mp3`、`sfx_tide_start_01.mp3`、`sfx_order_submit_01.mp3`、`sfx_dungeon_clear_01.mp3` |
| P2（2，分包） | `bgm_town_darkstone_loop.aac`、`bgm_boss_battle_loop.aac` |

代码侧完全没有音频引用（未检索到 `mp3`/`ogg`/`wav`/`Audio(`/`load.audio`），因此 19 个音频不仅不存在，连播放链路也未实现（无音量 ≤70% 与静音开关实现）。

### 5. 文档层面其他缺口

- `docs/08` §10.1 要求“地图剪影 7 张、BOSS 卡片、装备光效规则”：7 张地图有整幅插画但**没有剪影版**；`boss_card` 类型资产 0 个；装备光效仅代码画框，无规范文档。
- `docs/08` §10.0 要求“字体规范”文档（字号/行高/字重/低端机降级），仓库无对应文档；代码使用系统 `Microsoft YaHei`，无 ttf/woff 资产，也不存在字体引用。
- `docs/assets/asset-manifest.json` 的 15 条 `client/assets/resources/art/**/*.svg` 全部不存在；该目录下只剩 1 个 PNG（`icon_forge.png`），说明“SVG 占位 → 位图替换”的流水线已断档且台账未更新。
- `docs/03` §14.1/§14.3 的世界 BOSS 是“冰霜巨龙·赛伦、古树魔王·艾尔根、九头蛇皇·纳迦、沙海死神·卡隆、炽天使长·艾瑞斯”，代码 `BOSS_IMAGES` 是“golden_dragon / frost_colossus / rift_lord / sea_emperor / sky_sovereign”，**名称体系与文档不一致**，即使补 BOSS 图也无法按文档命名直接入库。

---

## 素材质量问题

### 1. 体积：全部 40 个文件均超过 1MB

- `client/assets/images` 39 个文件合计 **86,059,110 字节（约 82.1 MB）**；加 1 个孤儿副本共 **88,057,721 字节（约 84.0 MB）**。
- 启动预加载即拉取 **39 张 ≈82.1 MB**，与 `docs/08` “首包 <3.2MB / <4MB” 的预算相差约 **25 倍**；`client/src/main.js:100` 在 55%~70% 进度之间串行等待，弱网/移动端首屏基本不可用。
- 其中 **23 张（57,510,784 字节 ≈54.8 MB）** 预加载后从未渲染（5 BOSS + 4 道具 + 5 技能 + 3 UI + 6 图标）。

| 文件 | 实测格式 | 分辨率 | 大小(MB) | 备注 |
|---|---|---|---|---|
| images/bosses/boss_frost_colossus.png | PNG | 1536×1024 | 2.72 | 超 1MB |
| images/bosses/boss_golden_dragon.png | PNG | 1536×1024 | 2.57 | 超 1MB |
| images/bosses/boss_rift_lord.png | PNG | 1536×1024 | 2.18 | 超 1MB |
| images/bosses/boss_sea_emperor.png | PNG | 1536×1024 | 2.67 | 超 1MB |
| images/bosses/boss_sky_sovereign.png | PNG | 1536×1024 | 2.76 | 超 1MB |
| images/characters/character_archer.png | PNG | 1024×1536 | 2.27 | 超 1MB、无 alpha |
| images/characters/character_hybrid.png | PNG | 1024×1536 | 2.65 | 超 1MB、无 alpha |
| images/characters/character_mage.png | PNG | 1024×1536 | 2.44 | 超 1MB、无 alpha |
| images/characters/character_swordsman.png | PNG | 1024×1536 | 2.56 | 超 1MB、无 alpha |
| images/icons/icon_build_counter.png | PNG | 1254×1254 | 2.03 | 超 1MB、无 alpha |
| images/icons/icon_build_crit.png | PNG | 1254×1254 | 1.72 | 超 1MB、无 alpha |
| images/icons/icon_build_fire.png | PNG | 1254×1254 | 1.77 | 超 1MB、无 alpha |
| images/icons/icon_build_leech.png | PNG | 1254×1254 | 1.79 | 超 1MB、无 alpha |
| images/icons/icon_forge.png | PNG | 1254×1254 | 1.75 | 超 1MB、无 alpha |
| images/icons/icon_legendary_drop.png | PNG | 1254×1254 | 1.72 | 超 1MB、无 alpha |
| images/items/equip_blue_sword.png | PNG | 1254×1254 | 1.91 | 超 1MB、无 alpha |
| images/items/equip_green_sword.png | PNG | 1254×1254 | 1.27 | 全库最小，仍超 1MB |
| images/items/equip_orange_sword.png | PNG | 1254×1254 | 1.71 | 超 1MB、无 alpha |
| images/items/equip_purple_sword.png | PNG | 1254×1254 | 2.09 | 超 1MB、无 alpha |
| images/items/equip_white_sword.png | PNG | 1254×1254 | 1.64 | 超 1MB、无 alpha |
| images/items/item_orange_weapon.png | PNG | 1254×1254 | 2.01 | 超 1MB、无 alpha |
| images/items/item_refine_stone.png | PNG | 1254×1254 | 1.61 | 超 1MB、无 alpha |
| images/items/item_spirit_stone.png | PNG | 1254×1254 | 1.53 | 超 1MB、无 alpha |
| images/items/item_treasure_chest.png | PNG | 1254×1254 | 1.52 | 超 1MB、无 alpha |
| images/maps/map_brave_forest.webp | **PNG** | 1536×1024 | 2.45 | 扩展名伪造、超 1MB |
| images/maps/map_dead_desert.webp | **PNG** | 1536×1024 | 2.25 | 扩展名伪造、超 1MB |
| images/maps/map_deep_sea.webp | **PNG** | 1536×1024 | 2.17 | 扩展名伪造、超 1MB |
| images/maps/map_demon_rift.webp | **PNG** | 1536×1024 | 2.45 | 扩展名伪造、超 1MB |
| images/maps/map_enchanted_forest.webp | **PNG** | 1536×1024 | 2.69 | 扩展名伪造、超 1MB |
| images/maps/map_frozen_gorge.webp | **PNG** | 1536×1024 | 2.73 | 扩展名伪造、超 1MB |
| images/maps/map_sky_temple.webp | **PNG** | 1536×1024 | 2.56 | 扩展名伪造、超 1MB |
| images/skills/skill_fireball.png | PNG | 1254×1254 | 1.75 | 超 1MB、无 alpha |
| images/skills/skill_ground_slash.png | PNG | 1254×1254 | 1.78 | 超 1MB、无 alpha |
| images/skills/skill_heal.png | PNG | 1254×1254 | 1.61 | 超 1MB、无 alpha |
| images/skills/skill_shield.png | PNG | 1254×1254 | 2.01 | 超 1MB、无 alpha |
| images/skills/skill_thunder.png | PNG | 1254×1254 | 1.89 | 超 1MB、无 alpha |
| images/ui/ui_equip_card_bg.png | PNG | 1536×1024 | 2.48 | 超 1MB；文档要求 1024×512 |
| images/ui/ui_reward_popup_bg.png | PNG | 1536×1024 | 1.85 | 超 1MB；文档要求 900×600 |
| images/ui/ui_share_card_bg.png | PNG | 1536×1024 | 2.50 | 超 1MB；文档要求 900×500 |
| resources/art/generated/icons/icon_forge.png | PNG | 1254×1254 | 1.91 | 超 1MB、无引用 |

### 2. 格式与扩展名

- **7 个 `.webp` 全部是 PNG 伪装**：文件头均为 `89 50 4E 47 0D 0A 1A 0A`（PNG），PIL 实测 `format=PNG`。若静态服务器按扩展名返回 `image/webp`，部分客户端会拒绝解码；同时也完全失去 WebP 的压缩收益。
- **全部 40 张 PNG 的色彩模式均为 RGB，没有 alpha 通道**。图标、立绘、技能图标在 `docs/assets/image-generation-manifest.json` 中明确要求 `transparent` 背景，现素材无法抠图/叠加，只能带底色整块贴在品质边框里；`UIComponents.js` 的 emoji 回退因此几乎不会触发，界面会显得“贴图块”。
- 无 JPEG/JPEG2000/AVIF 变体；无九宫格/图集（texture atlas），39 张独立请求无法合并批次。

### 3. 命名

- 现有文件整体符合 `<分类>_<名称>` 约定（`character_`/`boss_`/`map_`/`item_`/`equip_`/`skill_`/`ui_`/`icon_`），目录也按类别分。
- 与文档存在 **13 项命名/扩展名漂移**（见上节表格），且 `docs/assets/asset-manifest.json` 记录的 15 个 `.svg` 路径与当前 `images/` 结构完全不同，台账无法追溯。
- 品质装备命名把“品质 + 槽位”写进文件名（`equip_white_sword`），但实际被 6 个不同槽位复用，文件名与用途不符。
- `BOSS_IMAGES` 与 `docs/03` 的 BOSS 名称体系不一致，补图后无法同名入库。

### 4. 重复与冗余

- **同名双副本**：`client/assets/images/icons/icon_forge.png`（1,839,747 字节）与 `client/assets/resources/art/generated/icons/icon_forge.png`（1,998,611 字节）同名不同内容；MD5 不同，整图逐像素差均值 R40/G21/B12，属于两次独立生成，不是同一文件的拷贝。后者无任何引用，建议只保留一份。
- **预加载重复路径**：`PRELOAD_LIST` 40 条元素只有 39 个唯一路径，`skill_ground_slash` 因 `slash` 与 `crit` 两条声明被请求两次（`AssetLoader` 有 Promise 去重，但计数与进度会重复）。
- **配置重复**：`MONSTER_IMAGES`（7 条）与 `MAP_IMAGES`（7 条）指向完全相同的 7 个文件，两份配置无差异；`MONSTER_IMAGES` 不在预加载列表，实际靠 `MAP_IMAGES` 兜底，语义易误读。
- **逻辑复用**：`SLOT_IMAGES` 中 `armor/helmet/gloves/boots/leggings` 5 个槽位都指向 `equip_white_sword.png`（武器图），`ring` 用灵石图、`necklace` 用淬炼石图，槽位图标实际上不存在。
- **尺寸超规格**：文档要求图标 256×256/512×512、地图与 BOSS 1280×720、角色 768×1024、UI 900×500~600；现状图标/道具/技能 1254×1254、地图/BOSS 1536×1024、角色 1024×1536、UI 1536×1024，全部超 2~5 倍，且多处宽高比不符（地图 3:2 vs 16:9、分享卡 3:2 vs 1.8:1）。

### 5. 生产链路问题（比单个文件更致命）

- `client/vite.config.js` 没有 `publicDir` 配置，`client/assets` 也不在 Vite 的 `public/` 目录内；构建产物 `client/dist/**` 只有 `index.html` 与两个 JS chunk（`index-BlLZl8B1.js`、`pixi-C33rf9E2.js`），**没有任何图片**。
- 构建后的 JS 中仍保留 `assets/images` 字符串（1 处命中），而 `server.js:476` 用 `express.static(client/dist)` 托管；线上访问 `./assets/images/...` 全部 404，`AssetLoader` 只 `console.warn` 静默失败，最终整站回退到 emoji/纯色背景。
- 结论：素材不仅“大且格式错”，当前发布路径下**根本不会被提供**，需要先把素材纳入 `public/`（或在 Vite 中 `publicDir` 指向 assets 并改写 `IMG_BASE`）再谈压缩。

---

## 缺失素材补齐建议

> 原则：沿用文档文件名与 `<分类>_<名称>` 约定，避免再次命名漂移；不引入外部商用素材，全部按 `docs/08` §10.3 的原创/AI 审核要求自产；先解决“格式、体积、透明、上线可达”，再补新图。

### 0. 先做的不生成新图的动作（优先级最高）

| 动作 | 具体建议 | 理由 |
|---|---|---|
| 修上线链路 | `client/vite.config.js` 增 `publicDir: 'assets'`（或把素材移到 `client/public/assets/images`），保持 `IMG_BASE='./assets/images'` 不变 | 否则 39 张图线上全 404，补图也无意义 |
| 7 个假 WebP | 用真实 WebP 重编码（`cwebp -q 80`），文件名保持 `map_*.webp` | 与文档规格一致，同时减小体积 |
| 全部图标/立绘加 alpha | 导出 RGBA/带透明通道的 PNG 或 WebP | 文档要求 `transparent`，UI 叠加必需 |
| 尺寸归一 | 图标/道具/技能 256×256；地图/BOSS 1280×720；角色 768×1024；UI 按文档 900×500/900×600/1024×512 | 现有尺寸超规格 2~5 倍，是 82MB 的主因 |
| 23 张无消费图 | 从 `PRELOAD_LIST` 移除 BOSS/技能/UI/图标/道具，改按场景懒加载 | 可立即减少约 54.8MB 启动流量 |
| 重命名对齐 | 按下方 13 项映射改文件名并同步 `assets.js`/台账 | 消除台账与现实脱节 |
| 去重 | 删除 `resources/art/generated/icons/icon_forge.png`，只保留 `images/icons/icon_forge.png` | 同名两版，后者无引用 |

### 1. P0（首 5 分钟必需，按文档命名）

| 建议文件名 | 尺寸 | 格式 | 理由 |
|---|---|---|---|
| `client/assets/images/ui/ui_nav_icons_sheet.png` | 1024×256（7 格 128×128 图标） | PNG-8 透明，≤64KB | `docs/08` P0 图标；替代当前 emoji 底栏（`mvp-demo:244` 的 `S_IC`） |
| `client/assets/images/ui/ui_refine_success_bg.png` | 900×600 | PNG/WebP，≤150KB | 淬炼成功弹窗 P0，代码已有 popup 无底图 |
| `client/assets/images/icons/icon_world_tree.png` | 256×256 | PNG-8 透明，≤32KB | 文档 P0 入口图标，世界树 A/B 分支 |
| `client/assets/images/icons/icon_tide_trial.png` | 256×256 | PNG-8 透明，≤32KB | 魔潮试炼入口，P0 素材验证 |
| `client/assets/images/icons/icon_smith_order.png` | 256×256 | PNG-8 透明，≤32KB | 铁匠铺订单入口（`docs/08` P0/P1） |
| `client/assets/images/icons/icon_world_boss.png` | 256×256 | PNG-8 透明，≤32KB | 世界 BOSS 入口与首杀战报 |
| `client/assets/images/store/store_first_charge_card.png` | 1024×512 | PNG/WebP，≤150KB | 商城 P0（UI-017/018），现无任何商城视觉 |
| `client/assets/images/keyart/keyart_tide_trial_16x9.webp` | 1920×1080 | WebP q80，≤400KB | 买量主素材 P0，文档 §4.3 已给提示词 |
| `client/assets/images/items/item_jade_premium.png` | 256×256 | PNG-8 透明，≤32KB | 仙玉/充值货币，支付结果弹窗必需 |
| `client/assets/images/items/item_inherit_stone.png` | 256×256 | PNG-8 透明，≤32KB | 继承系统 P0（UI-014） |
| `client/assets/images/items/item_blessing_oil.png` | 256×256 | PNG-8 透明，≤32KB | 淬炼保护材料（UI-013） |
| `client/assets/images/skills/skill_piercing_arrow.png` | 256×256 | PNG-8 透明，≤32KB | 弓修三选一，补齐技能图标矩阵 |
| `client/assets/images/skills/skill_chaos_slash.png` | 256×256 | PNG-8 透明，≤32KB | 魔剑仙三选一，补齐技能图标矩阵 |

### 2. P1（留存/社交/养成）

| 建议文件名 | 尺寸 | 格式 | 理由 |
|---|---|---|---|
| `images/items/item_orange_armor.png` | 256×256 | PNG 透明 ≤32KB | 橙装需要武器/护甲双图标，现只有 `item_orange_weapon.png` |
| `images/items/item_wing_shard.png`、`item_pet_egg.png` | 256×256 | PNG 透明 ≤32KB | 翅膀/宠物 P1 入口，`docs/08` §10.1 第 5-6 周排期 |
| `images/characters/character_sword_cultivator.png`、`character_mage_cultivator.png`、`character_archer_cultivator.png`、`character_demon_sword.png` | 768×1024 | PNG/WebP 透明 ≤300KB | 文档正式命名；现有 `character_swordsman/mage/archer/hybrid` 可直接重命名复用，不必重画 |
| `images/npc/npc_blacksmith.png`、`npc_merchant.png`、`npc_guild_steward.png`、`npc_warehouse_keeper.png` | 768×1024 | PNG 透明 ≤300KB | `docs/03` §14 NPC 有 4 个功能角色，`docs/02` 第 7-8 周排期 |
| `images/guild/guild_banner_icon.png`、`guild_season_badge.png`、`guild_siege_card_bg.png` | 512×512 / 512×512 / 1200×675 | PNG 透明 / PNG 不透明 | 行会/赛季/攻城，`docs/03` 社交系统 |
| `images/maps/map_underground_mine.webp` | 1280×720 | 真 WebP q80 ≤200KB | 文档 P1 地图，代码怪物表暂无对应 map key，可先建占位并登记 |
| `images/bosses/boss_frost_golem.webp`、`boss_golden_dragon.webp`、`boss_rift_lord.webp` | 1280×720 | 真 WebP q80 ≤200KB | 与文档同名；现有 PNG 可转码重命名，无需重画 |
| `images/store/store_monthly_card.png`、`store_battle_pass_card.png`、`store_growth_fund_card.png` | 1024×512 | WebP/PNG ≤150KB | 商业化卡片，`docs/08` §10.1 第 7-8 周 |

### 3. 音频（P0 先做 10 个）

| 建议文件名 | 规格 | 理由 |
|---|---|---|
| `client/assets/audio/sfx_forge_enter_01.mp3`、`sfx_choice_select_01.mp3`、`sfx_chop_hit_01.mp3`、`sfx_combo_10_01.mp3`、`sfx_combo_20_01.mp3`、`sfx_drop_orange_01.mp3`、`sfx_equip_01.mp3`、`sfx_refine_success_01.mp3`、`sfx_refine_fail_01.mp3`、`sfx_reward_claim_01.mp3` | mp3/aac，44.1kHz，单声道，0.2~1.2 秒，单个 ≤30KB | `docs/08` §2.2 明确清单与时长，是 P0 主包唯一允许的音频 |
| `client/assets/audio/bgm_*.aac`（P2） | aac 44.1kHz 立体声，30~60 秒循环，≤1MB | 只作分包，默认不自动下载 |

同时建议新增 `client/src/core/AudioManager.js`（或 `audio.js` 配置表），登记 `audioKey → 文件`，并在设置里默认音量 0.7、支持静音；否则补了文件也无调用点。

### 4. 不需要补的（避免过度制作）

- **普通怪物立绘/模型**：`docs/03` §14 明确“文字表现不做复杂模型，采用称号+轮廓描述+战报技能”，普通怪只需 emoji/文字，不应生成 20+ 张怪物图。
- **成就/称号/聊天头像**：文档未要求位图，继续用 emoji/文字即可。
- **字体文件**：代码使用系统字体，文档只要求“字体规范”文档，无需引入 ttf/woff；若要品牌字体，应作为独立需求评估包体。

### 5. 验收阈值建议（与文档一致）

- 首包图标/UI 单张 ≤64KB，地图/BOSS 单张 ≤200KB，角色 ≤300KB，Keyart ≤400KB；全部素材合计首包 <3.2MB。
- 每个文件必须与扩展名真实一致；图标/角色必须带 alpha。
- `docs/assets/image-generation-manifest.json` 与实际文件逐一对应，补齐 `source/licenseStatus/isAIGenerated/reviewer/package/sizeKb` 字段；文件名变更必须同步台账与 `assets.js`。
