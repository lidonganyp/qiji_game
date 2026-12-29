/**
 * 玄铁战纪 - Canvas交互深度测试
 * 专门测试PixiJS Canvas的点击区域、布局、交互响应
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const GAME_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.join(__dirname, 'test-screenshots');
const REPORT_FILE = path.join(__dirname, 'interaction-test-report.md');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const issues = [];
const screenshots = [];
let testCount = 0;

function addIssue(severity, category, description, details = '') {
  issues.push({ severity, category, description, details, time: new Date().toISOString() });
  const icon = severity === 'CRITICAL' ? '🔴' : severity === 'HIGH' ? '🟠' : severity === 'MEDIUM' ? '🟡' : '🟢';
  console.log(`${icon} [${severity}] ${category}: ${description}`);
}

async function takeScreenshot(page, name, desc) {
  const filepath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: filepath });
  screenshots.push({ name, desc, filepath });
  console.log(`📸 ${desc}`);
}

/** 测试Canvas渲染状态 */
async function testCanvasRendering(page) {
  console.log('\n🎨 测试Canvas渲染状态...');

  const canvasState = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return { exists: false };

    const ctx = canvas.getContext('2d') || canvas.getContext('webgl') || canvas.getContext('webgl2');
    const rect = canvas.getBoundingClientRect();

    return {
      exists: true,
      width: canvas.width,
      height: canvas.height,
      displayWidth: rect.width,
      displayHeight: rect.height,
      hasContext: !!ctx,
      isVisible: rect.width > 0 && rect.height > 0,
      position: { top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom },
    };
  });

  if (!canvasState.exists) {
    addIssue('CRITICAL', '渲染', 'Canvas元素不存在');
    return;
  }

  console.log(`📐 Canvas: ${canvasState.width}x${canvasState.height}`);
  console.log(`📐 显示: ${canvasState.displayWidth}x${canvasState.displayHeight}`);
  console.log(`📍 位置: top=${canvasState.position.top}, left=${canvasState.position.left}`);

  if (!canvasState.isVisible) {
    addIssue('CRITICAL', '渲染', 'Canvas不可见');
  }

  if (canvasState.displayWidth > 750) {
    addIssue('HIGH', '布局', `Canvas显示宽度过大: ${canvasState.displayWidth}px`, '应限制在750px以内');
  }

  return canvasState;
}

/** 测试点击区域映射 */
async function testClickMapping(page) {
  console.log('\n🖱️ 测试点击区域映射...');

  const viewport = page.viewportSize();
  const mappingResults = [];

  // 在Canvas上进行网格点击测试
  const step = 30;
  for (let x = 0; x < viewport.width; x += step) {
    for (let y = 0; y < viewport.height; y += step) {
      const result = await page.evaluate(({ x, y }) => {
        const elements = document.elementsFromPoint(x, y);
        return {
          x, y,
          elements: elements.map(el => ({
            tag: el.tagName,
            id: el.id,
            class: el.className,
            isCanvas: el.tagName === 'CANVAS',
          })),
        };
      }, { x, y });

      if (result.elements.some(e => e.isCanvas)) {
        mappingResults.push(result);
      }
    }
  }

  console.log(`📊 测试了 ${Math.floor(viewport.width / step) * Math.floor(viewport.height / step)} 个点`);
  console.log(`🎯 Canvas响应点: ${mappingResults.length}`);

  return mappingResults;
}

/** 测试按钮响应 */
async function testButtonResponses(page) {
  console.log('\n🔘 测试按钮响应...');

  const viewport = page.viewportSize();
  const centerX = viewport.width / 2;

  // 定义可能的按钮位置
  const buttonPositions = [
    // 登录页面按钮
    { x: centerX, y: 400, name: '用户名输入框', page: 'login' },
    { x: centerX, y: 470, name: '密码输入框', page: 'login' },
    { x: centerX - 80, y: 550, name: '登录按钮', page: 'login' },
    { x: centerX + 80, y: 550, name: '注册按钮', page: 'login' },

    // 主城页面按钮
    { x: centerX - 120, y: 700, name: '功能按钮-左1', page: 'main' },
    { x: centerX, y: 700, name: '功能按钮-中', page: 'main' },
    { x: centerX + 120, y: 700, name: '功能按钮-右1', page: 'main' },
    { x: centerX - 120, y: 780, name: '功能按钮-左2', page: 'main' },
    { x: centerX, y: 780, name: '功能按钮-中2', page: 'main' },
    { x: centerX + 120, y: 780, name: '功能按钮-右2', page: 'main' },

    // 底部导航
    { x: viewport.width * 0.1, y: viewport.height - 50, name: '主页Tab', page: 'nav' },
    { x: viewport.width * 0.3, y: viewport.height - 50, name: '熔炉Tab', page: 'nav' },
    { x: viewport.width * 0.5, y: viewport.height - 50, name: '装备Tab', page: 'nav' },
    { x: viewport.width * 0.7, y: viewport.height - 50, name: '排行Tab', page: 'nav' },
    { x: viewport.width * 0.9, y: viewport.height - 50, name: '日常Tab', page: 'nav' },
  ];

  const results = [];

  for (const btn of buttonPositions) {
    // 记录点击前的状态
    const beforeState = await page.evaluate(() => {
      return {
        url: window.location.href,
        title: document.title,
      };
    });

    // 点击
    await page.mouse.click(btn.x, btn.y);
    await page.waitForTimeout(300);

    // 记录点击后的状态
    const afterState = await page.evaluate(() => {
      return {
        url: window.location.href,
        title: document.title,
      };
    });

    const stateChanged = beforeState.url !== afterState.url || beforeState.title !== afterState.title;

    results.push({
      ...btn,
      stateChanged,
      beforeState,
      afterState,
    });

    // 截图
    await takeScreenshot(page, `click-${btn.name}`, `点击${btn.name}`);
  }

  return results;
}

