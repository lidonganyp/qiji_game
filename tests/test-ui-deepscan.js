// @ts-check
const { chromium } = require('playwright');
const fs = require('fs');

const URL = 'http://localhost:36298/';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 780 } });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.click('text=单机模式');
  await page.waitForTimeout(1000);
  try {
    const tutorialBtn = await page.$('text=开始冒险');
    if (tutorialBtn) await tutorialBtn.click();
  } catch (e) {}

  const results = [];

  // Test all scenes for various UI/UX issues
  const scenes = ['home', 'forge', 'equipment', 'inventory', 'skills', 'shop', 'daily', 'refine', 'boss', 'dungeon', 'achievement', 'pet', 'wing', 'mount', 'rebirth', 'class', 'element', 'build', 'more'];

  for (const scene of scenes) {
    await page.evaluate((s) => goTo(s), scene);
    await page.waitForTimeout(300);

    // Scroll content to top first to get consistent measurements
    await page.evaluate(() => {
      const content = document.querySelector('.content');
      if (content) content.scrollTop = 0;
    });
    await page.waitForTimeout(100);

    const issues = await page.evaluate(() => {
      const issues = [];
      const content = document.querySelector('.content');
      const contentRect = content ? content.getBoundingClientRect() : null;

      // 1. Check for text overflow
      document.querySelectorAll('*').forEach(el => {
        if (el.children.length > 0) return;
        const style = window.getComputedStyle(el);
        if (style.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 30) {
          issues.push({
            type: 'text-overflow',
            text: (el.textContent || '').trim().slice(0, 40),
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
          });
        }
      });

      // 2. Check if content area overlaps with bottom-nav (real layout issue)
      const navBar = document.querySelector('.bottom-nav');
      const navRect = navBar ? navBar.getBoundingClientRect() : null;
      if (navRect && contentRect) {
        const overlap = Math.max(0, Math.min(contentRect.bottom, navRect.bottom) - Math.max(contentRect.top, navRect.top));
        if (overlap > 2) {
          issues.push({
            type: 'content-nav-overlap',
            contentBottom: Math.round(contentRect.bottom),
            navTop: Math.round(navRect.top),
            overlapPx: Math.round(overlap),
          });
        }
      }

      // 3. Check for horizontal off-screen elements
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      document.querySelectorAll('button, .card, .nav-item').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (r.right > vw + 2 || r.left < -2) {
            issues.push({
              type: 'horizontal-off-screen',
              tag: el.tagName,
              text: (el.textContent || '').trim().slice(0, 30),
              rect: { left: Math.round(r.left), right: Math.round(r.right) },
              viewport: { w: vw },
            });
          }
        }
      });

      // 4. Check for overlapping clickable elements (only visible in content viewport)
      const clickables = Array.from(document.querySelectorAll('button, [onclick]'));
      for (let i = 0; i < clickables.length; i++) {
        for (let j = i + 1; j < clickables.length; j++) {
          const a = clickables[i].getBoundingClientRect();
          const b = clickables[j].getBoundingClientRect();
          if (a.width > 0 && b.width > 0) {
            // Skip elements outside content's visible area
            if (contentRect) {
              if (a.bottom <= contentRect.top || a.top >= contentRect.bottom) continue;
              if (b.bottom <= contentRect.top || b.top >= contentRect.bottom) continue;
            }
            const overlapX = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
            const overlapY = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
            const overlapArea = overlapX * overlapY;
            const minArea = Math.min(a.width * a.height, b.width * b.height);
            if (overlapArea > minArea * 0.8 && minArea > 0) {
              issues.push({
                type: 'overlap',
                a: (clickables[i].textContent || '').trim().slice(0, 20),
                b: (clickables[j].textContent || '').trim().slice(0, 20),
                overlapPct: Math.round(overlapArea / minArea * 100),
              });
            }
          }
        }
      }

      // 5. Check for buttons without visible text
      document.querySelectorAll('button').forEach(el => {
        const text = (el.textContent || '').trim();
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && text.length === 0) {
          issues.push({ type: 'empty-button', rect: { w: Math.round(r.width), h: Math.round(r.height) } });
        }
      });

      return issues.slice(0, 10);
    });

    if (issues.length > 0) {
      results.push({ scene, issues });
    }
  }

  console.log('\n===== UI/UX DEEP SCAN RESULTS =====');
  if (results.length === 0) {
    console.log('No issues found across all scenes!');
  } else {
    results.forEach(r => {
      console.log(`\n[${r.scene}] ${r.issues.length} issue(s):`);
      r.issues.forEach(i => {
        console.log(`  - ${i.type}: ${JSON.stringify(i).slice(0, 200)}`);
      });
    });
  }

  console.log(`\nJS Errors: ${errors.length}`);
  errors.slice(0, 5).forEach(e => console.log(`  - ${e}`));

  fs.writeFileSync('tests/ui-deepscan-report.json', JSON.stringify({ results, jsErrors: errors }, null, 2));

  await browser.close();
  process.exit(results.length > 0 || errors.length > 0 ? 1 : 0);
})();
