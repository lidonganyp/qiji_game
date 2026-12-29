> **【已作废 · 历史存档】** 本文档描述 V1 时期（Cocos Creator / Three.js / 微信云开发云函数 / PixiJS）的方案，对应代码与脚本已从仓库删除，文中命令与路径均不再有效。仅作历史参考，不得作为开发或验收依据。现行文档见 [`../README.md`](../README.md)，架构以 [`../architecture-v2.md`](../architecture-v2.md) 为准。
# M0 Cocos 接入检查清单

日期：2026-05-03

## 当前环境结果

运行：

```bash
npm run env:cocos
```

当前检测结论：

| 项 | 状态 |
|----|------|
| Cocos Dashboard | 已安装，路径 `D:\Program Files (x86)\CocosDashboard\CocosDashboard.exe` |
| Cocos Creator 3.8.7 | 已检测到，路径 `C:\ProgramData\cocos\editors\Creator\3.8.7\CocosCreator.exe` |
| oops-game-kit 模板 | 已导入到 `D:\code\qiji\client` |

项目文档锁定 Cocos Creator 3.8.7，当前环境已满足版本要求。

## 需要在 Cocos 中完成

1. 用 Cocos Creator 3.8.7 打开 `D:\code\qiji\client`。
2. 等待 Cocos 完成资源导入和 `temp/` 生成。
3. 确认主场景 `assets/main.scene` 可打开。
4. 检查运行时自动生成的 `M0ForgeRuntimePanel` 是否显示 `进入熔炉 / 选择推荐 / 结算` 三个按钮。
5. 将面板按钮从本地演示状态替换为 `ForgePrototypeVm` 或云函数 Adapter。
6. 用微信开发者工具打开 `client/build/wechatgame-debug` 做真机预览。
7. 将微信开发者工具版本、构建产物路径、首包大小记录到 `VERSION-LOCK.md`。

## 已完成的命令行构建验证

已通过 Cocos Creator 3.8.7 命令行构建 `web-desktop` 和 `wechatgame` 调试包。

web-desktop：

```bash
CocosCreator.exe --project D:\code\qiji\client --build "platform=web-desktop;debug=true;buildPath=project://build;outputName=web-desktop-debug"
```

结果：

- 退出码：`36`，代表构建成功。
- 产物：`client/build/web-desktop-debug`
- 文件数：72
- 总大小：7,879,712 bytes
- 日志：`client/temp/logs/web-desktop-build.log`

wechatgame：

```bash
CocosCreator.exe --project D:\code\qiji\client --build "platform=wechatgame;debug=true;buildPath=project://build;outputName=wechatgame-debug"
```

结果：

- 退出码：`36`，代表构建成功。
- 产物：`client/build/wechatgame-debug`
- 文件数：75
- 总大小：7,100,366 bytes
- 日志：`client/temp/logs/wechatgame-build.log`

日志仍有模板资源的 `Missing class` 警告，构建未被阻断。打开 Cocos 编辑器后应检查 `main.scene`、`loading.prefab`、`demo.prefab` 上的缺失脚本引用，并在接入真实低保真首屏时清理模板 Demo 残留。

## 已准备好的代码接入点

当前无需等待真实 Cocos 场景，以下文件已可被后续界面按钮接入：

| 文件 | 用途 |
|------|------|
| `client/src/dev-api/localForgeAdapter.ts` | M0 本地假云函数 Adapter |
| `client/src/store/forgePrototypeVm.ts` | Cocos 可绑定的熔炉原型状态层 |
| `client/assets/script/game/forge/M0ForgePrototypeViewComp.ts` | Cocos 低保真渲染组件，只显示状态 |
| `client/assets/script/game/forge/M0ForgeRuntimePanel.ts` | Cocos 启动时创建 M0 熔炉低保真面板和三个按钮 |
| `client/assets/script/game/forge/M0ForgeRuntimeVm.ts` | Cocos 资源库内可打包的低保真状态流 |
| `server/cloudfunctions/forge/index.ts` | 假熔炉云函数 |
| `tools/m0-forge-smoke.ts` | 命令行 smoke 测试 |

建议 Cocos 首屏低保真只接三类按钮：

- `进入熔炉` -> `ForgePrototypeVm.enter("forge_stage_001")`
- `选择推荐/手动选择` -> `ForgePrototypeVm.choose(choiceId)`
- `结算` -> `ForgePrototypeVm.complete()`

界面只展示 `stageNo`、`durationSec`、`choices`、`selectedChoiceId`、`rewards` 和 `eventNames`，不要在 Cocos 层实现掉落、奖励、资产写入或随机逻辑。

`M0ForgeRuntimePanel` 当前在 `Main.start()` 中自动挂载，创建 `进入熔炉 / 选择推荐 / 结算` 三个按钮。Cocos Creator 只能稳定打包资源数据库内的脚本，因此运行面板使用 `M0ForgeRuntimeVm` 保持可构建；Node 侧 `ForgePrototypeVm`、假云函数和 smoke 测试负责验证真实服务端状态流、发奖和幂等。