/** 测试弹出层 */
async function testPopups(page) {
  console.log('\n💬 测试弹出层...');

  const viewport = page.viewportSize();
  const centerX = viewport.width / 2;

  // 尝试触发弹出层
  const triggerPoints = [
    { x: centerX - 120, y: 700, name: '功能按钮1' },
    { x: centerX, y: 700, name: '功能按钮2' },
    { x: centerX + 120, y: 700, name: '功能按钮3' },
  ];

  for (const point of triggerPoints) {
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(500);

    // 检查是否有弹出层
    const hasPopup = await page.evaluate(() => {
      // 检查是否有新的覆盖层
      const overlays = document.querySelectorAll('[style*="position: fixed"], [style*="position: absolute"]');
      return overlays.length > 0;
    });

    if (hasPopup) {
      await takeScreenshot(page, `popup-${point.name}`, `弹出层-${point.name}`);

      // 检查弹出层位置
      const popupInfo = await page.evaluate(() => {
        const popups = document.querySelectorAll('[style*="position: fixed"], [style*="position: absolute"]');
        return Array.from(popups).map(p => ({
          rect: p.getBoundingClientRect(),
          visible: p.offsetParent !== null,
        }));
      });

      console.log(`📋 弹出层信息:`, popupInfo);
    }
  }
}

/** 测试滚动功能 */
async function testScrolling(page) {
  console.log('\n📜 测试滚动功能...');

  const viewport = page.viewportSize();
  const centerX = viewport.width / 2;
  const centerY = viewport.height / 2;

  // 记录初始状态
  await takeScreenshot(page, 'scroll-before', '滚动前');

  // 模拟鼠标滚轮
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(500);
  await takeScreenshot(page, 'scroll-after-wheel', '滚轮滚动后');

  // 模拟触摸拖拽
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX, centerY - 200, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await takeScreenshot(page, 'scroll-after-drag', '拖拽滚动后');
}

/** 测试键盘输入 */
async function testKeyboardInput(page) {
  console.log('\n⌨️ 测试键盘输入...');

  // 点击可能的输入区域
  const viewport = page.viewportSize();
  await page.mouse.click(viewport.width / 2, 400);
  await page.waitForTimeout(200);

  // 测试输入
  const testInput = '测试用户名';
  await page.keyboard.type(testInput, { delay: 100 });
  await takeScreenshot(page, 'keyboard-input', '键盘输入后');

  // 测试特殊键
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await takeScreenshot(page, 'keyboard-special', '特殊键后');
}

/** 测试响应式布局 */
async function testResponsiveLayout(page) {
  console.log('\n📱 测试响应式布局...');

  const viewports = [
    { width: 375, height: 667, name: 'iPhone-SE' },
    { width: 414, height: 896, name: 'iPhone-11' },
    { width: 768, height: 1024, name: 'iPad' },
    { width: 1920, height: 1080, name: 'Desktop' },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(500);
    await takeScreenshot(page, `responsive-${vp.name}`, `响应式-${vp.name}`);

    // 检查Canvas是否正确缩放
    const canvasState = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      return {
        displayWidth: rect.width,
        displayHeight: rect.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
    });

    if (canvasState) {
      if (canvasState.displayWidth > canvasState.viewportWidth) {
        addIssue('HIGH', '响应式', `${vp.name}: Canvas水平溢出`, `${canvasState.displayWidth} > ${canvasState.viewportWidth}`);
      }
    }
  }
}

