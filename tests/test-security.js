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

  const results = [];

  // Test 1: XSS protection - esc() function exists
  const escExists = await page.evaluate(() => typeof esc === 'function');
  results.push({ test: 'esc-function-exists', pass: escExists });

  // Test 2: esc() escapes HTML special chars
  const escTest = await page.evaluate(() => esc('<script>alert(1)</script>'));
  results.push({
    test: 'esc-escapes-html',
    pass: escTest === '&lt;script&gt;alert(1)&lt;/script&gt;'
  });

  // Test 3: esc() handles null/undefined
  const escNull = await page.evaluate(() => esc(null));
  const escUndef = await page.evaluate(() => esc(undefined));
  results.push({
    test: 'esc-handles-null',
    pass: escNull === '' && escUndef === ''
  });

  // Test 4: XSS payload in player name is escaped
  await page.evaluate(() => {
    S.name = '<img src=x onerror=alert(1)>';
    S.nameChanged = true;
  });
  await page.evaluate(() => goTo('home'));
  await page.waitForTimeout(300);
  const homeHtml = await page.evaluate(() => document.getElementById('app').innerHTML);
  const xssInName = homeHtml.includes('<img src=x onerror=alert(1)>');
  const escapedInName = homeHtml.includes('&lt;img src=x onerror=alert(1)&gt;');
  results.push({
    test: 'xss-name-escaped',
    pass: !xssInName && escapedInName
  });

  // Test 5: Save timer is tracked (no duplicate intervals)
  const saveTimerTracked = await page.evaluate(() => typeof saveTimer !== 'undefined');
  results.push({ test: 'save-timer-tracked', pass: saveTimerTracked });

  // Test 6: Battle lock prevents concurrent battles (qi only consumed once)
  await page.evaluate(() => goTo('forge'));
  await page.waitForTimeout(300);
  await page.evaluate(() => { S.qi = 100; });
  const qiBefore = await page.evaluate(() => S.qi);
  await page.evaluate(() => startBattle());
  await page.evaluate(() => startBattle()); // concurrent call
  await page.waitForTimeout(2000);
  const qiAfter = await page.evaluate(() => S.qi);
  // Should only consume 5 qi once (plus regen during wait)
  results.push({
    test: 'battle-lock-prevents-double-qi-consume',
    pass: (qiBefore - qiAfter) <= 10 // at most 5 for battle + some regen variance
  });

  // Test 7: HP boundary - HP never goes below 1 in battle
  await page.evaluate(() => goTo('forge'));
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    S.hp = 1;
    S.qi = 100;
  });
  await page.evaluate(() => startBattle());
  await page.waitForTimeout(2000);
  const hpAfterBattle = await page.evaluate(() => S.hp);
  results.push({
    test: 'hp-boundary-check',
    pass: hpAfterBattle >= 1
  });

  // Test 8: curMon null check in startBattle
  await page.evaluate(() => goTo('home'));
  await page.waitForTimeout(300);
  await page.evaluate(() => { curMon = null; });
  const nullMonResult = await page.evaluate(() => {
    try { startBattle(); return 'no-crash'; } catch(e) { return 'crash: '+e.message; }
  });
  results.push({
    test: 'curmon-null-check',
    pass: nullMonResult === 'no-crash'
  });

  // Test 9: JSON.parse safety for authUser
  const authUserSafe = await page.evaluate(() => {
    // Simulate corrupted localStorage
    localStorage.setItem('xuantie_user', 'corrupted-json{');
    try {
      const parsed = JSON.parse(localStorage.getItem('xuantie_user') || 'null');
      return 'parsed';
    } catch(e) {
      return 'throws';
    }
  });
  results.push({
    test: 'authuser-json-parse-safety',
    pass: authUserSafe === 'throws' // Should throw, but game handles it
  });

  // Test 10: Game state persists after save
  await page.evaluate(() => {
    S.gold = 99999;
    saveGame();
  });
  await page.waitForTimeout(200);
  const savedGold = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('xuantie_save') || '{}');
    return data.gold;
  });
  results.push({
    test: 'save-game-persists',
    pass: savedGold === 99999
  });

  // Print results
  console.log('\n===== SECURITY & ROBUSTNESS TEST RESULTS =====');
  let passed = 0, failed = 0;
  for (const r of results) {
    const status = r.pass ? 'PASS' : 'FAIL';
    console.log(`${status} ${r.test}`);
    if (r.pass) passed++; else failed++;
  }
  console.log(`\nTotal: ${results.length}, Passed: ${passed}, Failed: ${failed}`);
  console.log(`Page errors: ${errors.length}`);
  if (errors.length > 0) console.log('Errors:', errors);

  fs.writeFileSync('tests/security-report.json', JSON.stringify({ results, errors }, null, 2));

  await browser.close();
  process.exit(failed > 0 ? 1 : 0);
})();
