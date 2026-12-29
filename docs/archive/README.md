# docs/archive — 已作废文档（只读，不再维护）

> 本目录下的全部文档**均已作废**，仅保留为历史参考。它们描述的是 V1 时期的技术方案（Cocos Creator / Three.js / 微信小游戏 / 微信云开发云函数 / PixiJS 客户端），这些方案与对应代码已经不在仓库中。
>
> 当前有效的文档入口是 [`../README.md`](../README.md)，技术架构的**唯一权威源**是 [`../architecture-v2.md`](../architecture-v2.md)。本目录内容与现行文档冲突时，一律以现行文档为准。

## 归档清单（2026-12-29）

| 文件 | 原位置 | 作废原因 |
|------|--------|----------|
| `M0-Cocos接入检查清单.md` | `docs/` | Cocos Creator 接入检查清单；Cocos 方案已废弃 |
| `M0-工程基线启动记录.md` | `docs/` | Cocos + 微信云开发 + 云函数的工程基线记录；方案已废弃 |
| `09-集中交付文档.md` | `docs/` | 基于 Cocos Creator / 微信云开发 / 微信支付的集中交付文档；运营后台、支付对账、客服工具均为旧商业版规划 |
| `architecture-decisions-2026-05.md` | `docs/architecture-decisions.md` | 旧 ADR（Three.js 渲染、微信云开发演进、云函数部署等）；已被 `../architecture-decisions.md` 的现行 ADR 取代 |
| `deployment-guide-2026-05.md` | `docs/deployment-guide.md` | 云函数部署文档；已被 `../deployment-guide.md` 取代 |
| `user-manual-v1.md` | `docs/user-manual.md` | V1 放置类文字小游戏的玩家手册；已被 `../user-manual.md` 取代 |
| `首发完整版本-开发进度与门禁-2026-05.md` | `docs/首发完整版本-开发进度与门禁.md` | 旧版 M0/MVP 门禁与 release 流水线记录；对应脚本已删除，进度口径见 `../首发完整版本-开发进度与门禁.md` |
| `assets/`（6 个文件） | `docs/assets/` | V1 占位素材清单与文生图规格，引用的 `client/assets/...` 路径与 `generate_placeholders.py` 已不存在；现行素材规范见 `../08-开发规范与工具.md` §38.7 与 `../architecture-v2.md` §4 |

## 阅读注意

- 文中的 `npm run ...` 命令、目录路径、`WX_CLOUD_ENV_ID` 等环境变量、`shared/domain`、`server/cloudfunctions` 等目录均**不再存在**。
- 文中"已实现 / 完成"的表述只对 V1 旧仓库成立，不代表当前 V2 仓库的状态。
- 不要基于本目录内容进行开发或验收。
