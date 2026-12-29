// @ts-check
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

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
    errors.push(err.message + '\n' + (err.stack || ''));
  });
  page.on('requestfailed', (req) => {
    failedRequests.push({ url: req.url(), failure: req.failure()?.errorText });
  });

  const SCREENSHOT_DIR = 'tests/screenshots/audit';
  if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  console.log('=== 加载首页 ===');
  await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // 进入单机模式
  console.log('=== 进入单机模式 ===');
  await page.click('button:has-text("单机模式")');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/01-home.png` });

  // 检查主页所有按钮
  const homeButtons = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button, [onclick]'));
    return btns.filter(b => b.offsetParent !== null).map(b => {
      const r = b.getBoundingClientRect();
      return {
        tag: b.tagName,
        text: (b.innerText || b.textContent || '').trim().slice(0, 40),
        onclick: b.getAttribute('onclick') || '',
        x: Math.round(r.x), y: Math.round(r.y),
        w: Math.round(r.width), h: Math.round(r.height),
      };
    });
  });
  console.log(`\n主页可见按钮: ${homeButtons.length}`);
  homeButtons.forEach((b, i) => {
    console.log(`  [${i}] ${b.tag} "${b.text}" @ (${b.x},${b.y}) ${b.w}x${b.h} onclick="${b.onclick}"`);
  });

  // 测试每个场景，收集按钮信息和截图
  const scenes = [
    { id: 'home', name: '主页' },
    { id: 'forge', name: '熔炉' },
    { id: 'equipment', name: '装备' },
    { id: 'inventory', name: '背包' },
    { id: 'refine', name: '淬炼' },
    { id: 'skills', name: '技能' },
    { id: 'daily', name: '每日任务' },
    { id: 'boss', name: '世界BOSS' },
    { id: 'dungeon', name: '副本' },
    { id: 'shop', name: '商城' },
    { id: 'class', name: '职业' },
    { id: 'element', name: '元素' },
    { id: 'pet', name: '宠物' },
    { id: 'wing', name: '翅膀' },
    { id: 'mount', name: '坐骑' },
    { id: 'rebirth', name: '转生' },
    { id: 'achievement', name: '成就' },
    { id: 'build', name: '流派' },
  ];

  const sceneReports = {};

  for (const scene of scenes) {
    console.log(`\n=== 测试场景: ${scene.name} (${scene.id}) ===`);
    try {
      await page.evaluate((s) => { if (typeof window.goTo === 'function') window.goTo(s); }, scene.id);
      await page.waitForTimeout(500);

      // 收集场景信息
      const info = await page.evaluate(() => {
        const topBar = document.querySelector('.top-bar h1');
        const content = document.querySelector('.content');
        const navItems = Array.from(document.querySelectorAll('.nav-item'));
        const buttons = Array.from(document.querySelectorAll('button, [onclick]'));
        const visibleButtons = buttons.filter(b => b.offsetParent !== null);

        // 检查内容溢出
        const app = document.getElementById('app');
        const contentRect = content ? content.getBoundingClientRect() : null;
        const appRect = app ? app.getBoundingClientRect() : null;

        // 检查所有可见文本元素是否有被裁剪
        const allTextElements = Array.from(document.querySelectorAll('div, span, p, h1, h2'));
        const clippedTexts = [];
        allTextElements.forEach(el => {
          if (el.offsetParent === null) return;
          if (el.children.length > 0) return; // 只检查叶子节点
          const text = (el.innerText || '').trim();
          if (!text) return;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          // 检查是否被父元素裁剪
          const parent = el.parentElement;
          if (parent) {
            const pr = parent.getBoundingClientRect();
            if (r.right > pr.right + 2 || r.bottom > pr.bottom + 2 ||
                r.left < pr.left - 2 || r.top < pr.top - 2) {
              if (Math.abs(r.right - pr.right) > 5 || Math.abs(r.bottom - pr.bottom) > 5) {
                clippedTexts.push({
                  text: text.slice(0, 30),
                  rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
                  parentRect: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height) },
                });
              }
            }
          }
        });

        return {
          title: topBar ? topBar.innerText : '(无标题)',
          contentLength: content ? content.innerText.length : 0,
          navItems: navItems.map(n => ({ text: n.innerText.trim(), active: n.classList.contains('active') })),
          buttons: visibleButtons.map(b => {
            const r = b.getBoundingClientRect();
            return {
              tag: b.tagName,
              text: (b.innerText || b.textContent || '').trim().slice(0, 40),
              onclick: b.getAttribute('onclick') || '',
              x: Math.round(r.x), y: Math.round(r.y),
              w: Math.round(r.width), h: Math.round(r.height),
            };
          }),
          contentScrollable: content ? content.scrollHeight > content.clientHeight : false,
          contentScrollHeight: content ? content.scrollHeight : 0,
          contentClientHeight: content ? content.clientHeight : 0,
          clippedTexts: clippedTexts.slice(0, 5),
        };
      });

      sceneReports[scene.id] = info;
      console.log(`  标题: ${info.title}`);
      console.log(`  内容长度: ${info.contentLength}`);
      console.log(`  导航项: ${info.navItems.map(n => `${n.text}${n.active?'(active)':''}`).join(', ')}`);
      console.log(`  可见按钮: ${info.buttons.length}`);
      console.log(`  滚动: ${info.contentScrollable ? `是 (${info.contentScrollHeight}/${info.contentClientHeight})` : '否'}`);
      if (info.clippedTexts.length > 0) {
        console.log(`  ⚠️ 检测到可能被裁剪的文本 (${info.clippedTexts.length}):`);
        info.clippedTexts.forEach(ct => {
          console.log(`    "${ct.text}" rect=${JSON.stringify(ct.rect)} parent=${JSON.stringify(ct.parentRect)}`);
        });
      }

      // 检查按钮重叠
      for (let i = 0; i < info.buttons.length; i++) {
        for (let j = i + 1; j < info.buttons.length; j++) {
          const a = info.buttons[i];
          const b = info.buttons[j];
          // 计算重叠面积
          const overlapX = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
          const overlapY = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
          const overlapArea = overlapX * overlapY;
          const minArea = Math.min(a.w * a.h, b.w * b.h);
          if (overlapArea > 0 && overlapArea / minArea > 0.3) {
            console.log(`  ⚠️ 按钮重叠: "${a.text}" (${a.x},${a.y},${a.w}x${a.h}) 与 "${b.text}" (${b.x},${b.y},${b.w}x${b.h}) 重叠${Math.round(overlapArea/minArea*100)}%`);
          }
        }
      }

      await page.screenshot({ path: `${SCREENSHOT_DIR}/scene-${scene.id}.png` });
    } catch (e) {
      console.log(`  ❌ 场景测试错误: ${e.message}`);
    }
  }

  // 测试战斗流程
  console.log('\n=== 测试战斗流程 ===');
  await page.evaluate(() => { if (typeof window.goTo === 'function') window.goTo('forge'); });
  await page.waitForTimeout(500);

  // 点击开始战斗
  const battleBtn = await page.locator('button:has-text("开始战斗")').first();
  if (await battleBtn.count() > 0) {
    await battleBtn.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/battle-result.png` });
    console.log('战斗结果截图已保存');

    // 检查战斗结果页面
    const battleInfo = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.card'));
      return cards.map(c => c.innerText.slice(0, 100));
    });
    console.log('战斗结果卡片:', battleInfo);
  } else {
    console.log('⚠️ 未找到开始战斗按钮');
  }

  // 测试装备流程
  console.log('\n=== 测试装备流程 ===');
  await page.evaluate(() => { if (typeof window.goTo === 'function') window.goTo('inventory'); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/inventory.png` });

  // 测试自动战斗
  console.log('\n=== 测试自动战斗 ===');
  await page.evaluate(() => { if (typeof window.goTo === 'function') window.goTo('forge'); });
  await page.waitForTimeout(500);
  const autoBtn = await page.locator('button:has-text("自动打怪")').first();
  if (await autoBtn.count() > 0) {
    await autoBtn.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/auto-battle.png` });
    // 停止自动战斗
    const stopBtn = await page.locator('button:has-text("停止自动")').first();
    if (await stopBtn.count() > 0) {
      await stopBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/auto-battle-summary.png` });
    }
  }

  console.log(`\n=== 控制台消息 (${consoleMessages.length}) ===`);
  consoleMessages.forEach(m => console.log(`[${m.type}] ${m.text}`));

  console.log(`\n=== 页面错误 (${errors.length}) ===`);
  errors.forEach(e => console.log(`ERROR: ${e}`));

  console.log(`\n=== 失败请求 (${failedRequests.length}) ===`);
  failedRequests.forEach(r => console.log(`FAIL: ${r.url} - ${r.failure}`));

  // 保存详细报告
  fs.writeFileSync('tests/audit-report.json', JSON.stringify({
    sceneReports,
    consoleMessages,
    errors,
    failedRequests,
  }, null, 2));

  console.log('\n=== 详细报告已保存到 tests/audit-report.json ===');

  await browser.close();
})();
