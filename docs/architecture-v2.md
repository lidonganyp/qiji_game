# 架构 V2 与第一版可玩切片

> **2026-12-30 · 适用范围**　适用于当前仓库的 V2 勇者森林程序。以下技术约束、功能排除项及验收范围仅限该原型。 横屏挂机版以[项目总纲](00-项目总纲.md)为准。

> 本文是**技术架构的唯一权威源**（2026-12-29）。`docs/05-技术架构与接口.md`、`docs/00-项目总纲.md §5 技术选型摘要` 中旧的 Cocos Creator / 微信云开发 / 云函数方案**作废**，仅作历史参考；`docs/01~04、06~10` 的玩法与数值口径继续有效，各文件顶部的"当前状态"块说明其实现状态。
> 范围：只做设计与边界定义，不含实现代码。
>
> **2026-12-29 修订**：旧 PixiJS 客户端、旧测试与旧素材脚本已按用户要求**删除**（不再保留 `apps/client-legacy`），旧 38 条回归用例随之失效；现行验收为 §8.2 的 11 条切片用例 + 独立验收。第一版切片 S0~S3 已交付，独立验收发现的 3 个缺陷修复中，进度见 `首发完整版本-开发进度与门禁.md`。

---

## 0. 一页结论

| 维度 | 决策 |
|------|------|
| 形态 | 网页版 2D 俯视多人小游戏，桌面浏览器优先；几十人规模，本地自用起步 |
| 客户端 | Phaser 3.90 + Vite 5（新包 `apps/client`）+ DOM 叠加层做 HUD/面板 |
| 服务端 | Node 22 LTS + Express 5 + Socket.IO 4 + better-sqlite3，`server.js` 拆成 `apps/server` 模块 |
| 数值层 | 抽成 `packages/shared`（ESM、零依赖），前后端同一份 `balance/data/constants/规则` |
| 数据 | SQLite + `PRAGMA user_version` 迁移文件，SQL 保持通用以便平移 PostgreSQL |
| 权威边界 | 伤害、掉落、金币、经验、等级、背包/装备、存档 → 服务端；移动、动画、表现 → 客户端（带速度校验） |
| 旧版本 | 旧 PixiJS 客户端与旧测试已删除；旧 38 条回归不再作为数值契约，数值口径由 `packages/shared` 的单元测试（`tests/unit`）锁定 |
| 同步模型 | 服务端房间 tick 20Hz 模拟、位置 10Hz 批量广播；事件型战斗结果即时广播 |

第一版切片目标：**游客登录 → 选职业 → 进入一张 2D 地图 → 移动 / 刷怪 / 战斗 / 伤害数字 / 死亡掉落 / 拾取 / 穿戴装备 / 属性刷新 / 服务端自动存档，同图两人互见移动与攻击。**

---

## 1. 现状核对（迁移前的历史快照，2026-12-29）

> 本节记录的是 V2 迁移启动时对旧仓库的盘点，其中"38 条 e2e""现有可复用资产"等描述属于历史情况，已由后续的 S0 阶段处理完毕；保留仅供追溯。

盘点后大部分结论成立，但有三处事实需要修正，直接影响处置动作：

| 项 | 需求结论 | 实际核查 | 处置 |
|----|----------|----------|------|
| `client/dist` 入库 | 已入库 | **未入库**，根 `.gitignore` 已含 `dist/` | 无需 `git rm --cached`，只需把新包产物路径继续纳入忽略 |
| `game.db` 入库 | 已入库 | **未入库但未被忽略**（`git status` 显示 `??`） | `.gitignore` 新增 `*.db`、`*.db-wal`、`*.db-shm`，避免误提交 |
| 4MB WAL | 未 checkpoint | 成立（`game.db-wal` 4.1MB） | 一次性 `wal_checkpoint(TRUNCATE)`，并在服务端加定时 checkpoint |
| 素材 | 216 个占位图 | 成立（163 png + 18 webp + 15 svg + 17 mp3 + 2 aac + 1 ttf）；**其中多个 `.png` 实际是 WebP 字节** | 素材管线增加"扩展名/魔数一致性"校验，否则图集打包会静默失败 |
| ESLint | 跑不起来 | 成立：`eslint.config.js` 依赖未安装的 `@eslint/js`，且 `files` 只匹配 `*.html`；同时存在 `.eslintrc.json`、`.jshintrc` 三套配置互相冲突 | 阶段 0 统一为一份 flat config + `globals`，删除冗余配置 |
| 开发代理 | — | `client/vite.config.js` 只代理 `/api`，**未代理 `/socket.io`**，开发态 Socket 实际连不上 | 新客户端代理 `/api` + `/socket.io`（WebSocket upgrade） |
| Node | 无 engines | 成立，当前机器 Node 25.2.1；`server.js` 用 `require()` 加载 `.mjs` 依赖 Node ≥22.12 的行为 | 加 `engines: >=22.12 <25` 与 `.nvmrc`（22 LTS），规避 better-sqlite3 原生模块在奇数版本的编译风险 |

