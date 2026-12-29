// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:8080',
    viewport: { width: 750, height: 1334 },
    deviceScaleFactor: 2,
    screenshot: 'on',
    trace: 'on-first-retry',
    headless: true,
  },
  webServer: {
    command: 'cd client && npx vite --port 8080',
    port: 8080,
    timeout: 15000,
    reuseExistingServer: true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
  reporter: [['html', { open: 'never' }], ['list']],
});
