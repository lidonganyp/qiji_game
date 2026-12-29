// @ts-check
const { chromium } = require('playwright');
const fs = require('fs');

const URL = 'http://localhost:36298/';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 420, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const consoleMessages = [];
  const errors = [];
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

  // Helper to evaluate layout issues on current page
  async function auditScene(name) {
    const report = await page.evaluate(() => {
      const app = document.getElementById('app');
      if (!app) return { error: 'no app' };
      const topBar = app.querySelector('.top-bar');
      const content = app.querySelector('.content');
      const bottomNav = app.querySelector('.bottom-nav');

      const topRect = topBar ? topBar.getBoundingClientRect() : null;
      const contentRect = content ? content.getBoundingClientRect() : null;
      const navRect = bottomNav ? bottomNav.getBoundingClientRect() : null;

      // Find all buttons and clickable elements
      const clickables = Array.from(app.querySelectorAll('button, [onclick]'));
      const buttonInfos = clickables.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          tag: b.tagName,
          text: (b.textContent || '').trim().slice(0, 30),
          onclick: b.getAttribute('onclick') || '',
          x: Math.round(r.x),
          y: Math.round(r.y),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      });

      // Detect overlapping buttons (only those with non-empty text)
      const overlaps = [];
      const realButtons = buttonInfos.filter(
        (b) => b.w > 30 && b.h > 20 && b.text.length > 0
      );
      for (let i = 0; i < realButtons.length; i++) {
        for (let j = i + 1; j < realButtons.length; j++) {
          const a = realButtons[i];
          const b = realButtons[j];
          const overlapX = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
          const overlapY = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
          if (overlapX > 20 && overlapY > 10) {
            overlaps.push({ a: a.text, b: b.text, overlapX, overlapY });
          }
        }
      }

      // Detect buttons outside viewport
      const outsideViewport = buttonInfos.filter(
        (b) => b.y + b.h > 900 || b.x + b.w > 420 || b.x < 0 || b.y < 0
      );

      // Check content overflow with bottom nav
      const contentOverflowNav = contentRect && navRect
        ? contentRect.bottom > navRect.top
        : false;

      // Check clipped texts (elements whose content is clipped by parent)
      const clippedTexts = [];
      const allElements = app.querySelectorAll('*');
      allElements.forEach((el) => {
        if (el.children.length > 0) return;
        const text = (el.textContent || '').trim();
        if (text.length < 2 || text.length > 20) return;
        const r = el.getBoundingClientRect();
        const parent = el.parentElement;
        if (!parent) return;
        const pr = parent.getBoundingClientRect();
        if (r.width > pr.width + 1 || r.height > pr.height + 1) {
          if (r.right > pr.right + 1 || r.bottom > pr.bottom + 1) {
            clippedTexts.push({
              text,
              rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
              parentRect: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height) },
            });
          }
        }
      });

      return {
        title: topBar ? topBar.querySelector('h1')?.textContent : '',
        topBar: topRect ? { x: topRect.x, y: topRect.y, h: topRect.height } : null,
        content: contentRect
          ? { x: contentRect.x, y: contentRect.y, h: contentRect.height, scrollH: content.scrollHeight, clientH: content.clientHeight }
          : null,
        bottomNav: navRect ? { x: navRect.x, y: navRect.y, h: navRect.height } : null,
        contentOverflowNav,
        buttons: buttonInfos,
        overlaps,
        outsideViewport,
        clippedTexts: clippedTexts.slice(0, 10),
      };
    });

    // Take screenshot
    const ssDir = 'tests/screenshots/verify';
    if (!fs.existsSync(ssDir)) fs.mkdirSync(ssDir, { recursive: true });
    await page.screenshot({ path: `${ssDir}/scene-${name}.png`, fullPage: false });

    return report;
  }

  const sceneReports = {};

  // Home scene
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  sceneReports.home = await auditScene('home');

  // Forge scene
  await page.evaluate(() => goTo('forge'));
  await page.waitForTimeout(500);
  sceneReports.forge = await auditScene('forge');

  // Equipment scene
  await page.evaluate(() => goTo('equipment'));
  await page.waitForTimeout(500);
  sceneReports.equipment = await auditScene('equipment');

  // Inventory scene
  await page.evaluate(() => goTo('inventory'));
  await page.waitForTimeout(500);
  sceneReports.inventory = await auditScene('inventory');

  // Skills scene
  await page.evaluate(() => goTo('skills'));
  await page.waitForTimeout(500);
  sceneReports.skills = await auditScene('skills');

  // Shop scene
  await page.evaluate(() => goTo('shop'));
  await page.waitForTimeout(500);
  sceneReports.shop = await auditScene('shop');

  // Daily scene
  await page.evaluate(() => goTo('daily'));
  await page.waitForTimeout(500);
  sceneReports.daily = await auditScene('daily');

  // Leaderboard scene
  await page.evaluate(() => goTo('leaderboard'));
  await page.waitForTimeout(500);
  sceneReports.leaderboard = await auditScene('leaderboard');

  // Refine scene
  await page.evaluate(() => goTo('refine'));
  await page.waitForTimeout(500);
  sceneReports.refine = await auditScene('refine');

  // Boss scene
  await page.evaluate(() => goTo('boss'));
  await page.waitForTimeout(500);
  sceneReports.boss = await auditScene('boss');

  // Dungeon scene
  await page.evaluate(() => goTo('dungeon'));
  await page.waitForTimeout(500);
  sceneReports.dungeon = await auditScene('dungeon');

  fs.writeFileSync('tests/verify-report.json', JSON.stringify({
    sceneReports,
    consoleMessages: consoleMessages.slice(0, 30),
    errors,
    failedRequests,
  }, null, 2));

  // Print summary
  console.log('\n===== VERIFICATION SUMMARY =====');
  let totalIssues = 0;
  for (const [name, report] of Object.entries(sceneReports)) {
    const issues = [];
    if (report.overlaps && report.overlaps.length > 0) issues.push(`overlaps:${report.overlaps.length}`);
    if (report.outsideViewport && report.outsideViewport.length > 0) issues.push(`outside:${report.outsideViewport.length}`);
    if (report.contentOverflowNav) issues.push('content-overflow-nav');
    if (report.clippedTexts && report.clippedTexts.length > 0) issues.push(`clipped:${report.clippedTexts.length}`);
    if (errors.length > 0) issues.push(`page-errors:${errors.length}`);
    if (failedRequests.length > 0) issues.push(`failed-req:${failedRequests.length}`);

    const status = issues.length === 0 ? 'PASS' : 'FAIL';
    if (issues.length > 0) totalIssues += issues.reduce((s, i) => s + parseInt(i.split(':')[1] || '1'), 0);
    console.log(`${status} ${name}: ${issues.length === 0 ? 'OK' : issues.join(', ')}`);
  }
  console.log(`\nTotal issues: ${totalIssues}`);
  console.log(`Page errors: ${errors.length}`);
  console.log(`Failed requests: ${failedRequests.length}`);

  await browser.close();
})();