现有可复用资产（保持不变、直接搬进共享包）：`client/src/config/balance.mjs`、`config/data.js`（22 怪物 / 42 装备 / 4 套装 / 4 职业 / 6 技能 / 24 构筑项）、`systems/CombatSystem.js`、`server.js` 的 `validateSaveData`、SQLite 8 张表、38 条 e2e。

---

## 2. 目录结构与分支策略

### 2.1 目标目录（npm workspaces 单仓）

```text
qiji/
├─ apps/
│  ├─ client/                  # 新：Phaser 3 + Vite（唯一面向未来的客户端）
│  │  ├─ src/main.js
│  │  ├─ src/scenes/{Boot,Preload,Auth,CharacterSelect,World,UIScene}.js
│  │  ├─ src/systems/{NetClient,InputController,WorldRenderer,Interpolator,Audio}.js
│  │  ├─ src/ui/{hud,inventory,panels}.js   # 纯 DOM 渲染，不含游戏规则
│  │  ├─ src/assets/manifest.json           # 素材清单：帧尺寸/方向/帧数/图集/授权
│  │  ├─ public/assets/{atlas,tiles,audio,maps}
│  │  ├─ index.html
│  │  └─ vite.config.js
│  └─ server/
│     ├─ src/index.js
│     ├─ src/config.js
│     ├─ src/http/{app.js,middleware/,routes/}
│     ├─ src/sockets/{io.js,handlers/}
│     ├─ src/game/{world.js,room.js,player.js,monster.js,combat.js,loot.js}
│     ├─ src/services/{authService.js,saveService.js,chatService.js}
│     ├─ src/db/{index.js,migrations/,repos/}
│     └─ package.json          # type: module
├─ packages/shared/            # 数值与规则（ESM、无 IO、无框架依赖）
│  ├─ src/config/{constants.js,data.js,balance.mjs}
│  ├─ src/domain/{PlayerState.js,inventory.js,progression.js}
│  ├─ src/domain/combat/{CombatSystem.js,resolveHit.js}
│  ├─ src/protocol/{events.js,types.js}
│  ├─ assets/maps/{map_brave_forest.json}   # Tiled 导出（含碰撞层），前后端共读
│  └─ package.json             # name: @qiji/shared
├─ tests/
│  └─ unit/                    # 单元测试（13 条，node --test）
│  └─ e2e/                     # 新切片用例
├─ docs/                       # 00-10 保留，architecture-v2.md 为架构权威
└─ package.json                # workspaces + 统一脚本
```

**为什么用 workspaces 而不是重写或加 `client2/`**：配置层只能有一份，否则正是旧版"两端口径漂移"的病根。配置只保留一份在 `packages/shared`，客户端与服务端各自引用；旧 PixiJS 客户端已在 S0 完成后删除，仓库只保留 `apps/client` 一套客户端。

### 2.2 脚本（根 `package.json`）

| 脚本 | 作用 |
|------|------|
| `dev` | 同时起 `apps/server`(3001) 与 `apps/client`(8080，代理 `/api` + `/socket.io`) |
| `dev:client` / `dev:server` | 单独起客户端 / 服务端 |
| `build` | 构建 `apps/client` → `apps/client/dist`（服务端托管该目录） |
| `test` / `test:unit` | 切片 e2e（Playwright，11 条）/ 单元测试（`node --test`，13 条） |
| `db:migrate` | 执行 `db/migrations` 未应用脚本 |
| `db:checkpoint` | WAL checkpoint（运维用） |

### 2.3 分支策略

- **trunk-based**：`main` 永远可运行、可演示；切片验收通过后打 tag `v2.0-slice-1`。
- 短分支 `feat/*`、`fix/*`、`chore/*`，单分支存活不超过一个阶段；合并前必须 `npm run test:unit && npm test` 全绿。
- 不做长期并行分支；旧客户端已删除，仓库中只保留 `apps/client` 一套客户端。
- 不做 `v2` 长期并行分支——两套客户端在同一 `main` 里，用目录隔离而不是分支隔离。

---

## 3. 客户端架构

### 3.1 引擎与基础参数

| 项 | 取值 | 说明 |
|----|------|------|
| 引擎 | Phaser 3.90（3.x 稳定线） | 不用 Phaser 4（仍是 beta，插件生态未跟上） |
| 逻辑分辨率 | 1280×720 | 横屏 16:9，适合网页与键鼠；`Scale.FIT + CENTER_BOTH` |
| 渲染 | `pixelArt: true`、`roundPixels: true`、`antialias: false` | 像素风统一，避免瓦片缝隙 |
| 相机 | 跟随玩家，`lerp 0.12`，死区 80×60，bounds = 地图尺寸 | 不写自定义相机逻辑，用 Phaser 内置 `startFollow` |
| 物理 | 不用 Arcade 物理做同步 | 移动由输入+碰撞格判断驱动，位置以服务端为准 |

