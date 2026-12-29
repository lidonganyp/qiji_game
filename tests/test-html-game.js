// @ts-check
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 420, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const errors = [];
  const consoleMessages = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    consoleMessages.push({ type: msg.type(), text: msg.text() });
  });
  page.on('pageerror', (err) => {
    errors.push(err.message);
  });
  page.on('requestfailed', (req) => {
    failedRequests.push({ url: req.url(), failure: req.failure()?.errorText });
  });

  console.log('=== 加载首页 ===');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'tests/screenshots/test-01-home.png', fullPage: false });

  // 获取页面内容概要
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 500));
  console.log('页面文本前500字:', bodyText);

  // 检查所有按钮
  const buttons = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button, [onclick], .nav-item, .btn'));
    return btns.map(b => ({
      tag: b.tagName,
      text: (b.innerText || b.textContent || '').slice(0, 30),
      onclick: b.getAttribute('onclick') || '',
      classes: b.className,
      visible: b.offsetParent !== null,
      rect: b.getBoundingClientRect ? (() => {
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      })() : null,
    }));
  });
  console.log(`\n=== 找到 ${buttons.length} 个按钮 ===`);
  buttons.forEach((b, i) => {
    console.log(`[${i}] ${b.tag} "${b.text}" onclick="${b.onclick}" visible=${b.visible} rect=${JSON.stringify(b.rect)}`);
  });

  // 测试各个场景
  const scenes = ['forge', 'equipment', 'inventory', 'refine', 'skills', 'daily', 'boss', 'dungeon', 'shop', 'class', 'element', 'pet', 'wing', 'mount', 'rebirth', 'achievement', 'build'];
  console.log(`\n=== 测试场景跳转 ===`);
  for (const scene of scenes) {
    try {
      await page.evaluate((s) => { if (typeof window.goTo === 'function') window.goTo(s); }, scene);
      await page.waitForTimeout(400);
      const title = await page.evaluate(() => {
        const h1 = document.querySelector('.top-bar h1');
        return h1 ? h1.innerText : '(无标题)';
      });
      const contentLen = await page.evaluate(() => document.querySelector('.content')?.innerText.length || 0);
      console.log(`goTo('${scene}'): 标题="${title}" 内容长度=${contentLen}`);
      await page.screenshot({ path: `tests/screenshots/test-scene-${scene}.png`, fullPage: false });
    } catch (e) {
      console.log(`goTo('${scene}') 错误: ${e.message}`);
    }
  }

  // 回到主页
  await page.evaluate(() => { if (typeof window.goTo === 'function') window.goTo('home'); });
  await page.waitForTimeout(500);

  console.log(`\n=== 控制台消息 (${consoleMessages.length}) ===`);
  consoleMessages.slice(-20).forEach(m => console.log(`[${m.type}] ${m.text}`));

  console.log(`\n=== 页面错误 (${errors.length}) ===`);
  errors.forEach(e => console.log(`ERROR: ${e}`));

  console.log(`\n=== 失败请求 (${failedRequests.length}) ===`);
  failedRequests.forEach(r => console.log(`FAIL: ${r.url} - ${r.failure}`));

  await browser.close();
})();
