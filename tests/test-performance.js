// @ts-check
const { chromium } = require('playwright');
const fs = require('fs');

const URL = 'http://localhost:36298/';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = [];

  // 1. Measure page load time and resource sizes
  const resources = [];
  page.on('response', async (response) => {
    try {
      const url = response.url();
      const status = response.status();
      const headers = response.headers();
      const size = parseInt(headers['content-length'] || '0', 10);
      resources.push({ url: url.split('/').slice(-1)[0] || url, status, size, type: (headers['content-type'] || '').split(';')[0] });
    } catch (e) {}
  });

  const t0 = Date.now();
  await page.goto(URL, { waitUntil: 'networkidle' });
  const loadTime = Date.now() - t0;

  results.push({
    test: 'page-load-time',
    pass: loadTime < 3000,
    details: { loadTimeMs: loadTime, threshold: 3000 },
  });

  // 2. Check failed resources
  const failedRes = resources.filter(r => r.status >= 400 || r.status === 0);
  results.push({
    test: 'no-failed-resources',
    pass: failedRes.length === 0,
    details: { failedCount: failedRes.length, items: failedRes.slice(0, 5) },
  });

  // 3. Total page weight
  const totalSize = resources.reduce((sum, r) => sum + (r.size || 0), 0);
  results.push({
    test: 'total-page-weight',
    pass: totalSize < 1024 * 1024, // < 1MB
    details: { totalSizeKB: Math.round(totalSize / 1024), resources: resources.length },
  });

  // 4. DOM size
  const domSize = await page.evaluate(() => document.querySelectorAll('*').length);
  results.push({
    test: 'dom-size',
    pass: domSize < 1500,
    details: { domSize, threshold: 1500 },
  });

  // 5. Memory usage after 30s of activity
  await page.click('text=单机模式');
  await page.waitForTimeout(1000);
  try {
    const tutorialBtn = await page.$('text=开始冒险');
    if (tutorialBtn) await tutorialBtn.click();
  } catch (e) {}

  // Simulate 30s of activity
  const memBefore = await page.evaluate(() => (performance && performance.memory) ? performance.memory.usedJSHeapSize : 0);

  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => {
      if (typeof startBattle === 'function' && !battleLock) startBattle();
    });
    await page.waitForTimeout(200);
  }

  await page.waitForTimeout(2000);
  const memAfter = await page.evaluate(() => (performance && performance.memory) ? performance.memory.usedJSHeapSize : 0);

  results.push({
    test: 'memory-growth',
    pass: !memBefore || !memAfter || (memAfter - memBefore) < 10 * 1024 * 1024, // < 10MB growth
    details: {
      beforeMB: memBefore ? Math.round(memBefore / 1024 / 1024 * 100) / 100 : 'N/A',
      afterMB: memAfter ? Math.round(memAfter / 1024 / 1024 * 100) / 100 : 'N/A',
      growthMB: memBefore && memAfter ? Math.round((memAfter - memBefore) / 1024 / 1024 * 100) / 100 : 'N/A',
    },
  });

  // 6. Check for memory leaks - DOM node count stability
  const domBefore = await page.evaluate(() => document.querySelectorAll('*').length);
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => goTo('forge'));
    await page.waitForTimeout(100);
    await page.evaluate(() => goTo('home'));
    await page.waitForTimeout(100);
  }
  const domAfter = await page.evaluate(() => document.querySelectorAll('*').length);
  results.push({
    test: 'dom-leak-check',
    pass: Math.abs(domAfter - domBefore) < 50,
    details: { domBefore, domAfter, diff: domAfter - domBefore },
  });

  // 7. Check for orphaned toast/damage float elements
  const orphanedOverlays = await page.evaluate(() => {
    return {
      toasts: document.querySelectorAll('.toast').length,
      dmgFloats: document.querySelectorAll('.dmg-float').length,
    };
  });
  results.push({
    test: 'no-orphaned-overlays',
    pass: orphanedOverlays.toasts === 0 && orphanedOverlays.dmgFloats === 0,
    details: orphanedOverlays,
  });

  // 8. Render performance (FPS estimate)
  const fps = await page.evaluate(() => {
    return new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      function tick() {
        frames++;
        if (performance.now() - start < 1000) {
          requestAnimationFrame(tick);
        } else {
          resolve(frames);
        }
      }
      requestAnimationFrame(tick);
    });
  });
  results.push({
    test: 'render-fps',
    pass: fps >= 50,
    details: { fps, threshold: 50 },
  });

  // 9. Check interval count
  const intervalCount = await page.evaluate(() => {
    // Indirect check - if saveTimer and qiTimer are properly managed
    return {
      qiTimerExists: typeof qiTimer !== 'undefined' && qiTimer !== null,
      saveTimerExists: typeof saveTimer !== 'undefined' && saveTimer !== null,
    };
  });
  results.push({
    test: 'intervals-managed',
    pass: intervalCount.qiTimerExists && intervalCount.saveTimerExists,
    details: intervalCount,
  });

  // Print results
  console.log('\n===== PERFORMANCE TEST RESULTS =====');
  let passed = 0, failed = 0;
  for (const r of results) {
    const status = r.pass ? 'PASS' : 'FAIL';
    console.log(`${status} ${r.test}: ${JSON.stringify(r.details)}`);
    if (r.pass) passed++; else failed++;
  }
  console.log(`\nTotal: ${results.length}, Passed: ${passed}, Failed: ${failed}`);

  fs.writeFileSync('tests/perf-report.json', JSON.stringify(results, null, 2));

  await browser.close();
  process.exit(failed > 0 ? 1 : 0);
})();