### 3.2 场景划分（只 6 个，禁止再拆）

| 场景 | 职责 | 是否常驻 |
|------|------|----------|
| `BootScene` | 读 `manifest.json` 索引、显示进度、注册全局动画（从 manifest 生成） | 否 |
| `PreloadScene` | 按 manifest 加载图集 / 瓦片 / 地图 / 音频 | 否 |
| `AuthScene` | 游客登录、token 持久化（DOM 表单） | 否 |
| `CharacterSelectScene` | 4 职业选择（DOM 卡片 + 数据来自 shared `CLASS_BASE`） | 否 |
| `WorldScene` | 地图瓦片、玩家、怪物、地面掉落、攻击判定表现、伤害数字、相机 | 是（切片唯一游戏场景） |
| `UIScene` | Phaser 内的世界锚定元素：血条、名牌、伤害数字池 | 是（`scene.launch` 叠加） |

**「主城/熔炉/装备/商店/转生…」等旧 16 个场景全部不迁移**：切片只保留一张世界地图，菜单功能以 DOM 面板形式挂在 `WorldScene` 上，避免重复"每功能一个场景"的老路。

### 3.3 HUD / UI：DOM 叠加层，不用 Phaser 绘制

| 层 | 实现 | 内容 |
|----|------|------|
| 世界层 | Phaser Canvas | 瓦片、角色、怪物、特效、伤害数字、血条 |
| HUD 层 | 绝对定位 DOM（`#ui-root`，`pointer-events:none`，面板单独开 `auto`） | 生命/真气条、等级经验、金币、技能按钮、拾取提示、Toast |
| 面板层 | DOM（`<dialog>`/固定面板） | 背包网格、装备栏、角色属性、设置 |

理由：现有 1.3 万行 Pixi UI 是主要维护成本，且缺布局/滚动/输入框/无障碍/可测性；DOM 直接获得 CSS 布局、字体渲染、`data-testid` 选择器（Playwright 断言从"截图像素"变成"元素状态"）。切片面板 ≤5 个、背包 200 格用「一次模板渲染 + 事件委托」即可，**不引入 React/Vue**；若后续面板复杂度显著上升再引 `lit-html`（记录为待定项）。

约束：UI 层只读快照、只发意图事件，不得直接修改游戏状态或计算数值。

### 3.4 输入方式

| 输入 | 行为 |
|------|------|
| `WASD` / 方向键 | 8 方向移动意图（动画仍按 4 方向取 `|dx|>|dy|` 判定左右/上下） |
| 鼠标左键点地面 | 设移动目标；用 `easystarjs`（成熟 A*，零依赖）在可行走网格上寻路，每 200ms 重算一次 |
| 鼠标左键点怪物 / 空格 | 锁定目标并进入自动攻击（800ms 一次） |
| `I` / `C` / `Esc` | 背包 / 角色 / 关闭面板 |

指针坐标用 `camera.getWorldPoint(pointer.x, pointer.y)` 换算，避免竖屏拉伸时代坐标偏移的老问题。

### 3.5 地图与瓦片

| 项 | 规格 |
|----|------|
| 地图编辑器 | Tiled（`.tmj` JSON 导出），产出交给客户端与服务端共用 |
| 瓦片尺寸 | 32×32 px，`margin 0 / spacing 0` |
| 切片地图 | 64×48 瓦片 = 2048×1536 px，单地图 `map_brave_forest` |
| 图层 | `ground`（底图）、`overlay`(树冠等遮挡)、`collision`（对象层，矩形）、`spawn`（点，刷怪/出生） |
| 服务端用法 | 只读 `collision` + `spawn`，从 `packages/shared/assets/maps/*.json` 读取，**与客户端同一份文件** |
| 渲染 | `Phaser.Tilemaps` 原生加载 Tiled JSON，不手写瓦片绘制 |

---

## 4. 素材规格（定死标准，后续制作与换皮都按此交付）

### 4.1 角色 / 怪物动画

| 类别 | 帧尺寸 | 方向 | 动画（帧数@fps） | 锚点 | 碰撞盒 |
|------|--------|------|------------------|------|--------|
| 玩家角色 | 48×64 | 4：`down/left/right/up` | `idle`4@6、`walk`6@10、`attack`4@12、`hurt`2@12、`die`5@8 | 脚底中心 (24,60) | 20×14（脚部） |
| 普通怪物 | 48×64 | 4 | 同上（可省略 `idle`） | 同上 | 20×14 |
| BOSS | 96×128 | 4 | 同上，另加 `cast`4@8 | 脚底中心 (48,120) | 40×24 |

