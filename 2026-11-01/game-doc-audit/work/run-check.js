// 一次性运行检查脚本：打开 8080 前端，记录控制台错误与关键资源加载，产出截图
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const out = path.join(__dirname, 'run-screenshot.png');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  const failed = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('response', (res) => { if (res.status() >= 400) failed.push(res.status() + ' ' + res.url()); });

  await page.goto('http://localhost:8080/', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(6000);

  const info = await page.evaluate(() => ({
    title: document.title,
    hasCanvas: !!document.querySelector('canvas'),
    canvasSize: (() => { const c = document.querySelector('canvas'); return c ? c.width + 'x' + c.height : null; })(),
    loadingVisible: (() => {
      const el = document.querySelector('#loading');
      if (!el) return false;
      const s = getComputedStyle(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity || '1') > 0.1;
    })(),
    fontLoaded: document.fonts.check('32px "Xuantie Placeholder"', 'PLACEHOLDER'),
  }));

  await page.screenshot({ path: out, fullPage: false });
  console.log(JSON.stringify({ info, errors: errors.slice(0, 10), failed: failed.slice(0, 10), screenshot: out }, null, 2));
  await browser.close();
})();
