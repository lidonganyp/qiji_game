# 《奇记》交接文档（HANDOFF）

> **当前版本**　[远征版内容与验证](docs/挂机版/远征验收.md) · 15 张区域地图、45 关、15 名首领、1,080 种装备 · [进入游戏](http://localhost:3001/idle.html) · [独立试玩服](http://localhost:3101/idle.html) · [钻石加速与代码性能实测](docs/挂机版/加速与运行效率.md)

> **2026-12-30 · 横屏挂机版**　用 `npm run play` 启动并访问 `/idle.html`。接手先读[开发与验证](docs/挂机版/开发与验证.md)、[总纲](docs/00-项目总纲.md)和[文档导航](docs/README.md)。下文为 12 月 29 日的 V2 交接快照，原定开发顺序、桌面端限制和共享地图验收只适用于旧版。

> 写给接手开发的 AI 或工程师。更新日期：2026-12-29，对应 `main` HEAD `8ad79dd`。
>
> 本文只是导航与状态汇总，不替代设计文档。技术架构以 `docs/architecture-v2.md` 为唯一权威源，文档索引见 `docs/README.md`。
>
> 标注约定：**[已验证]** = 本次写文档时在本机重新执行或核对过；**[前序结果]** = 上一轮开发执行通过、本次未复跑；**[未验证]** = 没有测试或验收证据。

---

## 1. 项目概况

| 项 | 内容 |
|----|------|
| 产品 | 2D 网页版暗黑刷宝游戏，对标《奇迹MU》的玩法结构，**素材必须原创** |
| 使用范围 | 本机自用起步，后续朋友联机；当前不做移动端、触屏、支付 |
| 仓库 | https://github.com/lidonganyp/qiji_game.git ，分支 `main`，HEAD `8ad79dd`（已推送） |
| 本地目录 | `D:\CODE\qiji` |
| 客户端 | Phaser 3.90 + Vite；HUD 与面板为 DOM 叠加层；寻路用 `easystarjs` |
| 服务端 | Node + Express 5 + Socket.IO 4，ESM；better-sqlite3；JWT 游客登录 |
| 共享包 | `packages/shared`：数值、规则、协议、地图，前后端 import 同一文件 |
| 仓库形态 | npm workspaces 单仓：`apps/client`、`apps/server`、`packages/shared`、`tests` |
| 素材 | 全部由 `apps/client/src/assets/manifest.json` 驱动，代码不硬编码帧与图标 |
| 权威边界 | 伤害、掉落、经济、背包装备、存档由服务端判定；移动、动画、表现由客户端处理（服务端校验速度并回弹） |

---

## 2. 当前状态

第一版可玩切片已完成，装备系统的数据、视觉 P0/P1 和装备 UI 已接入。自动化测试全部通过（lint、unit、build 为本次复跑，e2e 为前序结果）。**没有独立验收结论**：独立复验被用户取消。

本机环境为 Node v25.2.1，不在 `engines` 声明的 `>=22.12 <25` 范围内，会有警告，但测试可运行。

### 验证矩阵

| 检查项 | 结果 | 标注 |
|--------|------|------|
| 单元测试 `npm run test:unit` | 28 / 28 通过 | [已验证] |
| 测试文件中的用例数 | unit 28 条、e2e 17 条 | [已验证]（静态计数） |
| ESLint `npm run lint` | 0 error，1 warning | [前序结果] |
| 切片 e2e `npm test` | 17 / 17 通过 | [前序结果] |
| 生产构建 `npm run build` | 通过 | [前序结果] |
| 独立验收（装备 UI / 视觉） | 无结论 | [未验证] |
| 30 分钟 soak、RSS、WAL 增长 | 未完整执行 | [未验证] |
| 公网 / 朋友联机部署 | 未实施 | [未验证] |

---

## 3. 已完成

### 3.1 第一版切片

- 游客登录 → 选职业 → 单张 2D 地图（`map_brave_forest`）。
- 移动：WASD / 方向键、点击地面寻路、碰撞与绕行。
- 实时战斗：刷怪、追击、服务端权威伤害、伤害数字、死亡。
- 掉落与归属：掉落归属首击玩家，非归属者拾取被拒。
- 拾取、背包、穿戴与属性刷新。
- 服务端自动存档，刷新后数据一致。
- 双人同屏：互见移动与攻击。
- 断线重连：短断自动重连，超过宽限期回到出生点。

### 3.2 装备系统

- 数据：42 件装备（`baseId`）、4 套套装（`setId`：`bronze_valor`、`steel_guard`、`dragon_wrath`、`immortal_sovereign`）、5 档品质（白 / 绿 / 蓝 / 紫 / 橙，`gold` 预留）。
- `refineLevel` 已生效（增幅基础战力与普通词条，不增幅卓越词条）。
- 卓越：`grade` + 13 条灵韵词条，紫装 10%、橙装 25% 概率，1~3 条。
- 套装：勇者青铜 4 件按 2 件 / 4 件两档结算。
- 装备 UI：图标、品质框、Tooltip、纸娃娃（角色装备格）、地面光柱、掉落揭示、套装进度、`+7`~`+15` 光效。
- 素材：P0 / P1 已完成（`ui_icons` 79 帧，`fx_burst_gold`、`fx_set_ring`）。

> 文档中装备视觉 P2、P3 的分期与字段说明见 `docs/02-角色装备与养成系统.md` §7.12、§7.13。注意：`docs/` 中部分文件仍把装备数据字段与视觉 P0 标为"进行中"，进度以本文为准，文档更新不在本次范围内。

---

## 4. 剩余任务

按优先级排列。每项的验收标准是接手后判断"做完"的依据。

### P1 — 必须先做

| # | 任务 | 验收标准 |
|---|------|----------|
| 1 | 独立验收装备 UI / 视觉，并修复发现的问题 | 按清单逐项实际操作并留证：图标与 `baseId` 对应、品质框颜色正确、Tooltip 词条完整、纸娃娃穿脱同步、光柱与掉落揭示可见、套装进度正确、`+7`~`+15` 光效分档正确；发现的问题全部关闭；unit、e2e 全绿 |
| 2 | 用户可见的淬炼 / 强化系统 | 玩家不借助调试入口即可获得 `+N`；有材料或金币消耗（由服务端判定）；成功 / 失败有明确反馈；存档后等级保留；有对应单元测试与 e2e 用例 |

### P2 — 体验打磨

| # | 任务 | 验收标准 |
|---|------|----------|
| 3 | P2 专用发光 / 卓越素材与特效 | 不再借用 P1 的 `fx_*` 实现 +N 分档；每档视觉可区分；素材登记在 manifest 并通过校验 |
| 4 | P3 世界角色外观分层与远端外观同步 | 角色贴图随 `weaponType` 与已穿戴装备变化；其他玩家看到的外观与本机一致；切换装备后两端一致 |

### P3 — 内容扩展

| # | 任务 | 验收标准 |
|---|------|----------|
| 5 | 内容扩展：多地图、BOSS、副本、技能、转职、翅膀、社交 / 组队 / 交易、聊天 / 排行榜 | 每项先在 `architecture-v2.md` 与对应 `docs/` 文件补规格再开发；核心资产仍由服务端判定；每项有测试 |

### P4 — 工程化与清理

| # | 任务 | 验收标准 |
|---|------|----------|
| 6a | 30 分钟 soak、RSS 与 WAL 增长观察 | 30 分钟连续运行无崩溃、无内存持续增长、WAL 有界 |
| 6b | e2e 偶发失败（flake） | 双人第 10 条不再偶发寻路超时；连续运行多次全绿 |
| 6c | 部署形态与 HTTPS、鉴权与公网访问 | 已确定部署目标并完成一次朋友联机；`JWT_SECRET` 等密钥不进仓库 |
| 6d | SQLite → PostgreSQL | 仅在确有需要时进行；迁移与 repos 改造后有回归测试 |
| 7 | 清理 `qiji.zip`、`.tmp/pre-rewrite-backup`，轮换 API key | 两项已删除（确认无用后）；旧 key 已失效 |

---

## 5. 关键文件

| 路径 | 作用 |
|------|------|
| `apps/client/src/scenes/WorldScene.js` | 世界场景：地图、移动、寻路、战斗表现、掉落与光柱 |
| `apps/client/src/scenes/PreloadScene.js` | 按 manifest 加载图集与地图 |
| `apps/client/src/scenes/UIScene.js` | UI 场景入口 |
| `apps/client/src/ui/hud.js` | DOM HUD：血条、状态、背包 / 角色面板开关 |
| `apps/client/src/ui/equipmentUi.js` | 装备 UI：图标、品质框、Tooltip、纸娃娃、套装进度 |
| `apps/client/src/assets/manifest.json` | 素材唯一入口（图集帧、`ui.equipment`、`ui.fx`） |
| `apps/server/src/game/combat.js` | 服务端伤害与掉落判定 |
| `apps/server/src/sockets/handlers/world.js` | 移动输入、校验回弹、快照等 Socket 处理 |
| `packages/shared/src/config/data.js` | 装备原型、套装等数据 |
| `packages/shared/src/config/balance.mjs` | 数值平衡参数 |
| `packages/shared/src/config/constants.js` | 协议版本、tick、宽限期等常量 |
| `packages/shared/src/protocol/events.js` | 事件名与消息结构（禁止裸字符串事件名） |
| `tests/e2e/` | Playwright 切片用例（17 条） |
| `tests/unit/` | `node --test` 单元测试（28 条） |
| `docs/architecture-v2.md` | 技术架构权威 |
| `docs/02-角色装备与养成系统.md` | 装备、套装、品质、视觉与数据字段规格 |
| `docs/06-计划验收与合规.md` | 验收标准（§30.6） |
| `docs/08-开发规范与工具.md` | 工程结构、命令、素材规范（§38.7~§38.10） |

---

## 6. 启动方式

环境：Node 22.12 ~ 24（`.nvmrc` 为 22）。本机目前是 Node 25.2.1，能跑但不在声明范围内。

```bash
npm install
npm run assets        # 生成占位素材与 manifest，并同步到 public/assets
# 设置 JWT_SECRET（建议设置，见 §8 第 6 条）
npm run dev           # 服务端 3001，客户端 8080，浏览器打开 http://localhost:8080
```

生产模式：

```bash
npm run build && npm start   # 服务端托管 apps/client/dist，访问 http://localhost:3001
```

检查命令：

```bash
npm run lint
npm run test:unit
npm test               # Playwright，自带测试库 3311 与客户端 8081
```

---

## 7. 已定决策 / 约束

- 技术架构只认 `docs/architecture-v2.md`；`docs/` 中的 Cocos / Three.js / 微信云函数内容已作废，位于 `docs/archive/`。
- 禁止事项：
  - 不自造算法，优先用成熟开源方案与现成组件。
  - `packages/shared` 不得依赖 `phaser`、`socket.io`、`express`、`better-sqlite3`，不得访问 `window` / `document` / `localStorage`。
  - 客户端不得直接计算伤害、掉落、属性；游戏规则不写在路由或 Socket handler 里；裸 SQL 只写在 repos 层。
  - 不在代码里硬编码帧尺寸、帧数、图标；只读 manifest。
  - 不使用任何第三方游戏的图标、角色、地图与 UI，素材必须原创。
  - 不使用裸字符串事件名，统一用 `protocol/events.js`。
- 产品范围：当前不做移动端、触屏、支付、实名。
- 需求不清楚时先向用户确认再定方案。
- 同步模型：服务端 20Hz tick，位置 10Hz 批量广播，战斗事件即时广播。
- 断线重连：90 秒宽限期内恢复，超过后回到出生点。

---

## 8. 已知问题 / 风险

| # | 问题 | 影响 | 建议 |
|---|------|------|------|
| 1 | 没有独立验收结论 | 装备 UI / 视觉可能存在未发现问题 | 作为接手后的第一项任务 |
| 2 | 没有用户可见的淬炼系统，`+N` 与卓越只能靠调试入口获得 | 玩家正常游玩拿不到高强化装备 | 任务 2 |
| 3 | 白 / 绿品质掉落没有光柱 | 低品质与高品质掉落的视觉区分不完整 | 在任务 3 中决定补齐或明确为设计 |
| 4 | P2 专用发光素材未单独制作，用 P1 的 FX 实现分档 | 各档光效区分度有限 | 任务 3 |
| 5 | P3 世界角色外观分层未做 | 角色外观不随装备变化 | 任务 4 |
| 6 | `JWT_SECRET`：文档写"必须设置"，代码有临时密钥兜底 | 不设置也能启动，但密钥不可控，联机时不安全 | 联机前必须设置；文档与代码口径需要对齐 |
| 7 | e2e 双人第 10 条偶发寻路超时，单跑通过 | 可能误判回归 | 任务 6b |
| 8 | soak、RSS、WAL 未完整跑过 | 长时间运行的稳定性未知 | 任务 6a |
| 9 | 本机 Node 25，不在 `engines` 范围内 | 有警告；不作为部署版本 | 用 nvm 切到 22 |
| 10 | `qiji.zip`（约 80MB）与 `.tmp/pre-rewrite-backup` 未清理 | 占用空间，可能含旧代码或敏感内容 | 任务 7；`qiji.zip` 目前未被 git 忽略，不要误提交 |
| 11 | API key 曾进入历史，已清除 | 仍建议轮换 | 任务 7 |

---

## 9. 建议接手顺序

1. **读文档**（约 30 分钟）：`docs/README.md` → `docs/architecture-v2.md` → `docs/08-开发规范与工具.md` §38.7~§38.10 → `docs/02` §7.12、§7.13。
2. **跑起来**：按 §6 启动，依次执行 `npm run lint`、`npm run test:unit`、`npm test`，确认基线（注意 e2e 第 10 条偶发超时）。
3. **读关键路径**：`WorldScene.js` → `equipmentUi.js` → `handlers/world.js` → `combat.js` → `data.js` / `balance.mjs`。
4. **任务 1**：独立验收装备 UI / 视觉，列出问题后修复。未完成前不要叠加新功能。
5. **任务 2**：用户可见淬炼 / 强化系统，先在 `docs/02` 补规格。
6. 之后再按 P2 → P3 → P4 推进；内容扩展每一项先写规格再开发。
7. 随手更新 `docs/首发完整版本-开发进度与门禁.md` 的状态，不要把计划写成已完成。
