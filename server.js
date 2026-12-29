/**
 * 兼容入口：旧 e2e 用例以 `node server.js`（cwd=仓库根）启动服务端。
 * 真实实现已迁到 apps/server（ESM），这里只做动态 import，避免两套服务端。
 */
import('./apps/server/src/index.js').catch((err) => {
  console.error('[server.js] 启动失败：', err);
  process.exit(1);
});
