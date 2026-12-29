// 一次性：登录已有账号，遍历底部导航场景并截图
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
  const failed = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });

  await page.goto('http://localhost:8080/', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(5000);

  await clickLogical(page, 375, 395);
  await page.keyboard.type('demo672202', { delay: 50 });
  await clickLogical(page, 375, 495);
  await page.keyboard.type('Demo12345', { delay: 50 });
  await clickLogical(page, 360, 650, 5000); // 登录
  await page.screenshot({ path: path.join(dir, 'scene-00-main.png') });

  const nav = [
    { name: '01-forge', x: 212 },
    { name: '02-equip', x: 365 },
    { name: '03-rank', x: 520 },
    { name: '04-daily', x: 671 },
  ];
  for (const n of nav) {
    await clickLogical(page, n.x, 1289, 3500);
    await page.screenshot({ path: path.join(dir, `scene-${n.name}.png`) });
  }

  console.log(JSON.stringify({ errors: errors.slice(0, 20), failed: failed.slice(0, 20) }, null, 2));
  await browser.close();
})();