/** 测试性能 */
async function testPerformance(page) {
  console.log('\n⚡ 测试性能...');

  const metrics = await page.evaluate(() => {
    const perf = performance.getEntriesByType('navigation')[0];
    return {
      domContentLoaded: perf.domContentLoadedEventEnd - perf.domContentLoadedEventStart,
      loadEvent: perf.loadEventEnd - perf.loadEventStart,
      domInteractive: perf.domInteractive - perf.startTime,
    };
  });

  console.log(`⏱️ DOM交互: ${metrics.domInteractive}ms`);
  console.log(`⏱️ DOM加载: ${metrics.domContentLoaded}ms`);
  console.log(`⏱️ 完整加载: ${metrics.loadEvent}ms`);

  if (metrics.domInteractive > 3000) {
    addIssue('MEDIUM', '性能', `DOM交互时间过长: ${metrics.domInteractive}ms`);
  }
}

/** 生成Markdown报告 */
function generateMarkdownReport() {
  let md = `# 玄铁战纪 - 游戏体验测试报告\n\n`;
  md += `测试时间: ${new Date().toLocaleString('zh-CN')}\n\n`;

  md += `## 测试摘要\n\n`;
  md += `| 指标 | 数值 |\n`;
  md += `|------|------|\n`;
  md += `| 截图数量 | ${screenshots.length} |\n`;
  md += `| 发现问题 | ${issues.length} |\n`;
  md += `| CRITICAL | ${issues.filter(i => i.severity === 'CRITICAL').length} |\n`;
  md += `| HIGH | ${issues.filter(i => i.severity === 'HIGH').length} |\n`;
  md += `| MEDIUM | ${issues.filter(i => i.severity === 'MEDIUM').length} |\n`;
  md += `| LOW | ${issues.filter(i => i.severity === 'LOW').length} |\n\n`;

  if (issues.length > 0) {
    md += `## 发现的问题\n\n`;
    issues.forEach((issue, i) => {
      const icon = issue.severity === 'CRITICAL' ? '🔴' : issue.severity === 'HIGH' ? '🟠' : issue.severity === 'MEDIUM' ? '🟡' : '🟢';
      md += `### ${i + 1}. ${icon} [${issue.severity}] ${issue.category}\n\n`;
      md += `**问题描述:** ${issue.description}\n\n`;
      if (issue.details) {
        md += `**详细信息:** ${issue.details}\n\n`;
      }
    });
  }

  md += `## 截图列表\n\n`;
  screenshots.forEach((ss, i) => {
    md += `${i + 1}. **${ss.desc}** - \`${ss.name}.png\`\n`;
  });

  md += `\n## 测试环境\n\n`;
  md += `- 游戏地址: ${GAME_URL}\n`;
  md += `- 测试工具: Playwright (Chromium)\n`;
  md += `- 测试视口: 750x1334 (移动端)\n`;

  fs.writeFileSync(REPORT_FILE, md);
  console.log(`\n📄 Markdown报告已生成: ${REPORT_FILE}`);
}

/** 主测试流程 */
async function runTest() {
  console.log('🎮 玄铁战纪 - Canvas交互深度测试');
  console.log('=' .repeat(50));

  const browser = await chromium.launch({
    headless: false,
    args: ['--window-size=750,1334'],
  });

  const context = await browser.newContext({
    viewport: { width: 750, height: 1334 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // 监听错误
  page.on('pageerror', error => addIssue('CRITICAL', 'JS错误', error.message));
  page.on('console', msg => {
    if (msg.type() === 'error') {
      addIssue('HIGH', '控制台错误', msg.text());
    }
  });

  try {
    // 加载游戏
    console.log('\n🌐 加载游戏...');
    await page.goto(GAME_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, '00-initial-load', '初始加载');

    // 测试Canvas渲染
    await testCanvasRendering(page);

    // 测试响应式布局
    await testResponsiveLayout(page);

    // 重置为标准视口
    await page.setViewportSize({ width: 750, height: 1334 });
    await page.waitForTimeout(500);

    // 测试点击映射
    await testClickMapping(page);

    // 测试按钮响应
    await testButtonResponses(page);

    // 测试弹出层
    await testPopups(page);

    // 测试滚动
    await testScrolling(page);

    // 测试键盘输入
    await testKeyboardInput(page);

    // 测试性能
    await testPerformance(page);

    // 最终截图
    await takeScreenshot(page, '99-final', '最终状态');

  } catch (e) {
    addIssue('CRITICAL', '测试错误', e.message);
  } finally {
    await browser.close();

    // 生成报告
    generateMarkdownReport();

    // 打印摘要
    console.log('\n' + '='.repeat(50));
    console.log('📊 测试完成！');
    console.log(`📸 截图: ${screenshots.length}`);
    console.log(`❌ 问题: ${issues.length}`);
    console.log(`📁 截图目录: ${SCREENSHOT_DIR}`);
    console.log(`📄 报告文件: ${REPORT_FILE}`);
  }
}

runTest().catch(console.error);
