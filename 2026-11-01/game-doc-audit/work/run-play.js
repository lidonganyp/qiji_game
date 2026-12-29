// 一次性：注册 -> 创建角色 -> 进入主界面，截取主界面与几个场景
const { chromium } = require('playwright');
const path = require('path');

const SCREEN_W = 750;
const SCREEN_H = 1334;

async function clickLogical(page, lx, ly, wait = 700) {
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

  const user = 'demo' + Date.now().toString().slice(-6);

  await clickLogical(page, 375, 395);
  await page.keyboard.type(user, { delay: 50 });
  await clickLogical(page, 375, 495);
  await page.keyboard.type('Demo12345', { delay: 50 });
  await clickLogical(page, 500, 650, 5000); // 注册
  await page.screenshot({ path: path.join(dir, 'run-01-create.png') });

  await clickLogical(page, 375, 892, 6000); // 开始冒险（逻辑坐标 860~925）
  await page.screenshot({ path: path.join(dir, 'run-02-main.png') });

  console.log(JSON.stringify({ user, errors: errors.slice(0, 20) }, null, 2));
  await browser.close();
})();