- **只做 4 方向**，对角线用左右翻转；8 方向留作后续扩展（manifest 已支持声明 `directions`，不硬编码）。
- 帧顺序约定：图集内按 `down → left → right → up` 分块，块内按动画顺序连续排列。
- 帧命名：`{entityId}/{dir}/{state}_{index}`（如 `sword/down/walk_0`）。

### 4.2 图集与打包

| 项 | 规格 |
|----|------|
| 图集格式 | Phaser 3 JSON（TexturePacker "Phaser 3" 或 Free Texture Packer 同格式），Hash 模式 |
| 单图集上限 | 2048×2048，`padding 2`，允许 `trim`（需写 pivot） |
| 拆分粒度 | 每个角色/怪物一张图集；同类小图标（装备/技能）合并为 `ui_icons` 图集 |
| 瓦片图集 | Tiled tileset PNG（32×32 网格，无 padding） |
| 特效 | 64×64，6 帧 @15fps，单张 spritesheet，加色混合 |
| 地面物品 | 32×32 单帧（复用 `ui_icons` 图集，不单独出图） |

### 4.3 交付与校验（强制）

`apps/client/src/assets/manifest.json` 是**唯一素材入口**，每项至少声明：

```json
{ "key": "char_sword", "atlas": "atlas/char_sword.png", "data": "atlas/char_sword.json",
  "frameW": 48, "frameH": 64, "directions": ["down","left","right","up"],
  "anims": { "walk": { "frames": 6, "fps": 10 } },
  "license": "CC0 / 内部制作", "source": "作者或链接" }
```

- 代码**禁止硬编码帧尺寸与帧数**，一律读 manifest → 换皮只换图集 + manifest，不动逻辑。
- 素材入库前跑校验：真实格式与扩展名一致（当前 163 个 `.png` 里混了 WebP）、透明通道存在、图集帧数与 manifest 一致、单文件 ≤ 512KB。
- 占位素材统一用 CC0（Kenney / OpenGameArt）并按比例缩放显示；**正式素材必须登记 license/source/author**，商用换皮时整体替换。

---

## 5. 服务端架构

### 5.1 模块拆分（`apps/server/src`）

| 模块 | 职责 | 从 `server.js` 迁出的部分 |
|------|------|--------------------------|
| `index.js` | 装配 http + socket + 启动、优雅关闭（含 WAL checkpoint） | 启动段 |
| `config.js` | 环境变量集中（PORT/DB_PATH/JWT_SECRET/TICK_HZ/SAVE_INTERVAL_MS） | 顶部常量 |
| `http/app.js` | express 实例、CORS、json 限制、静态托管 `apps/client/dist` | 中间件段 |
| `http/routes/*` | `auth`、`save`、`leaderboard`、`profile`、`chat` | 各 `app.*` 路由 |
| `http/middleware/*` | `authMiddleware`、分路由限流、统一错误处理 | 三处 |
| `db/index.js` | better-sqlite3 单例、PRAGMA、迁移执行、checkpoint 定时器 | DB 初始化 |
| `db/repos/*` | users / saves / presence / chat 的 SQL 收敛（禁止路由里写裸 SQL） | 全部 `db.prepare` |
| `services/saveService.js` | `validateSaveData` 原样迁入 + 服务端主导的节流落库 | 校验段 |
| `services/authService.js` | 注册/登录/游客签发 JWT | auth 路由内逻辑 |
| `sockets/io.js` | io 实例、握手鉴权、连接装配与解绑 | io 段 |
| `sockets/handlers/*` | `world`（进出房间）、`combat`、`loot`、`equip`、`social`（组队/交易/通知，先保留旧逻辑） | 各 `socket.on` |
| `game/world.js` | 房间注册表、全局 tick 调度、容量与分线 | 新增 |
| `game/room.js` | 单房间：实体表、广播批量、进出事件 | 新增 |
| `game/monster.js` | 刷怪、简易追击 AI | 新增 |
| `game/combat.js` / `loot.js` | 调用 `@qiji/shared` 算伤害/掉落，管理地面物品生命周期 | 新增 |

原则：路由与 handler 不写游戏规则，规则一律在 `packages/shared`；服务端只做「校验 + 状态持有 + 持久化」。

### 5.2 Socket 事件表（协议版本 `PROTOCOL_VERSION = 2`）

