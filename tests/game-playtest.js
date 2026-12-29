/**
 * 玄铁战纪 - 自动化游戏体验测试
 * 使用Playwright模拟真人操作，截图记录每一步
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// 配置
const GAME_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots');
const TIMEOUT = 10000;

// 测试结果
const results = {
  screenshots: [],
  errors: [],
  warnings: [],
  interactions: [],
  layoutIssues: [],
};

// 确保截图目录存在
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

/** 截图并记录 */
async function screenshot(page, name, description) {
  const filepath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: filepath, fullPage: false });
  results.screenshots.push({ name, description, filepath });
  console.log(`📸 截图: ${name} - ${description}`);
  return filepath;
}

/** 记录错误 */
function logError(context, error) {
  results.errors.push({ context, error: error.message || error, time: new Date().toISOString() });
  console.error(`❌ 错误 [${context}]: ${error.message || error}`);
}

/** 记录警告 */
function logWarning(context, message) {
  results.warnings.push({ context, message, time: new Date().toISOString() });
  console.warn(`⚠️ 警告 [${context}]: ${message}`);
}

/** 记录交互 */
function logInteraction(action, target, success, details) {
  results.interactions.push({ action, target, success, details, time: new Date().toISOString() });
  console.log(`${success ? '✅' : '❌'} 交互: ${action} on ${target} - ${details}`);
}

/** 记录布局问题 */
function logLayoutIssue(issue, element, expected, actual) {
  results.layoutIssues.push({ issue, element, expected, actual, time: new Date().toISOString() });
  console.log(`🔲 布局: ${issue} - ${element} (期望: ${expected}, 实际: ${actual})`);
}

/** 等待并检查元素 */
async function waitForElement(page, selector, timeout = TIMEOUT) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch (e) {
    return false;
  }
}

/** 安全点击 */
async function safeClick(page, x, y, description) {
  try {
    await page.mouse.click(x, y);
    await page.waitForTimeout(500);
    logInteraction('click', description, true, `点击坐标 (${x}, ${y})`);
    return true;
  } catch (e) {
    logInteraction('click', description, false, e.message);
    return false;
  }
}

/** 检查Canvas尺寸和布局 */
async function checkCanvasLayout(page) {
  const canvasInfo = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      width: canvas.width,
      height: canvas.height,
      displayWidth: rect.width,
      displayHeight: rect.height,
      top: rect.top,
      left: rect.left,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    };
  });

  if (canvasInfo) {
    console.log(`📐 Canvas尺寸: ${canvasInfo.width}x${canvasInfo.height}`);
    console.log(`📐 显示尺寸: ${canvasInfo.displayWidth}x${canvasInfo.displayHeight}`);
    console.log(`📐 视口: ${canvasInfo.viewportWidth}x${canvasInfo.viewportHeight}`);

    // 检查是否溢出
    if (canvasInfo.displayWidth > canvasInfo.viewportWidth) {
      logLayoutIssue('Canvas水平溢出', 'canvas', `<= ${canvasInfo.viewportWidth}px`, `${canvasInfo.displayWidth}px`);
    }
    if (canvasInfo.displayHeight > canvasInfo.viewportHeight) {
      logLayoutIssue('Canvas垂直溢出', 'canvas', `<= ${canvasInfo.viewportHeight}px`, `${canvasInfo.displayHeight}px`);
    }
  }
  return canvasInfo;
}

/** 测试登录页面 */
async function testLoginPage(page) {
  console.log('\n=== 测试登录页面 ===');
  await screenshot(page, '01-login-page', '登录页面初始状态');

  // 检查Canvas布局
  await checkCanvasLayout(page);

  // 尝试点击用户名输入框区域（假设在页面中间偏上）
  const viewport = page.viewportSize();
  const centerX = viewport.width / 2;
  const centerY = viewport.height / 2;

  // 点击可能的用户名输入框位置
  await safeClick(page, centerX, centerY - 100, '用户名输入框');
  await screenshot(page, '02-login-username-click', '点击用户名输入框后');

  // 尝试输入
  await page.keyboard.type('testuser', { delay: 50 });
  await screenshot(page, '03-login-username-input', '输入用户名后');

  // 点击密码输入框
  await safeClick(page, centerX, centerY - 30, '密码输入框');
  await page.keyboard.type('password123', { delay: 50 });
  await screenshot(page, '04-login-password-input', '输入密码后');

  // 尝试点击登录按钮
  await safeClick(page, centerX, centerY + 60, '登录按钮');
  await screenshot(page, '05-login-after-click', '点击登录按钮后');
}

