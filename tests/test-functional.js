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

  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // Enter offline mode first
  await page.click('text=单机模式');
  await page.waitForTimeout(1000);

  // Dismiss tutorial overlay by clicking "开始冒险" button
  try {
    const tutorialBtn = await page.$('text=开始冒险');
    if (tutorialBtn) {
      await tutorialBtn.click();
      await page.waitForTimeout(300);
    }
  } catch (e) {
    // Tutorial may not appear if already dismissed
  }

  const results = [];

  // Test 1: Home -> Forge navigation
  await page.evaluate(() => goTo('forge'));
  await page.waitForTimeout(400);
  const forgeTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'home->forge', expected: '玄铁熔炉', actual: forgeTitle?.trim(), pass: forgeTitle?.trim() === '玄铁熔炉' });

  // Test 2: Start battle button
  await page.evaluate(() => startBattle());
  await page.waitForTimeout(1500);
  const inBattle = await page.evaluate(() => !!document.querySelector('.battle-log, .battle-result, [class*="battle"]'));
  results.push({ test: 'start-battle', expected: 'battle UI shown', actual: inBattle ? 'shown' : 'not shown', pass: inBattle });

  // Wait for battle to complete
  await page.waitForTimeout(2000);
  // Click loot button if present
  const lootBtn = await page.$('text=继续');
  if (lootBtn) {
    await lootBtn.click();
    await page.waitForTimeout(300);
  }

  // Test 3: Navigate to equipment via nav bar
  await page.evaluate(() => goTo('equipment'));
  await page.waitForTimeout(400);
  const equipTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-equipment', expected: '装备管理', actual: equipTitle?.trim(), pass: equipTitle?.trim() === '装备管理' });

  // Test 4: Navigate to inventory
  await page.evaluate(() => goTo('inventory'));
  await page.waitForTimeout(400);
  const invTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-inventory', expected: '背 包', actual: invTitle?.trim(), pass: invTitle?.trim() === '背 包' });

  // Test 5: Navigate to skills
  await page.evaluate(() => goTo('skills'));
  await page.waitForTimeout(400);
  const skillTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-skills', expected: '技能系统', actual: skillTitle?.trim(), pass: skillTitle?.trim() === '技能系统' });

  // Test 6: Navigate to shop
  await page.evaluate(() => goTo('shop'));
  await page.waitForTimeout(400);
  const shopTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-shop', expected: '灵石商城', actual: shopTitle?.trim(), pass: shopTitle?.trim() === '灵石商城' });

  // Test 7: Navigate to daily
  await page.evaluate(() => goTo('daily'));
  await page.waitForTimeout(400);
  const dailyTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-daily', expected: '每日任务', actual: dailyTitle?.trim(), pass: dailyTitle?.trim() === '每日任务' });

  // Test 8: Navigate to leaderboard
  await page.evaluate(() => goTo('leaderboard'));
  await page.waitForTimeout(400);
  const lbTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-leaderboard', expected: '排行榜', actual: lbTitle?.trim(), pass: lbTitle?.trim() === '排行榜' });

  // Test 9: Navigate to refine
  await page.evaluate(() => goTo('refine'));
  await page.waitForTimeout(400);
  const refineTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-refine', expected: '装备淬炼', actual: refineTitle?.trim(), pass: refineTitle?.trim() === '装备淬炼' });

  // Test 10: Navigate to boss
  await page.evaluate(() => goTo('boss'));
  await page.waitForTimeout(400);
  const bossTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-boss', expected: '世界BOSS', actual: bossTitle?.trim(), pass: bossTitle?.trim() === '世界BOSS' });

  // Test 11: Navigate to dungeon
  await page.evaluate(() => goTo('dungeon'));
  await page.waitForTimeout(400);
  const dungeonTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'nav-dungeon', expected: '副本挑战', actual: dungeonTitle?.trim(), pass: dungeonTitle?.trim() === '副本挑战' });

  // Test 12: Back button works (top bar back button)
  await page.evaluate(() => goBack());
  await page.waitForTimeout(400);
  const backTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'back-button', expected: '世界BOSS', actual: backTitle?.trim(), pass: backTitle?.trim() === '世界BOSS' });

  // Test 13: View equipment detail
  await page.evaluate(() => goTo('equipment'));
  await page.waitForTimeout(300);
  await page.evaluate(() => viewEquip('starter_sword'));
  await page.waitForTimeout(400);
  const detailTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'view-equip-detail', expected: '装备详情', actual: detailTitle?.trim(), pass: detailTitle?.trim() === '装备详情' });

  // Test 14: Bottom nav home button
  await page.evaluate(() => goTo('home'));
  await page.waitForTimeout(300);
  await page.click('.bottom-nav .nav-item:first-child');
  await page.waitForTimeout(400);
  const homeTitle = await page.locator('.top-bar h1').textContent();
  results.push({ test: 'bottom-nav-home', expected: '玄铁战纪', actual: homeTitle?.trim(), pass: homeTitle?.trim() === '玄铁战纪' });

  // Test 15: Change forge layer
  await page.evaluate(() => goTo('forge'));
  await page.waitForTimeout(300);
  await page.evaluate(() => changeLayer(1));
  await page.waitForTimeout(300);
  const layerText = await page.evaluate(() => {
    const el = document.querySelector('.content');
    return el ? el.textContent : '';
  });
  results.push({ test: 'change-layer', expected: '第 1 层', actual: layerText?.includes('第 1 层') ? 'contains' : 'missing', pass: layerText?.includes('第 1 层') });

  // Print results
  console.log('\n===== FUNCTIONAL TEST RESULTS =====');
  let passed = 0;
  let failed = 0;
  for (const r of results) {
    const status = r.pass ? 'PASS' : 'FAIL';
    if (r.pass) passed++;
    else failed++;
    console.log(`${status} ${r.test}: expected="${r.expected}" actual="${r.actual}"`);
  }
  console.log(`\nTotal: ${results.length}, Passed: ${passed}, Failed: ${failed}`);
  console.log(`Page errors: ${errors.length}`);
  if (errors.length > 0) {
    console.log('Errors:');
    errors.forEach((e) => console.log(`  - ${e}`));
  }

  fs.writeFileSync('tests/functional-test-results.json', JSON.stringify({ results, errors }, null, 2));

  await browser.close();
})();