| 事件 | 方向 | 载荷 | 回执 | 权威 |
|------|------|------|------|------|
| `auth:guest` | C→S | `{ name? }` | `{ token, userId, displayName, hasCharacter }` | 服务端 |
| `player:create` | C→S | `{ classId, displayName }` | `{ snapshot }` | 服务端 |
| `room:join` | C→S | `{ mapId }` | `{ roomId, tick, self, players[], monsters[], groundItems[] }` | 服务端 |
| `room:leave` | C→S | `{}` | `{ ok }` | — |
| `move:input` | C→S | `{ seq, x, y, dir, moving }` | — | 客户端模拟 + 服务端校验 |
| `world:move` | S→C | `{ id, x, y, dir, moving, t }`（10Hz 批量） | — | 服务端 |
| `world:correct` | S→C | `{ x, y, reason }`（速度/穿墙越界回弹） | — | 服务端 |
| `combat:attack` | C→S | `{ targetId, seq }` | `{ accepted, cooldownMs? }` | 服务端 |
| `combat:damage` | S→C | `{ sourceId, targetId, amount, crit, elementMult, hpAfter, t }` | — | 服务端 |
| `combat:death` | S→C | `{ targetId, killerId, exp, gold }` | — | 服务端 |
| `loot:spawn` | S→C | `{ id, item, x, y, ownerId, expireAt }` | — | 服务端 |
| `loot:pickup` | C→S | `{ id }` | `{ ok, item, inventory }` | 服务端 |
| `loot:despawn` | S→C | `{ id, byPlayerId }` | — | 服务端 |
| `equip:set` / `equip:unset` | C→S | `{ itemId }` | `{ equipment, stats, power }` | 服务端 |
| `player:stats` | S→C | `{ level, exp, expNext, hp, maxHp, qi, maxQi, gold, stats, power }` | — | 服务端 |
| `save:ack` | S→C | `{ at, version }` | — | 服务端 |
| `chat:message` | 双向 | 沿用旧结构 | — | — |
| `online:count` | S→C | `{ n }` | — | 服务端 |

约定：**意图用动词（`move:input`/`combat:attack`），结果用名词（`world:move`/`combat:damage`）**；所有 S→C 都带 `t`（服务端毫秒时间戳）供插值使用；事件名与载荷 typedef 集中在 `shared/src/protocol/events.js`，两端 import 同一常量，禁止裸字符串。

### 5.3 tick、广播与插值

| 项 | 取值 | 理由 |
|----|------|------|
| 世界模拟 tick | 20Hz（50ms） | 怪物 AI、地面物品过期、玩家心跳检测 |
| 位置广播 | 10Hz（100ms）批量 1 帧多玩家 | 30 人 × 10Hz 完全够用，带宽可控 |
| 战斗事件 | 即时广播（不等 tick） | 打击感依赖低延迟 |
| 客户端插值 | 远端实体向目标位置 lerp 100ms | 避免 10Hz 卡顿 |
| 客户端位置上报 | 10Hz（100ms） | 与服务端广播同频 |
| 移动校验 | 位移 ≤ `maxSpeed(128px/s) × dt × 1.2`，且落点所在格可行走 | 越界回 `world:correct` |
| 消息限流 | 单 socket 30 msg/s，超出丢弃并计数 | 防刷 |

### 5.4 房间 / 分线

- 一个 `mapId` = 一个 `Room`，容量 50 人；满员开 `mapId#2` 分线。
- 切片固定 **1 张地图、1 个房间**，分线只留接口不实现 UI。
- 房间内怪物**共享**（多人可同打一只），伤害累计，掉落归属 = **首击玩家**，拾取保护 30s；怪物死亡 5s 后在 `spawn` 点重生，同图存活上限 12。
- 房间状态全内存，不落库；玩家位置随存档落库（`map_id`/`pos_x`/`pos_y`）。

### 5.5 断线重连

1. `socket.io` 自动重连 + JWT 复用（`auth:guest` 不再重复建号）。
2. 服务端保留玩家实体 **90s grace**：重连 `room:join` 直接返回完整快照并把实体交还，无需 delta 补发。
3. 超过 grace：实体移除，玩家以满血状态在 `spawn` 点重生；存档由断线时的 flush 保证一致。
4. 切片**不做**增量快照 / 状态回滚 / 客户端预测回滚——快照全量，几十人规模完全够用。

### 5.6 服务端权威边界（切片版本）

| 必须服务端计算 | 可以先放客户端 |
|----------------|----------------|
| 单次攻击伤害、暴击、元素克制、减伤 | 移动（客户端模拟 + 服务端校验回弹） |
| 怪物 HP / 死亡判定 / 重生 | 朝向、动画状态机、脚步音效 |
| 掉落是否发生、品质、保底计数 | 伤害数字滚动、飘字、震屏 |
| 经验 / 金币 / 等级推进 | 相机、寻路结果、小地图 |
| 背包、装备穿戴、属性与战力重算 | 面板开关、提示与 Toast |
| 存档写入（唯一写入口） | 拾取按钮可用性提示 |

