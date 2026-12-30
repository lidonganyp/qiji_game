# 奇记 · Android 横屏客户端

测试包位于 [build/qiji-debug.apk](build/qiji-debug.apk)，包名为 `cn.qiji.idle.debug`。最低支持 Android 8.0（API 26），需要启用并更新 Android System WebView。APK 提供启动界面、横屏显示、连接管理与错误重试。游戏页面、素材和账号数据由同一台游戏服务器提供，游玩时需要联网。

## 手机连接本地游戏

主服默认端口为 3001。体验独立试玩服时，在电脑上运行 `npm run play:trial`，在下列连接地址中将端口改为 3101。两服存档分开，均默认常速，可在游戏内[购买限时加速](../../docs/挂机版/加速与运行效率.md)。

1. 在项目根目录运行 `npm run play`。命令构建 H5 并启动服务。预先装好项目依赖，游玩时保持服务运行。
2. 手机和电脑连入同一可信局域网。Windows 可用 `ipconfig` 查看电脑当前网卡的 IPv4 地址。假设地址是 `192.168.1.20`，先用手机浏览器打开 `http://192.168.1.20:3001/idle.html`。若打不开，检查服务端口、防火墙和无线网络的设备隔离设置。
3. 安装测试包，打开「奇记 · 测试」，在地址栏输入 `http://192.168.1.20:3001`，替换为实际地址和端口。点「进入游戏」。首次连接成功后客户端会记住该服务器。
4. 游戏内按系统返回键可修改服务器、重新连接或继续游戏。再按返回键可退出。加载时也可按返回键取消。

Android 官方模拟器可连接 `http://10.0.2.2:3001`。USB 调试真机可先运行 `adb reverse tcp:3001 tcp:3001`，再连接 `http://127.0.0.1:3001`。

仅测试包允许本机、10/8、172.16/12 和 192.168/16 私网 IPv4 的 HTTP 地址。HTTP 下请只使用测试账号。登录状态由 WebView 按站点保存，换地址、卸载或清除数据会影响游客登录。要保留跨设备进度，请使用注册账号。

## 重新构建

使用 Node.js 22.12 至 24、JDK 17、Android SDK Platform 34 和 Build Tools 34.0.0。脚本优先读取 `ANDROID_HOME`、`ANDROID_SDK_ROOT`，缺省检查 `D:\android-sdk`。Java 工具从 `JAVA_HOME` 或 PATH 读取。无需下载 Gradle 插件。

在项目根目录执行以下命令生成测试 APK。脚本先运行地址校验测试，构建后检查签名、对齐和权限。

```powershell
node apps/android/build.mjs
```

默认使用一次性测试签名，构建结束即删除临时密钥。若要连续覆盖安装，请从第一次构建起，用环境变量 `QIJI_DEBUG_STORE` 和 `QIJI_DEBUG_PASSWORD` 指定同一个项目外的单密钥测试签名库和密码。签名不同的 APK 无法直接覆盖安装。

## HTTPS 部署

用实际游戏站点替换下面的示例域名。该站点需同时提供构建后的 `/idle.html`、`/assets/`、`/idle/` 与 `/api/`。请使用构建产物，开发服务器的 `/src/` 和热重载路径不在客户端允许范围内。

```powershell
node apps/android/build.mjs --release https://play.example.org
```

输出为 `build/qiji-release-unsigned.apk`，包名 `cn.qiji.idle`，需走独立的正式签名流程才能安装。正式构建固定 HTTPS 站点，关闭明文流量和地址编辑。工程仅声明网络权限，禁止读取本地文件、访问内容提供器和跨站页面导航。实现参考 Android 官方的 [WebView 地址校验](https://developer.android.com/privacy-and-security/risks/unsafe-uri-loading)和[文件访问设置](https://developer.android.com/privacy-and-security/risks/webview-unsafe-file-inclusion)。

## 验收建议

在目标手机上逐项检查首次连接、断网重试、横屏翻转、输入法遮挡、后台切换、离线结算和重新登录。用手机与电脑的两个不同账号测试好友申请、邀请助战和交易。命令行构建与签名检查不能代替真机验收。
