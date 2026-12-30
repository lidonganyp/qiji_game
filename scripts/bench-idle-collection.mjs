import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { drop, fresh, view } from '../apps/server/src/game/idle.js';

// 离线加载实际客户端。只固定登录信息和服务端快照，图鉴事件、样式、资源和布局均由 Chromium 处理。
const client = new URL('../apps/client/', import.meta.url);
const read = file => readFileSync(new URL(file, client), 'utf8');
const origin = 'http://idle.invalid';
const styles = ['base', 'allies', 'collection', 'social', 'play']
  .map(name => `<link rel="stylesheet" href="/src/idle/${name}.css">`).join('');

// 保留优化前的点击分支。两组经过同一个事件入口，使用同一个完整页面渲染函数。
const compare = `
export function catalogAction(action, value, ctx) {
  if (window.fullPage && (action === 'tier' || action === 'entry')) {
    ctx.ui[action] = Number(value);
    ctx.render();
    return true;
  }
  return currentAction(action, value, ctx);
}`;

function snapshot() {
  const s = fresh('剑士', 0);
  let seed = 173;
  const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  while (s.bag.length < 120) s.bag.push(drop(s, 'idle', rng));
  const world = { me: 1, players: [{ id: 1, name: '图鉴测试' }], incoming: [], invites: [], guilds: [], friends: [] };
  return { s: view(s), world };
}

export async function openCatalog(page) {
  const state = snapshot();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = url.pathname.slice(1);
    if (file === 'api/idle') return route.fulfill({ json: state });
    if (file === 'idle.html') return route.fulfill({
      contentType: 'text/html; charset=utf-8', body: read(file).replace('</head>', styles + '</head>'),
    });
    if (file === 'packages/shared/src/idleCatalog.js' || /^src\/idle\/\w+\.js$/.test(file)) {
      let body = read(file.startsWith('packages/') ? '../../' + file : file).replace(/^import '.+\.css';/gm, '');
      if (file.endsWith('collection.js')) body = body.replace('export function catalogAction(', 'function currentAction(') + compare;
      if (file.endsWith('main.js')) body = body.replace('function selectItem(item){',
        'function selectItem(item){ if(window.fullPage){ui.pick=item.id;return render(true);}');
      return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body });
    }
    const path = fileURLToPath(new URL(file.startsWith('src/') ? file : 'public/' + file, client));
    return existsSync(path) ? route.fulfill({ path }) : route.abort();
  });
  await page.addInitScript(() => {
    localStorage.setItem('qiji:idle:auth', JSON.stringify({ token: 'offline' }));
    localStorage.setItem('qiji:idle:sound', 'off');
  });
  await page.goto(origin + '/idle.html');
  await page.getByRole('button', { name: '背包', exact: true }).click();
  await page.getByRole('button', { name: '装备图鉴', exact: true }).click();
  await page.waitForSelector('.catalog-detail');
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready;
    const atlas = new globalThis.Image();
    atlas.src = '/assets/gear/set-1.svg';
    await atlas.decode();
  });
  return state;
}

// 每次点击后强制布局，包含事件处理、生成 HTML、解析 DOM、计算样式和布局，不含 GPU 绘制。
function sample({ action, full, verify }) {
  globalThis.fullPage = full;
  const scene = globalThis.document.querySelector('#scene');
  if (action==='bag' || action==='forge') {
    const steps=verify?10:48, frames=[];
    const start=performance.now();
    for(let i=0;i<steps;i++){
      const button=scene.querySelectorAll('.gridbtn')[i%10];
      const key=button.dataset.value;
      button.click();
      const selected=scene.querySelector('.selected');
      if(!selected.offsetHeight || selected.dataset.value!==key)throw new Error('背包选择未生效');
      if(verify)frames.push(scene.innerHTML);
    }
    return verify?frames:(performance.now()-start)/steps;
  }
  const pick = (name, index) => scene.querySelector('[data-action="' + name + '"][data-value="' + index + '"]').click();
  pick('tier', 0);
  pick('entry', 0);
  const layout = () => scene.querySelector('.catalog-detail').offsetHeight;
  const frames = [];
  const count = action === 'entry' ? 12 : 6;
  const steps = verify ? count : 48;
  const height = layout();
  const start = performance.now();
  for (let i = 1; i <= steps; i++) {
    pick(action, i % count);
    if (layout() !== height) throw new Error('图鉴面板高度变化');
    const id = (i % count) * (action === 'tier' ? 12 : 1) + 1;
    if (Number(scene.querySelector('.catalog-detail .catalog-icon').dataset.catalog) !== id) {
      throw new Error('详情未切换到编号 ' + id);
    }
    if (verify) frames.push(scene.innerHTML);
  }
  return verify ? frames : (performance.now() - start) / steps;
}

const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
async function benchmark(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(10_000);
  page.on('pageerror', error => console.error(error.message));
  page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()); });
  await openCatalog(page);
  console.log('Chromium', browser.version(), '1280×720，120 件装备。11 轮交替采样，每轮 48 次点击，中位数 ms/次。');
  for (const action of ['entry', 'tier', 'bag', 'forge']) {
    if(action==='bag')await page.getByRole('button',{name:'返回 · 装备图鉴'}).click();
    if(action==='forge')await page.getByRole('button',{name:'强化',exact:true}).click();
    const run = (full, verify = false) => page.evaluate(sample, { action, full, verify });
    const fresh=await run(true,true), partial=await run(false,true);
    for (const [step,html] of fresh.entries()) {
      if (partial[step]!==html) {
        let index=0;
        while(html[index]===partial[step][index])index++;
        assert.fail(action+' 第 '+(step+1)+' 次点击后 DOM 有差异，'+html.slice(index-35,index+50)+' / '+partial[step].slice(index-35,index+50));
      }
    }
    await run(true);
    await run(false);
    const old = [], current = [];
    for (let round = 0; round < 11; round++) {
      for (const full of round % 2 ? [true, false] : [false, true]) {
        (full ? old : current).push(await run(full));
      }
    }
    const a = median(old), b = median(current);
    console.log(({entry:'逐件查看',tier:'切换阶位',bag:'背包选装备',forge:'强化选装备'})[action], a.toFixed(3), '→', b.toFixed(3),
      'ms，耗时减少', ((1 - b / a) * 100).toFixed(1) + '%，' + (a / b).toFixed(2) + '×');
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const browser = await chromium.launch({ headless: true, channel: process.env.PW_CHANNEL || 'chromium' });
  try {
    await benchmark(browser);
  } finally {
    await browser.close();
  }
}