理由：经济与掉落是不可回滚的资产，必须服务端算；移动做服务端寻路模拟在几十人规模属于过度设计，作弊只能瞬移/穿墙（已用速度与碰撞校验兜底），不影响资产。

---

## 6. 数据与存档

### 6.1 表结构变更（迁移文件 `002_world_slice.sql`）

| 表 | 变更 | 说明 |
|----|------|------|
| `users` | `+ is_guest INTEGER NOT NULL DEFAULT 0`、`+ guest_key TEXT` | 游客登录不需要用户名密码，仍保留升级为正式账号的路径 |
| `game_saves` | `+ version INTEGER NOT NULL DEFAULT 1`、`+ map_id TEXT`、`+ pos_x REAL`、`+ pos_y REAL` | 位置可直接查询，不必解析 JSON；`save_data` 仍是主存储 |
| `player_presence` | 沿用 | 在线/心跳，切片继续使用 |
| 其余 6 张表 | 不改 | 组队/交易/通知/聊天保持可用，但切片不启用 UI |

`save_data` 继续保持 JSON（切片不拆表），字段新增只走 `version` + 默认值补齐。

### 6.2 迁移机制

- `db/migrations/NNN_*.sql` + `PRAGMA user_version` 驱动的极简 runner（约 30 行）：按序执行、事务包裹、失败回滚。
- 不引 ORM / 迁移框架：SQL 保持标准语法，平移到 PostgreSQL 时只改 `AUTOINCREMENT`→`IDENTITY`、`DATETIME`→`timestamptz` 等少量差异；JSON 列用 `TEXT` 现在、`JSONB` 将来。
- 首次执行时对现有 `game.db` 做基线对齐：`001` 为现有 8 张表，`002` 为上述增量（幂等 `ALTER TABLE` 检测）。

### 6.3 WAL 与运维

| 项 | 设置 |
|----|------|
| journal | `journal_mode=WAL`（保留） |
| 同步级别 | `synchronous=NORMAL` |
| checkpoint | 每 5 分钟或 WAL > 8MB 执行 `wal_checkpoint(TRUNCATE)`；进程退出前执行一次 |
| 备份 | 每日 `VACUUM INTO backups/game-YYYYMMDD.db`（单文件备份，SQLite 原生） |
| 版本控制 | `.gitignore` 加 `*.db`、`*.db-wal`、`*.db-shm`、`backups/` |

### 6.4 旧存档迁移与自动存档

- **旧存档直接可用**，不做一次性迁移脚本：`PlayerState` 保留现有 `loadFrom` 的补齐逻辑（缺 `map_id` → 默认地图，缺 `pos_x/pos_y` → `spawn` 点，缺 `version` → 1）。
- 自动存档改为**服务端主导**：玩家状态打 `dirty` 标记 → 每 15s flush 一次 → 断线/退出/升级/穿装备后立即 flush 一次。客户端不再定时 `POST /api/save`。
- `/api/save` 接口保留但新客户端只读不写，写入口收敛为服务端。
- 限流改造：删掉全局 `60/min`，改为 `/api/auth/*` 10/min/IP、`/api/save` 60/min/IP、其余 `/api/*` 120/min/IP；Socket 走消息速率限制。这样自动存档不会再被误伤。

---

## 7. 共享数值包 `packages/shared`

### 7.1 拆分

| 目录 | 内容 | 来源 |
|------|------|------|
| `src/config/constants.js` | `COMBAT/LOOT/FORGE/...` 常量 | 原 `client/src/config/constants.js`（`SCREEN_*` 等纯前端常量移出到客户端） |
| `src/config/data.js` | 怪物/装备/套装/职业/技能/构筑/宠物等静态表 | 原样 `git mv` |
| `src/config/balance.mjs` | `computeStats/computePower/equipmentBonuses/parseAffix` | 原样 `git mv` |
| `src/domain/inventory.js` | 背包/穿戴/分解纯函数（从 `GameState` 抽出） | 新抽 |
| `src/domain/progression.js` | 经验曲线、升级、奖励结算纯函数 | 从 `GameState` 抽出 |
| `src/domain/PlayerState.js` | 服务端权威玩家状态（字段为切片子集），构造入参注入 `storage` 适配器 | 由 `GameState` 裁剪 |
| `src/domain/combat/CombatSystem.js` | 原回合制 `doBattle`（旧版仍用） | 原样迁入 |
| `src/domain/combat/resolveHit.js` | 实时单次攻击伤害（复用 `COMBAT` 常量与元素克制） | 新增 |
| `src/protocol/{events.js,types.js}` | 事件名常量 + 载荷 JSDoc typedef + `PROTOCOL_VERSION` | 新增 |

