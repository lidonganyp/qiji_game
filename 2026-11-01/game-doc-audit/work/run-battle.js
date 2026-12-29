// 一次性：登录 -> 熔炉 -> 战斗，观察战斗/掉落表现
const { chromium } = require('playwright');
const path = require('path');

const SCREEN_W = 750;
const SCREEN_H = 1334;

async function clickLogical(page, lx, ly, wait = 800) {
  const box = await page.locator('canvas').boundingBox();
  await page.mouse.click(box.x + (lx / SCREEN_W) * box.width, box.y + (ly / SCREEN_H) * box.height);
  await page.waitForTimeout(wait);
}

(async () => {
  const dir = __dirname;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1400 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  await page.goto('http://localhost:8080/', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(5000);
  await clickLogical(page, 375, 395);
  await page.keyboard.type('demo672202', { delay: 50 });
  await clickLogical(page, 375, 495);
  await page.keyboard.type('Demo12345', { delay: 50 });
  await clickLogical(page, 360, 650, 5000);

  await clickLogical(page, 212, 1289, 3000); // 熔炉
  await clickLogical(page, 286, 718, 1200); // 战斗
  await page.screenshot({ path: path.join(dir, 'battle-01.png') });
  await page.waitForTimeout(12000);
  await page.screenshot({ path: path.join(dir, 'battle-02.png') });

  console.log(JSON.stringify({ errors: errors.slice(0, 20) }, null, 2));
  await browser.close();
})();
