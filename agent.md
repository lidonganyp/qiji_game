# Agent Notes

本文件记录本项目的协作规则、项目经验和已踩过的坑。以后每次修改代码或配置前，先读取本文件，再开始动手。

## 工作规则

- 修改前先确认当前工作目录是 `D:\code\qiji`，并先读本文件。
- 不要回滚未确认来源的改动。当前仓库经常有大量并行修改，未明确要求时只处理本次任务相关文件。
- 优先做小范围、可验证的修改。避免顺手重构业务代码、构建脚本或 Cocos 模板。
- 修改后至少运行相关的最小验证；影响面不清楚时运行更完整的验证链。
- Windows/PowerShell 下搜索优先用 `rg`；读取中文 Markdown/JSON 时注意 UTF-8 编码。

## 项目概况

- 项目根目录是 `D:\code\qiji`。
- 客户端是 `client` 下的 Cocos Creator 3.8.7 项目，基于 `oops-game-kit`。
- 常用校验命令：
  - `npm run client:cocos`
  - `npm run typecheck`
  - `npm run build:client`
  - 需要更广验证时再运行 `npm run verify`、阶段脚本、相关测试。
- Cocos 项目路径大小写要统一，优先使用 `D:\code\qiji\client`。不要同时打开 `D:\CODE\qiji\client` 和 `D:\code\qiji\client`，否则容易触发缓存、import map 和脚本路径重复问题。

## Cocos Browser Preview 经验

- Browser Preview 地址通常是 `http://localhost:7456`。
- 本机 Cocos Creator 3.8.7 的 Browser Preview 模板路径：
  `C:\ProgramData\cocos\editors\Creator\3.8.7\resources\app.asar.unpacked\builtin\preview\static\views\script.ejs`
- 这份模板不是仓库文件，修改它会影响本机 Creator 预览行为；动它前必须确认问题确实在预览模板层，而不是项目脚本层。
- 已确认过的 SystemJS 问题：
  - 默认 Browser Preview 的 SystemJS 不会自动实例化 HTTP 模块。
  - `systemjs-importmap` 脚本标签不一定被所有 SystemJS 变体自动应用；但有些预览服务加载的 `system.js` 没有 `System.warmup()`，会自己在 `prepareImport()` 里处理 import map 脚本。
  - 修改预览模板时必须先检查实际返回的 `/scripting/systemjs/system.js` 是否包含 `System.warmup`，不能假设固定存在。
  - Socket.IO 的 UMD 脚本不是 `System.register` 模块，需要包装成 SystemJS 模块。
  - `System.warmup()` 的 handler 里只应执行源码，让 `wrapHandler` 自己取 `getRegister()`；不要提前消费 register。
  - import map 的 `location` 应使用当前预览服务的绝对 URL，避免 `no-schema:` 和 `http:` scope 不匹配。
- 不要用“补齐所有 engine feature unit”的方式修 `__unresolved_N`。这会把未启用的 physics 等模块也加载进来，可能导致 `PhysicsSystem initDefaultMaterial() Failed to load builtinMaterial` 和 WebGPU BindGroup 错误。
- 如果 `client/temp/programming/packer-driver/targets/preview` 里的 chunk 与 `import-map.json` 不一致，优先清理可重建 preview/editor targets，然后重启 Cocos Browser Preview/Creator，让 Creator 重新生成。
- 修改 `script.ejs` 后要抓取 `http://localhost:7456/` 的实际页面，并对内联 `<script>` 做语法检查。曾出现过 `Promise.all([ ... }).then(...)` 这种 `]` 写成 `}` 的低级错误。

## Cocos 项目侧经验

- 不要在 `client/assets/script` 里直接依赖 `db://oops-framework` 或 Creator 扩展私有路径。项目侧桥接文件更稳定。
- 当前桥接文件是 `client/assets/script/oops/OopsBridge.ts`，相关业务脚本应从这里拿 oops 框架能力。
- `OopsBridge.ts` 可以作为唯一入口转发到 `db://oops-framework/...`。这样业务脚本不散落依赖插件路径，同时 Cocos 编辑器/构建器能按已挂载的 `oops-framework` 资产库解析类。若改成跨出 `assets` 的相对路径，微信构建可能脚本 bundle 里有类，但场景 JSON 里把组件压成 `[null]`，运行时报 `root` 第 0 个组件 corrupted。
- `.meta` 文件对 Cocos 资源很重要。新增 Cocos 资产或脚本时，要同时关注对应 `.meta`。
- `client/extensions/oops-plugin-framework` 是 Creator 编辑器插件，主进程加载失败并提示 `Cannot find module 'axios'` 时，先检查该插件目录下是否存在 `node_modules`。它自己的 `package.json` 已声明 `axios`、`fs-extra`、`systeminformation`、`vue` 等运行依赖；缺失时在插件目录执行 `npm ci --omit=dev` 安装运行依赖。不要把这类错误当成业务脚本或 Browser Preview SystemJS 问题处理。
- Browser Preview 报错要先分层：
  - `Unresolved id`、`Module did not instantiate` 多半是 SystemJS/import map/缓存层。
  - `PhysicsSystem`、WebGPU、材质等错误通常已经进入引擎运行层。
  - 业务脚本类型错误再看 `client/assets/script`。
- `Can not find environment map, disable IBL lighting` 是场景 skybox/IBL 配置警告。若场景没有环境贴图，应把 `cc.SkyboxInfo._envLightingType` 设为 `0`（`HEMISPHERE_DIFFUSE`），不要让空 envmap 触发 IBL。
- Browser Preview 实际加载的是 `http://localhost:7456/scene/<scene-uuid>.json`，该文件可能来自 `client/library/<uuid-prefix>/<uuid>.json` 的导入缓存。即使 `client/assets/main.scene` 已改成 `0`，如果预览返回的 scene JSON 仍是 `3`，浏览器里仍会报 IBL 警告；此时需要让 Creator 重新导入场景，或同步/清理这份可重建缓存后重启预览。
- 微信小游戏报 `Sorry, the component of 'root' which with an index of 0 is corrupted` 时，先查 `client/assets/main.scene` 的 `root._components[0]`，再查 `client/build/wechatgame-debug/assets/main/import/<uuid-prefix>/<scene-uuid>.json` 是否含 `[null]`。如果构建产物场景是 `[null]`，说明构建期脚本类没被资产序列化正确识别；确认 `assets/main/index.js` 里有 class id 还不够，必须让场景 JSON 也保留该 class id。旧的 `client/temp/logs/wechatgame-build.log` 可能因 `project.log` 被占用没有刷新，要以本次 CLI 输出和构建产物内容为准。
- 微信开发者工具报 `SystemError (appServiceSDKScriptError)` 且 `webapi_getwxaasyncsecinfo:fail` / `err_code:-80002` 时，先区分工具内部 SDK/AppID 问题和游戏代码问题。若全仓库没有调用 `getWxaAsyncSecInfo`，且堆栈来自 `WAGame.js`，通常优先检查微信开发者工具登录态、网络、基础库、缓存，以及 `client/build/wechatgame-debug/project.config.json` 里的 `appid` 是否为当前账号有权限的小游戏 AppID。模板 AppID 不应作为正式调试依据。

## 验证记录模板

每次完成修改后，在最终回复里说明实际跑过哪些命令，以及是否有未能运行的验证。

推荐记录格式：

```text
npm run client:cocos
npm run typecheck
npm run build:client
```