关键改造点：旧 `GameState` 直接读 `localStorage`、依赖 `EventBus`——`PlayerState` 把这些外置（构造函数接收 `storage` / `emit`，服务端传内存实现）。旧 `GameState` 已随旧客户端删除。

### 7.2 引用方式

```json
// packages/shared/package.json
{ "name": "@qiji/shared", "type": "module",
  "exports": { ".": "./src/index.js", "./config/*": "./src/config/*", "./protocol": "./src/protocol/events.js" } }
```

- 两端各加依赖 `"@qiji/shared": "*"`（npm workspaces 软链），直接 `import { computeStats } from '@qiji/shared/config/balance.mjs'`。
- 服务端包改 `"type": "module"`，**彻底去掉 `require('./client/src/...')` 这种跨包引用**；better-sqlite3 等 CJS 依赖用默认导入即可。
- 硬约束（ESLint `no-restricted-imports` 强制）：`packages/shared` 不得 import `phaser`/`pixi.js`/`socket.io`/`express`/`better-sqlite3`，不得访问 `window`/`document`/`localStorage`。这条是"口径不漂移"的技术保障。

### 7.3 实时战斗的数值口径（新增，写入本文为准）

单次攻击（客户端只播表现，数值由服务端返回）：

```text
damage = max(1, round(classAtk × rand(0.9,1.1) × elementMult × (1 - min(dmgReduce,0.8)) × (crit ? critDmgMult : 1)))
```

- 复用既有常量：`COMBAT.PLAYER_DMG_VAR`、`ELEMENT_STRONG_MULT/WEAK_MULT`、`CRIT_DMG_MULT`，不新造数值体系。
- 攻击间隔 800ms（预留 `attackSpeed` 字段）；怪物伤害同一公式反向。
- 原「20 回合一次性结算（`COMBAT.MAX_TURNS`）」不再用于实时战斗（仅保留在共享包中供复用）；掉落仍复用 `CombatSystem.calculateLootChance`（含紫 50 / 橙 200 保底），奖励复用 `calculateRewards`。

---

## 8. 分阶段计划与验收

### 8.1 阶段（每阶段一个可合并 PR，`main` 始终可运行）

| 阶段 | 内容 | 完成标志 |
|------|------|----------|
| **S0 基线整理**（不加玩法） | workspaces 化、`shared` 包抽取、server 模块化 + ESM、迁移 runner、限流分路由、WAL checkpoint、`.gitignore`/`engines`/`.nvmrc`、ESLint 单配置、vite 代理补 `/socket.io` | **已完成**：`npm run dev` 一键起前后端；空壳 Phaser 客户端可打开 |
| **S1 世界骨架** | Phaser Boot/Preload/Auth/CharacterSelect/World + Tiled 地图 + 4 方向动画 + 相机 + DOM HUD；服务端 Room/tick/`room:join`/`move:input`/`world:move` | 两个窗口可进同一地图、互相看到移动 |
| **S2 战斗与资产** | 刷怪、`combat:attack`、服务端伤害、伤害数字、死亡、`loot:spawn/pickup`、背包 DOM、`equip:set`、`player:stats`、服务端自动存档 | 单窗口完成"打怪→掉落→拾取→穿戴→属性变化→关页重开存档还在" |
| **S3 联调与验收** | 断线重连、`world:correct` 回弹、怪物共享与掉落归属、Playwright 新用例 | 第 8.2 节全部达标 |
| **S4（可选，非门禁）** | 素材替换、音效、移动端适配、更多地图 | 另行定义 |

### 8.2 切片验收标准（可测，逐条勾）

1. 新用户从打开页面到站在地图里 **≤ 30 秒**，全程无需账号密码。
2. WASD 与鼠标点击两种方式都能移动；遇到 `collision` 层被阻挡；点击远处障碍后自动绕行。
3. 攻击怪物时，**客户端飘字数值 === 服务端 `combat:damage.amount`**（抓包或 e2e 断言），连续 20 次无偏差。
4. 击杀怪物 ≤ 3 次攻击内完成；怪物死亡后 5s 内在 spawn 点重生，同图存活数不超 12。
5. 10 次击杀内至少掉落 1 件装备；拾取后背包 +1，穿戴后属性面板数值 = 服务端 `player:stats.stats`。
6. 关闭标签页 > 90s 再打开：等级、经验、金币、装备、背包一致；位置回到出生点且满血。
7. 同一张图两个浏览器窗口：互相看到移动（视觉延迟 < 200ms）与攻击动画；A 的伤害数字不出现在 B 的界面上；掉落归属首击者，非归属者拾取被拒。
8. 模拟断网 5s：客户端自动重连并回到原位置，血量与背包不丢失、不重复发奖。
9. 服务端连续运行 30 分钟：RSS 增长 < 20%，`game.db-wal` 不超过 8MB，无未捕获异常日志。
10. Playwright：11 条切片用例全绿（游客登录、移动阻挡、伤害一致、拾取、穿戴、存档恢复、重连、双人互见、掉落归属）+ 13 条单元测试全绿，并通过独立验收（见 `06-计划验收与合规.md` §30.6.2）。

