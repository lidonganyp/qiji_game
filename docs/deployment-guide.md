# 部署与运行指南（Deployment Guide）

> 项目：奇记（Qiji）
> 更新日期：2026-12-29
> 状态：**本机运行已实现**；朋友联机的公网 / 局域网部署为**计划中**（见 §6）。
> 旧版云函数部署文档已作废，存档于 [`archive/deployment-guide-2026-05.md`](archive/deployment-guide-2026-05.md)。

---

## 一、环境要求

| 组件 | 版本要求 | 说明 |
|------|---------|------|
| Node.js | 22.12 ~ 24（`engines: >=22.12 <25`，`.nvmrc` 为 22） | 本机为 Node 25 时只会出现 engines 警告，功能可运行，但不作为联机部署版本 |
| npm | 随 Node 22 自带版本即可 | workspaces 需要 npm 7+ |
| 数据库 | 无需安装 | SQLite 单文件 `game.db`（better-sqlite3，WAL 模式） |
| 浏览器 | 最新版 Chrome / Edge / Firefox | 桌面键鼠操作；不支持触屏 |

---

## 二、快速开始（本机）

```bash
# 1. 安装依赖（client / server / shared 一次装齐）
npm install

# 2. 生成占位素材与 manifest（精灵表、瓦片、Tiled 地图）
npm run assets

# 3. 设置 JWT 密钥（必填；服务端只读 process.env，不会自动加载 .env）
#    PowerShell：    $env:JWT_SECRET="<随机字符串，至少 32 位>"
#    macOS / Linux：export JWT_SECRET="<随机字符串，至少 32 位>"

# 4. 启动开发模式：服务端 3001 + 客户端 8080
npm run dev
```

打开 http://localhost:8080 即可游玩。客户端开发服务器已代理 `/api` 与 `/socket.io`（WebSocket）到 3001。

也可以分开启动：

```bash
npm run dev:server   # 仅服务端
npm run dev:client   # 仅客户端（Vite，8080）
```

---

## 三、生产模式（本机或单台服务器）

```bash
npm run build   # 同步素材并构建客户端到 apps/client/dist
npm start       # 服务端托管 apps/client/dist，访问 http://localhost:3001
```

同样需要先设置 `JWT_SECRET`。

---

## 四、目录结构

```text
qiji/
├─ apps/
│  ├─ client/            # Phaser 3.90 + Vite 5 客户端
│  │  ├─ src/             # scenes / systems / ui / core / assets/manifest.json
│  │  └─ public/assets/   # 图集、瓦片、地图（npm run assets 生成）
│  └─ server/             # Express 5 + Socket.IO 4 + better-sqlite3（ESM）
│     └─ src/             # http / sockets / game / services / db
├─ packages/shared/       # 数值、规则、协议、地图（前后端共用）
├─ scripts/               # dev.mjs / generate-slice-assets.mjs / sync-assets.mjs
├─ tests/                 # e2e（Playwright）/ unit（node --test）
├─ docs/                  # 文档
└─ package.json           # workspaces 与统一脚本
```

---

## 五、环境变量

参考 `.env.example`。服务端只读取 `process.env`。

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `JWT_SECRET` | 无 | **必填**。JWT 签名密钥，使用随机值，不要提交到仓库 |
| `PORT` | `3001` | 服务端端口 |
| `DB_PATH` | `./game.db` | SQLite 文件路径；测试时可指向临时库 |
| `CLIENT_DIST` | `apps/client/dist` | 服务端托管的客户端构建产物目录 |
| `SAVE_INTERVAL_MS` | `15000` | 服务端自动存档间隔 |
| `RATE_LIMIT_DISABLED` | 未设置 | 设为 `1` 关闭 HTTP 限流（仅测试环境，生产不要开） |
| `TICK_HZ` / `MAP_ID` / `RECONNECT_GRACE_MS` | 来自 `packages/shared` 常量 | 一般不需要修改 |

> 旧变量 `WX_CLOUD_ENV_ID`、`CDN_BASE_URL` 已作废。

---

## 六、朋友联机部署（计划中，未实施）

当前没有做公网部署、HTTPS 与反向代理配置。联机前需要确定：

| 事项 | 候选 | 待确认 |
|------|------|--------|
| 部署目标 | 自建 VPS（Nginx + PM2 / Docker）或托管平台 | 待定（`architecture-v2.md` §9.2 第 1 项） |
| HTTPS | 自签证书 / Let's Encrypt / 内网穿透自带 | 待定 |
| 访问范围 | 局域网直连 3001 还是公网域名 | 待定 |
| 密钥与备份 | `JWT_SECRET` 的保管方式；`game.db` 的定期备份 | 待定 |
| 端口 | 客户端与服务端同源（3001 托管静态产物）还是分离 | 建议同源，避免跨域 |

---

## 七、数据库运维

```bash
npm run db:migrate     # 按 user_version 顺序执行未应用的迁移（服务端启动时也会自动执行）
npm run db:checkpoint  # wal_checkpoint(TRUNCATE)，清理 WAL
```

- 迁移机制：`PRAGMA user_version` 驱动的极简 runner，按序执行、事务包裹、失败回滚；SQL 保持标准语法以便将来平移 PostgreSQL。
- WAL：`journal_mode=WAL`、`synchronous=NORMAL`；服务端每 5 分钟或 WAL 超过阈值时自动 checkpoint，退出前再执行一次。
- `*.db`、`*.db-wal`、`*.db-shm`、`backups/` 已加入 `.gitignore`，不会误提交。
- 备份：建议每日用 `VACUUM INTO backups/game-YYYYMMDD.db` 生成单文件备份（当前需手动执行）。

---

## 八、测试

```bash
npm test          # Playwright 切片用例 11 条（自带测试服务端 3311 + 客户端 8081）
npm run test:unit # 单元测试 13 条
npm run lint      # ESLint
```

旧命令 `typecheck`、`verify`、`release`、`uat:smoke`、`economy:sim`、`config:validate` 已随 V1 删除。

---

## 九、常见问题

| 问题 | 处理 |
|------|------|
| 启动报 `JWT_SECRET` 相关错误或告警 | 在启动终端设置 `JWT_SECRET` 后重启 |
| 客户端能打开但连不上服务端 | 确认服务端在 3001 运行；Vite 代理目标由 `API_TARGET` 指定（默认 `http://localhost:3001`） |
| 页面素材缺失 | 重新执行 `npm run assets`，确认 `apps/client/public/assets` 存在图集与地图 |
| Node 版本不符的警告 | 切换到 Node 22（`nvm use` 读取 `.nvmrc`） |
| 浏览器两个标签页互相覆盖位置 | 同一账号在服务端只对应一个角色实体；双人测试请用两个不同游客账号 |
