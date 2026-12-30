# 架构决策记录（Architecture Decision Records）

> **2026-12-30 · 适用范围**　以下 ADR 属于 V2。ADR-026 中的桌面端范围已由横屏 H5 与独立 Android 目标取代。 横屏挂机版以[项目总纲](00-项目总纲.md)为准。

> 项目：奇记（Qiji）
> 更新日期：2026-12-29
> 状态：现行。技术细节以 [`architecture-v2.md`](architecture-v2.md) 为准，本文只记录"为什么这样定"。
>
> 旧 ADR（ADR-001~ADR-010：Three.js 渲染、微信云开发演进、云函数部署等）已随 V1 方案作废，存档于 [`archive/architecture-decisions-2026-05.md`](archive/architecture-decisions-2026-05.md)。

## 现行决策

| # | 决策 | 理由 | 状态 |
|---|------|------|------|
| ADR-011 | 客户端采用 **Phaser 3.90 + Vite 5**，不用 Phaser 4、不再用 Cocos / Three.js / PixiJS | Phaser 3.x 是稳定线，插件与文档生态成熟；Phaser 4 仍为 beta。网页 2D 俯视场景不需要 3D，也不需要小游戏引擎 | 已实现 |
| ADR-012 | HUD 与面板用 **DOM 叠加层**，世界内元素用 Phaser；不引入 React / Vue | DOM 直接获得布局、滚动、输入、无障碍与 `data-testid` 可测性；切片面板 ≤5 个，原生 DOM + 事件委托足够 | 已实现 |
| ADR-013 | 服务端采用 **Node 22 LTS + Express 5 + Socket.IO 4 + better-sqlite3**，ESM | 成熟开源方案，零云厂商绑定；本机自用与朋友联机规模下无需云函数或微服务 | 已实现 |
| ADR-014 | **npm workspaces 单仓**：`apps/client`、`apps/server`、`packages/shared` | 数值与规则只能有一份，避免旧版"前后端两份配置口径漂移"的病根 | 已实现 |
| ADR-015 | 共享包 `packages/shared` 为 **ESM、无 IO、无框架依赖**，前后端 import 同一文件 | 口径不漂移的技术保障；ESLint `no-restricted-imports` 强制 | 已实现 |
| ADR-016 | **伤害、掉落、经济、背包装备、存档全部服务端权威**；移动、动画、表现放客户端 | 资产不可回滚，客户端计算无法事后纠正；移动做服务端模拟在几十人规模属过度设计 | 已实现 |
| ADR-017 | 移动采用 **客户端模拟 + 服务端校验回弹**（速度与碰撞格校验，越界发 `world:correct`） | 作弊只能瞬移 / 穿墙，不影响资产；服务端不必承担寻路 | 已实现（重连位置漂移缺陷修复中） |
| ADR-018 | 数据采用 **SQLite + SQL 迁移文件 + `PRAGMA user_version`**，不引 ORM | 内测与朋友联机够用；SQL 保持标准语法，将来可平移 PostgreSQL | 已实现 |
| ADR-019 | 同步模型：服务端 **20Hz tick**、位置 **10Hz 批量广播**、战斗事件即时广播；客户端插值 100ms | 30~50 人规模下带宽可控，战斗打击感依赖低延迟 | 已实现（远端攻击动画同步缺陷修复中） |
| ADR-020 | 断线重连采用 **90s 宽限期 + 全量快照**，不做增量协议 / 回滚 / 预测回滚 | 几十人规模无需 delta 协议，降低复杂度 | 已实现 |
| ADR-021 | 动画 **只做 4 方向**，由 `manifest.json` 驱动帧尺寸、帧数、方向 | 美术成本减半；换皮与扩方向不改逻辑 | 已实现 |
| ADR-022 | 寻路使用 **`easystarjs`**（成熟 A* 库） | 不自造寻路算法 | 已实现 |
| ADR-023 | **删除旧 PixiJS 客户端、旧测试与旧素材脚本**，不保留 `client-legacy` 双客户端并存 | 用户要求；避免两套客户端与脚本 / 路径 / 文档混乱。旧版可由 git 历史 tag/commit 回溯 | 已实现 |
| ADR-024 | 验收以 **11 条切片 e2e + 13 条单元测试 + 独立验收** 为准，旧 38 条回归不再作为要求 | 旧用例依赖已删除的 V1 功能，不可执行 | 已实现（独立验收进行中） |
| ADR-025 | 文档以 `architecture-v2.md` 为**技术架构唯一权威源**；`docs/00~10` 中的 Cocos / 微信云函数段落作废，过时文档移入 `docs/archive/` | 让开发者只认一份架构说明 | 已实现 |
| ADR-026 | V2 产品方向：**2D 网页版暗黑刷宝，对标《奇迹MU》玩法但素材必须原创；当前不做移动端、触屏、支付** | 本机自用起步、后续朋友联机；商业化不在当前阶段 | 仅限 V2 |

## 已被取代的决策

| 旧决策 | 取代者 | 说明 |
|--------|--------|------|
| ADR-001 前端渲染框架（Three.js） | ADR-011 | V1 方案，已作废 |
| ADR-002 服务端演进（微信云开发 → WebSocket → 微服务） | ADR-013 | 已直接采用自建 Node 服务端 |
| ADR-003 配置数据管理（CDN JSON + 热更 API） | ADR-014 / ADR-015 | 数值直接维护在 `packages/shared/src/config` |
| ADR-009 测试策略（Vitest + AJV + 微信开发者工具） | ADR-024 | 现行：`node --test` + Playwright |
| ADR-010 部署与 CI/CD（云函数上传 + 腾讯云 COS） | [`deployment-guide.md`](deployment-guide.md) | 现行：本机 / 自托管 Node 进程 |
| ADR-004~ADR-008（技能触发、跨服、离线收益、数值基准、支付） | 无 | 对应功能未进入 V2；数值口径见 `10-文档口径裁定表.md` |

## 待定项

见 `architecture-v2.md` §9.2（部署目标、离线单机、移动同步终态、地图生产流程、协议校验强度、游客账号生命周期）。其中"旧版退役时点"已由 ADR-023 关闭。