### 8.3 这一版明确不做（防止功能膨胀）

交易与交易行、组队、行会、副本、世界 BOSS、转生、淬炼/锻造、商店、排行榜 UI、每日任务/成就、宠物/坐骑/翅膀、聊天 UI、多地图与分线 UI、移动端触屏适配、音效系统、反外挂加固、支付与实名、账号注册登录 UI（游客之外）。

---

## 9. 风险与待定项

### 9.1 风险

| # | 风险 | 影响 | 对策 |
|---|------|------|------|
| R1 | 旧版删除后文档仍引用旧路径 / 旧用例 | 中 | 文档只认 `architecture-v2.md`；过时文档移入 `docs/archive/` 并加作废说明 |
| R2 | 从 `GameState`(41KB) 抽 `PlayerState` 是最大改造点 | 高（易拖期） | 先只抽纯函数（config/balance/inventory/progression），`PlayerState` 只含切片子集字段；旧 `GameState` 原地不动 |
| R3 | 实时战斗与旧回合制数值口径冲突 | 中 | 以 §7.3 单次伤害口径为准；数值规则由 `tests/unit` 单元测试锁定 |
| R4 | 服务端权威后"单机自测"也要起服务 | 中 | 本地 `npm run dev` 即为单机模式（localhost 服务端 + 本地库）；纯离线单机（无服务端进程）列为待定，不阻塞切片 |
| R5 | 节点版本/原生模块（better-sqlite3）在 Node 25 上编译失败 | 中 | `.nvmrc` 固定 22 LTS + `engines` 约束；CI 与本地保持一致 |
| R6 | 素材规格（4 方向）与最终美术供应能力不匹配 | 低 | manifest 驱动方向与帧数，将来扩 8 方向不改战斗/同步代码 |
| R7 | 局域网联机需要额外端口/证书/部署 | 中 | 切片只要求本机双窗口；对外联机部署方案列入待定 |

### 9.2 待定项（需要产品/你确认）

1. **部署目标**：自建 VPS（Nginx + PM2/Docker）还是托管平台？决定 S4 之后的发布形态与 HTTPS 方案。
2. **离线单机**：是否需要"无服务端进程也能玩"（需在客户端内跑 LocalWorld）？影响 S1 的抽象层。
3. **移动位置同步终态**：继续"客户端上报 + 服务端校验"，还是改为"上报输入、服务端模拟移动"？后者更安全但服务端要承担寻路。
4. **地图生产流程**：Tiled 由谁制作与验收？是否引入瓦片素材包（CC0）作为长期底图。
5. **协议校验强度**：是否引入 `zod` 做载荷校验（目前用 JSDoc + 手写轻校验）。
6. **游客账号生命周期**：游客数据保留多久？何时强制升级为正式账号（关系到商用时数据合规）。
7. ~~旧版退役时点~~：已关闭——旧 PixiJS 客户端已删除，可由 git 历史回溯。

---

## 10. 关键决策记录（ADR 摘要）

| # | 决策 | 理由 |
|---|------|------|
| D1 | 单客户端：旧 PixiJS 客户端与旧测试直接删除，不保留双客户端并存 | 避免两套客户端与脚本 / 路径 / 文档混乱；数值口径改由单元测试锁定 |
| D2 | Phaser 3.90，不用 Phaser 4 | 3.x 是稳定线，4 仍 beta，插件与文档生态不足 |
| D3 | HUD/面板用 DOM，世界内元素用 Phaser | 现有 1.3 万行 Pixi UI 是主要成本；DOM 有布局/滚动/输入/可测性 |
| D4 | 伤害、掉落、经济、存档全部服务端权威 | 资产不可回滚，客户端计算无法事后纠正 |
| D5 | 移动客户端模拟 + 服务端校验 | 切片规模下服务端寻路属过度设计，作弊后果可控 |
| D6 | SQLite + SQL 迁移文件 + `user_version` | 内测够用，不引 ORM；SQL 通用便于平移 PostgreSQL |
| D7 | 共享包统一 ESM，服务端改 ESM | 消灭 CJS/ESM 双份与 `require(client/src)` 跨包引用 |
| D8 | 不引入 React/Vue/lit | 切片面板 ≤5 个，原生 DOM + 事件委托足够；复杂度上升再评估 lit-html |
| D9 | 4 方向动画 + manifest 驱动 | 美术成本减半，换皮与扩方向不动逻辑 |
| D10 | 全量快照重连，不做增量协议 | 几十人规模无需 delta 协议，降低同步复杂度 |
