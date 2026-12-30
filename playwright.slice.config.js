// @ts-check
const path = require('path');
const { existsSync } = require('fs');
const { chromium, defineConfig } = require('@playwright/test');

// 有些开发机只装了当前版本的完整 Chromium，可使用它的新版无头模式。
const executable = chromium.executablePath();
const shellDir = executable.replace(/([\\/])chromium-(\d+)[\\/].*$/, '$1chromium_headless_shell-$2');
const channel = process.env.PW_CHANNEL || (existsSync(executable) && !existsSync(shellDir) ? 'chromium' : undefined);

const API_PORT = 3311;
const CLIENT_PORT = 8081;
const DB_PATH = path.join(__dirname, 'test-results', 'slice-e2e.db');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  expect: { timeout: 15000 },
  retries: 0,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    headless: true,
    ...(channel ? { channel } : {}),
  },
  webServer: [
    {
      command: 'node tests/e2e/start-server.cjs',
      port: API_PORT,
      timeout: 30000,
      reuseExistingServer: false,
      env: {
        PORT: String(API_PORT),
        DB_PATH,
        JWT_SECRET: 'e2e-slice-secret',
        RATE_LIMIT_DISABLED: '1',
        SAVE_INTERVAL_MS: '3000',
        // 缩短断线宽限期，便于验证"超时后回出生点"（生产默认 90s）
        RECONNECT_GRACE_MS: '8000',
      },
    },
    {
      command: `npx vite --port ${CLIENT_PORT} --strictPort`,
      cwd: path.join(__dirname, 'apps', 'client'),
      port: CLIENT_PORT,
      timeout: 60000,
      reuseExistingServer: false,
      env: {
        API_TARGET: `http://127.0.0.1:${API_PORT}`,
      },
    },
  ],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/slice' }]],
});
