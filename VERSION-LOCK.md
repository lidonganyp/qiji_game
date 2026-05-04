# 《玄铁战纪》M0 Version Lock

This file records the reproducible baseline for M0/Spike. Update it when the
client package, cloud functions, config data, or build tools change.

| Item | Locked Value | Evidence / Command |
|------|--------------|--------------------|
| Node.js | v25.2.1 | `node --version` |
| npm | 11.6.2 | `npm --version` |
| TypeScript | 5.9.x | `npm ls typescript` |
| Cocos Dashboard | 2.2.1 | Detected at `D:\Program Files (x86)\CocosDashboard\CocosDashboard.exe` |
| Required Cocos Creator | 3.8.7 | `npm run env:cocos` reports ready |
| Detected Cocos Creator | 3.8.7 | `C:\ProgramData\cocos\editors\Creator\3.8.7\CocosCreator.exe` |
| WeChat DevTools | Pending | To be confirmed during real-device preview |
| Client base | oops-game-kit 3.6.3 | Imported to `client/`; `npm run client:cocos` validates `creator.version=3.8.7` |
| oops-plugin-framework | 2.1.0.20251026 | Imported under `client/extensions/oops-plugin-framework` |
| oops-plugin-hot-update | 1.0.0 | Imported under `client/extensions/oops-plugin-hot-update` |
| M0 runtime panel | `client/assets/script/game/forge/M0ForgeRuntimePanel.ts` | Mounted by `client/assets/script/Main.ts`; checked by `npm run stage:m0` |
| M0 web-desktop build | `client/build/web-desktop-debug` | Cocos CLI exit code 36, 72 files, 7,879,712 bytes |
| M0 wechatgame build | `client/build/wechatgame-debug` | Cocos CLI exit code 36, 75 files, 7,100,366 bytes |
| MVP payment sandbox | `tools/mvp-payment-smoke.ts` | `npm run mvp:payment` |
| MVP share card sandbox | `tools/mvp-share-smoke.ts` | `npm run mvp:share` |
| MVP stage gate | `tools/check-mvp-stage.ts` | `npm run stage:mvp` |
| Config schema | `config-schemas/core-config.schema.json` | `npm run config:validate` |
| Domain purity gate | `shared/domain/**` | `npm run domain:purity` |

## M0 Boundary

- This baseline validates shared TypeScript logic, config data, and tooling.
- The official oops-game-kit project template is imported under `client/`.
- Root Node tests intentionally include only `client/src/**`; Cocos template
  scripts under `client/assets/**` are validated by Cocos Creator, not by the
  root TypeScript baseline.
- The deployable cloud-function manifest is explicit. At this baseline only
  `dungeon` is built for upload; the remaining feature cloud functions are fake
  or sandbox implementations used by tests and development adapters.
- Production client APIs must not import server fake cloud functions; fake
  adapters live under `client/src/dev-api`.
