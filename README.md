# 奇记（Qiji）

> **当前版本**　[三人阵容、系统商店与叠加加速](docs/挂机版/三人阵容与商店.md) · [换装与背包](docs/挂机版/换装与背包.md) · [远征版内容与验证](docs/挂机版/远征验收.md) · 15 张区域地图、45 关、15 名首领、1,170 种装备 · [进入游戏](http://localhost:3001/idle.html) · [独立试玩服](http://localhost:3101/idle.html) · [钻石加速与代码性能实测](docs/挂机版/加速与运行效率.md)

## 横屏 2D 挂机试玩版

使用 Node.js 24，在项目根目录首次运行 `npm install`，然后执行 `npm run play`。服务启动后打开 [奇记 · 星辉之境](http://localhost:3001/idle.html)。新版本支持单人刷宝、12 小时离线结算、组队首领、装备强化与交易。试玩存档单独保存。

[本地运行](docs/挂机版/本地运行.md) · [安卓测试包与连接方法](apps/android/README.md) · [开发与验证](docs/挂机版/开发与验证.md) · [素材验收](docs/挂机版/素材验收.md) · [项目总纲](docs/00-项目总纲.md)

下文保留旧版 V2 的操作和开发说明。服务器根路径 `/` 打开旧版。

## V2 勇者森林原型

网页版 2D 俯视多人小游戏。当前版本为 **V2 第一版可玩切片（S0 → S3）**：
游客登录 → 选职业 → 单张 Tiled 地图 → WASD / 点击移动 → 怪物刷新与实时战斗 → 伤害数字 → 死亡掉落 → 拾取 → 穿戴装备 → 属性变化 → 服务端自动存档；同图两名玩家可互相看到移动与攻击。

架构与验收标准见 [docs/architecture-v2.md](docs/architecture-v2.md)。

## 目录结构（npm workspaces）

```
qiji/
├── apps/
│   ├── client/           # V2 客户端：Phaser 3.90 + Vite 5 + DOM HUD
│   └── server/           # Express 5 + Socket.IO 4 + better-sqlite3
├── packages/shared/      # 数值/规则/协议（前后端同一份，禁依赖渲染层）
├── tests/
│   └── e2e/              # V2 切片用例（Playwright）
├── scripts/              # 素材生成 / 素材同步 / 本地开发启动
└── docs/                 # 文档
```

## 环境要求

- Node.js 22.12 ~ 24（开发机若为 25，仅会出现 engines 警告，功能可运行）
- 无需数据库服务：SQLite 单文件（默认 `./game.db`，WAL 模式）

## 首次安装

```bash
npm install
npm run assets        # 生成占位精灵表 / 瓦片 / Tiled 地图 / manifest
npm run build         # 构建新客户端到 apps/client/dist（可选，dev 不需要）
```

## 本地运行（单机 = 本机同时跑服务端）

```bash
# 一键：服务端 3001 + 客户端 8080（/api 与 /socket.io 已代理）
npm run dev
```

- 打开 http://localhost:8080
- 或分开启动：`npm run dev:server`、`npm run dev:client`

生产模式（服务端直接托管构建产物）：

```bash
npm run build
npm start            # http://localhost:3001
```

## 环境变量

复制 `.env.example` 参考。常用：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | `3001` | 服务端端口 |
| `DB_PATH` | `./game.db` | SQLite 文件（测试用临时库） |
| `JWT_SECRET` | 无（进程内临时密钥并告警） | 生产必须显式设置 |
| `RATE_LIMIT_DISABLED` | 未设置 | `1` 关闭限流（仅测试） |
| `CLIENT_DIST` | `apps/client/dist` | 服务端托管的前端产物目录 |
| `SAVE_INTERVAL_MS` | `15000` | 服务端自动存档间隔 |

## 数据库迁移 / WAL

```bash
npm run db:migrate      # 按 user_version 顺序执行 db/migrations/*.sql
npm run db:checkpoint   # wal_checkpoint(TRUNCATE)，退出/运维时清理 WAL
```

## 测试

```bash
npm test                # V2 切片用例（自带测试库 3311 + 客户端 8081）
```

## 素材与换皮

- 占位素材由 `scripts/generate-slice-assets.mjs` 程序生成（无第三方依赖）。
- 唯一入口：`apps/client/src/assets/manifest.json`（帧尺寸、帧数、方向、锚点均来自 manifest，代码不硬编码）。
- 帧规格：4 方向；idle 4 / walk 6 / attack 4 / hurt 2 / die 5；角色 48×64，BOSS 96×128。
- 换皮只需替换图集 PNG + atlas JSON + manifest，无需改逻辑。

## 已知边界

- 仅本机运行，未做公网部署与 HTTPS/反代配置。
- 单地图、单房间；不做交易/组队/行会/副本/世界 BOSS/转生/淬炼/商店/排行榜与聊天 UI/多地图/触屏/支付。
- 同一账号开两个标签页会共享同一角色实体（服务端按 userId 唯一），不会断线但会互相覆盖位置。
- 服务端仍保留 `/api/register`、`/api/login`、`/api/save` 与社交 socket 事件（组队 / 交易 / 通知），切片未做对应 UI。