/** 测试主城页面 */
async function testMainPage(page) {
  console.log('\n=== 测试主城页面 ===');
  await page.waitForTimeout(1000);
  await screenshot(page, '06-main-page', '主城页面');

  // 检查布局
  await checkCanvasLayout(page);

  const viewport = page.viewportSize();
  const centerX = viewport.width / 2;

  // 测试各个功能按钮区域
  // 假设按钮在页面下方的网格中
  const buttonAreas = [
    { x: centerX - 120, y: 700, name: '功能按钮1' },
    { x: centerX, y: 700, name: '功能按钮2' },
    { x: centerX + 120, y: 700, name: '功能按钮3' },
    { x: centerX - 120, y: 780, name: '功能按钮4' },
    { x: centerX, y: 780, name: '功能按钮5' },
    { x: centerX + 120, y: 780, name: '功能按钮6' },
  ];

  for (const btn of buttonAreas) {
    await safeClick(page, btn.x, btn.y, btn.name);
    await page.waitForTimeout(300);
  }

  await screenshot(page, '07-main-after-clicks', '点击功能按钮后');

  // 测试底部导航
  const navY = viewport.height - 50;
  const navButtons = [
    { x: viewport.width * 0.1, name: '主页Tab' },
    { x: viewport.width * 0.3, name: '熔炉Tab' },
    { x: viewport.width * 0.5, name: '装备Tab' },
    { x: viewport.width * 0.7, name: '排行Tab' },
    { x: viewport.width * 0.9, name: '日常Tab' },
  ];

  for (const nav of navButtons) {
    await safeClick(page, nav.x, navY, nav.name);
    await page.waitForTimeout(500);
    await screenshot(page, `08-nav-${nav.name}`, `点击${nav.name}后`);
  }
}

/** 测试熔炉（战斗）页面 */
async function testForgePage(page) {
  console.log('\n=== 测试熔炉页面 ===');

  // 先导航到熔炉
  const viewport = page.viewportSize();
  await safeClick(page, viewport.width * 0.3, viewport.height - 50, '熔炉Tab');
  await page.waitForTimeout(1000);
  await screenshot(page, '09-forge-page', '熔炉页面');

  // 检查布局
  await checkCanvasLayout(page);

  // 测试战斗按钮
  const centerX = viewport.width / 2;
  await safeClick(page, centerX, 900, '战斗按钮');
  await page.waitForTimeout(2000);
  await screenshot(page, '10-forge-battle', '战斗后');

  // 再次战斗
  await safeClick(page, centerX, 900, '再次战斗');
  await page.waitForTimeout(2000);
  await screenshot(page, '11-forge-battle-2', '第二次战斗后');
}

/** 测试装备页面 */
async function testEquipPage(page) {
  console.log('\n=== 测试装备页面 ===');

  const viewport = page.viewportSize();
  await safeClick(page, viewport.width * 0.5, viewport.height - 50, '装备Tab');
  await page.waitForTimeout(1000);
  await screenshot(page, '12-equip-page', '装备页面');

  // 检查布局
  await checkCanvasLayout(page);

  // 点击装备槽位
  const centerX = viewport.width / 2;
  const equipSlots = [
    { x: centerX - 80, y: 300, name: '武器槽' },
    { x: centerX + 80, y: 300, name: '铠甲槽' },
    { x: centerX - 80, y: 400, name: '头盔槽' },
    { x: centerX + 80, y: 400, name: '手套槽' },
  ];

  for (const slot of equipSlots) {
    await safeClick(page, slot.x, slot.y, slot.name);
    await page.waitForTimeout(300);
  }

  await screenshot(page, '13-equip-slots-clicked', '点击装备槽位后');
}

/** 测试排行榜页面 */
async function testLeaderboardPage(page) {
  console.log('\n=== 测试排行榜页面 ===');

  const viewport = page.viewportSize();
  await safeClick(page, viewport.width * 0.7, viewport.height - 50, '排行Tab');
  await page.waitForTimeout(1000);
  await screenshot(page, '14-leaderboard-page', '排行榜页面');

  // 检查布局
  await checkCanvasLayout(page);
}

/** 检查控制台错误 */
async function checkConsoleErrors(page) {
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', error => {
    logError('页面错误', error);
  });

  return consoleErrors;
}

