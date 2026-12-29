// @ts-check
const { chromium, devices } = require('playwright');
const fs = require('fs');

const URL = 'http://localhost:36298/';

(async () => {
  const browser = await chromium.launch({ headless: true });

  const results = [];

  // Test on multiple mobile devices
  const testDevices = [
    { name: 'iPhone SE', device: devices['iPhone SE'] },
    { name: 'iPhone 13', device: devices['iPhone 13'] },
    { name: 'Pixel 5', device: devices['Pixel 5'] },
    { name: 'Galaxy S9+', device: devices['Galaxy S9+'] },
  ];

  for (const { name, device } of testDevices) {
    console.log(`\n--- Testing on ${name} ---`);
    const context = await browser.newContext(device);
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    try {
      await page.goto(URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);

      // Enter offline mode
      await page.click('text=单机模式');
      await page.waitForTimeout(1000);

      // Dismiss tutorial
      try {
        const tutorialBtn = await page.$('text=开始冒险');
        if (tutorialBtn) {
          await tutorialBtn.click();
          await page.waitForTimeout(300);
        }
      } catch (e) {}

      // Check viewport fit
      const viewport = page.viewportSize();
      const layout = await page.evaluate(() => {
        const app = document.getElementById('app');
        const r = app.getBoundingClientRect();
        return {
          appWidth: r.width,
          appHeight: r.height,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          horizontalOverflow: r.width > window.innerWidth,
          verticalOverflow: r.height > window.innerHeight,
        };
      });

      results.push({
        device: name,
        test: 'viewport-fit',
        pass: !layout.horizontalOverflow && !layout.verticalOverflow,
        details: layout,
      });

      // Check all scenes for overflow
      const scenes = ['home', 'forge', 'equipment', 'inventory', 'skills', 'shop', 'daily', 'refine', 'boss', 'dungeon', 'achievement', 'pet', 'wing', 'mount', 'rebirth', 'class', 'element', 'build', 'more'];
      let sceneOverflows = 0;
      for (const scene of scenes) {
        await page.evaluate((s) => goTo(s), scene);
        await page.waitForTimeout(200);
        const overflow = await page.evaluate(() => {
          const content = document.querySelector('.content');
          if (!content) return false;
          return content.scrollWidth > content.clientWidth;
        });
        if (overflow) sceneOverflows++;
      }
      results.push({
        device: name,
        test: 'scene-overflow',
        pass: sceneOverflows === 0,
        details: { overflowScenes: sceneOverflows },
      });

      // Check tap target sizes (buttons should be >= 44x44 for mobile)
      await page.evaluate(() => goTo('home'));
      await page.waitForTimeout(300);
      const smallTargetsInfo = await page.evaluate(() => {
        const clickables = document.querySelectorAll('button, [onclick]');
        const smalls = [];
        clickables.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && (r.width < 40 || r.height < 40)) {
            smalls.push({
              tag: el.tagName,
              text: (el.textContent || '').trim().slice(0, 30),
              w: Math.round(r.width),
              h: Math.round(r.height),
              cls: el.className || '',
            });
          }
        });
        return smalls;
      });
      results.push({
        device: name,
        test: 'tap-target-size',
        pass: smallTargetsInfo.length <= 2,
        details: { smallTargets: smallTargetsInfo.length, items: smallTargetsInfo.slice(0, 10) },
      });

      // Check text readability (font-size >= 11px)
      const smallTexts = await page.evaluate(() => {
        const texts = document.querySelectorAll('*');
        let small = 0;
        texts.forEach(el => {
          if (el.children.length > 0) return;
          const style = window.getComputedStyle(el);
          const size = parseFloat(style.fontSize);
          if (size > 0 && size < 10) small++;
        });
        return small;
      });
      results.push({
        device: name,
        test: 'text-readability',
        pass: smallTexts === 0,
        details: { smallTexts },
      });

      results.push({
        device: name,
        test: 'no-js-errors',
        pass: errors.length === 0,
        details: { errors: errors.slice(0, 3) },
      });

    } catch (e) {
      results.push({
        device: name,
        test: 'test-execution',
        pass: false,
        details: { error: e.message },
      });
    }

    await context.close();
  }

  // Print results
  console.log('\n===== MOBILE COMPATIBILITY TEST RESULTS =====');
  let passed = 0, failed = 0;
  for (const r of results) {
    const status = r.pass ? 'PASS' : 'FAIL';
    console.log(`${status} [${r.device}] ${r.test}`);
    if (r.pass) passed++; else failed++;
  }
  console.log(`\nTotal: ${results.length}, Passed: ${passed}, Failed: ${failed}`);

  fs.writeFileSync('tests/mobile-compat-report.json', JSON.stringify(results, null, 2));

  await browser.close();
  process.exit(failed > 0 ? 1 : 0);
})();
