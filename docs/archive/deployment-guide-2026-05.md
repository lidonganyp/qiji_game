> **【已作废 · 历史存档】** 本文档描述 V1 时期（Cocos Creator / Three.js / 微信云开发云函数 / PixiJS）的方案，对应代码与脚本已从仓库删除，文中命令与路径均不再有效。仅作历史参考，不得作为开发或验收依据。现行文档见 [`../README.md`](../README.md)，架构以 [`../architecture-v2.md`](../architecture-v2.md) 为准。
# 部署文档 (Deployment Guide)

> 项目: 玄铁战纪 (XuanTieZhanJi)
> 版本: 0.1.0 (M0 Baseline)
> 更新日期: 2026-05-03

---

## 一、环境要求

| 组件 | 版本要求 | 说明 |
|------|---------|------|
| Node.js | >= 18.0 | 构建与工具链运行环境 |
| npm | >= 9.0 | 包管理器 |
| 微信开发者工具 | 最新稳定版 | 云函数上传与小游戏调试 |
| 微信云开发环境 | - | 需申请环境ID |

---

## 二、快速开始

### 1. 安装依赖

```bash
cd d:\CODE\qiji
npm install
```

### 2. 运行验证

```bash
# 类型检查
npm run typecheck

# 运行测试 (173 tests)
npm run test

# 配置数据验证
npm run config:validate

# 完整验证
npm run verify
```

### 3. 构建项目

```bash
# 构建共享领域逻辑
npm run build:shared

# 构建客户端
npm run build:client

# 构建云函数
npm run build:server

# 一键构建
npm run build
```

### 4. 发布流程

```bash
# 完整发布检查 (类型检查 + 测试 + 构建 + 配置验证)
npm run release
```

---

## 三、目录结构

```
qiji/
├── shared/                    # 共享代码
│   ├── types/                 # 类型定义 (23个文件)
│   └── domain/                # 领域逻辑 (17个文件)
├── server/
│   └── cloudfunctions/        # 云函数 (16个模块)
├── client/
│   └── src/
│       ├── api/               # API适配器
│       ├── store/             # 状态管理
│       └── game/              # 游戏管理器
├── config-data/
│   └── json/                  # 配置数据 (10个文件, 154条记录)
├── config-schemas/            # JSON Schema验证
├── tools/                     # 构建与验证工具
├── tests/                     # 单元测试 (20个文件, 173个测试)
├── docs/                      # 项目文档
└── dist/                      # 构建输出
    ├── shared/                # 共享代码bundle
    ├── client/                # 客户端bundle
    └── server/                # 云函数bundle
```

---

## 四、云函数部署

### 方式一: 微信开发者工具上传

1. 打开微信开发者工具
2. 导入项目目录
3. 在"云开发"面板中，右键云函数目录 -> "上传并部署"

### 方式二: 命令行部署

```bash
# 构建云函数
npm run build:server

# 准备部署包
npm run deploy:cloudfunctions

# 使用微信开发者工具上传 deploy/cloudfunctions/ 目录
```

### 云函数列表

| 云函数 | 功能 | 触发方式 |
|--------|------|---------|
| combat | 战斗结算 | HTTP/调用 |
| skill | 技能管理 | HTTP/调用 |
| class | 职业管理 | HTTP/调用 |
| rebirth | 转生系统 | HTTP/调用 |
| element | 元素系统 | HTTP/调用 |
| qi | 真气系统 | HTTP/调用 |
| dungeon | 副本系统 | HTTP/调用 |
| boss | BOSS战 | HTTP/调用 |
| social | 社交系统 | HTTP/调用 |
| daily | 每日任务 | HTTP/调用 |
| achieve | 成就/签到/战令 | HTTP/调用 |
| equipment | 装备管理 | HTTP/调用 |
| forge | 锻造系统 | HTTP/调用 |
| refine | 淬炼系统 | HTTP/调用 |
| payment | 支付系统 | HTTP/调用 |
| share | 分享系统 | HTTP/调用 |
| snapshot | 存档系统 | HTTP/调用 |

---

## 五、配置数据发布

```bash
# 验证配置数据
npm run config:validate

# 配置数据位于 config-data/json/ 目录
# 通过CDN或云存储分发到客户端
```

---

## 六、环境变量

| 变量 | 说明 | 示例 |
|------|------|------|
| WX_CLOUD_ENV_ID | 云开发环境ID | `prod-xxxxx` |
| CDN_BASE_URL | 静态资源CDN地址 | `https://cdn.example.com/qiji/` |

---

## 七、常见问题

### Q: 构建失败 "Cannot find module"
A: 运行 `npm install` 确保依赖安装完整

### Q: 云函数调用超时
A: 检查云开发环境配额，默认超时3秒，可在云函数配置中调整

### Q: 配置验证失败
A: 检查 config-data/json/ 目录下的JSON文件格式，运行 `npm run config:validate` 查看详细错误