/** 检查点击区域是否正确 */
async function checkClickAreas(page) {
  console.log('\n=== 检查点击区域 ===');

  const viewport = page.viewportSize();

  // 在整个页面上进行网格状点击测试
  const gridSize = 50;
  const clickResults = [];

  for (let x = 50; x < viewport.width; x += gridSize) {
    for (let y = 50; y < viewport.height; y += gridSize) {
      try {
        const result = await page.evaluate(({ x, y }) => {
          const el = document.elementFromPoint(x, y);
          return {
            x, y,
            element: el ? el.tagName : 'none',
            isCanvas: el ? el.tagName === 'CANVAS' : false,
          };
        }, { x, y });

        if (result.isCanvas) {
          clickResults.push(result);
        }
      } catch (e) {
        // 忽略
      }
    }
  }

  console.log(`📐 找到 ${clickResults.length} 个Canvas点击区域`);
  return clickResults;
}

/** 生成测试报告 */
function generateReport() {
  const report = {
    summary: {
      totalScreenshots: results.screenshots.length,
      totalErrors: results.errors.length,
      totalWarnings: results.warnings.length,
      totalInteractions: results.interactions.length,
      totalLayoutIssues: results.layoutIssues.length,
      successfulInteractions: results.interactions.filter(i => i.success).length,
      failedInteractions: results.interactions.filter(i => !i.success).length,
    },
    ...results,
  };

  const reportPath = path.join(__dirname, 'playtest-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\n📊 测试报告已保存: ${reportPath}`);

  // 打印摘要
  console.log('\n=== 测试摘要 ===');
  console.log(`📸 截图数量: ${report.summary.totalScreenshots}`);
  console.log(`❌ 错误数量: ${report.summary.totalErrors}`);
  console.log(`⚠️ 警告数量: ${report.summary.totalWarnings}`);
  console.log(`🖱️ 交互测试: ${report.summary.successfulInteractions}/${report.summary.totalInteractions} 成功`);
  console.log(`🔲 布局问题: ${report.summary.totalLayoutIssues}`);

  if (results.errors.length > 0) {
    console.log('\n=== 错误详情 ===');
    results.errors.forEach((e, i) => {
      console.log(`${i + 1}. [${e.context}] ${e.error}`);
    });
  }

  if (results.layoutIssues.length > 0) {
    console.log('\n=== 布局问题 ===');
    results.layoutIssues.forEach((issue, i) => {
      console.log(`${i + 1}. ${issue.issue}: ${issue.element} (期望: ${issue.expected}, 实际: ${issue.actual})`);
    });
  }

  return report;
}

/** 主测试流程 */
async function runPlaytest() {
  console.log('🎮 玄铁战纪 - 自动化游戏体验测试');
  console.log(`📍 目标: ${GAME_URL}`);
  console.log(`📁 截图目录: ${SCREENSHOT_DIR}\n`);

  const browser = await chromium.launch({
    headless: false, // 显示浏览器以便观察
    args: ['--window-size=750,1334'],
  });

  const context = await browser.newContext({
    viewport: { width: 750, height: 1334 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // 监听控制台错误
  const consoleErrors = await checkConsoleErrors(page);

  try {
    // 导航到游戏
    console.log('🌐 加载游戏...');
    await page.goto(GAME_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    // 测试登录页面
    await testLoginPage(page);

    // 尝试登录（点击可能的登录按钮）
    const viewport = page.viewportSize();
    await safeClick(page, viewport.width / 2, viewport.height / 2 + 60, '尝试登录');
    await page.waitForTimeout(2000);

    // 检查是否进入主城
    await screenshot(page, '15-after-login-attempt', '登录尝试后');

    // 测试主城
    await testMainPage(page);

    // 测试熔炉
    await testForgePage(page);

    // 测试装备
    await testEquipPage(page);

    // 测试排行榜
    await testLeaderboardPage(page);

    // 检查点击区域
    await checkClickAreas(page);

    // 最终截图
    await screenshot(page, '16-final-state', '最终状态');

  } catch (e) {
    logError('测试流程', e);
  } finally {
    // 生成报告
    const report = generateReport();

    // 关闭浏览器
    await browser.close();

    console.log('\n✅ 测试完成！');
    return report;
  }
}

// 运行测试
if (require.main === module) {
  runPlaytest().catch(console.error);
}

module.exports = { runPlaytest };
