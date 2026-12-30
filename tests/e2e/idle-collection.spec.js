const { test, expect } = require('@playwright/test');

// 与基准共用离线快照。无需启动游戏服务，也不会写入玩家数据库。
if (process.env.PW_CHANNEL) test.use({ channel: process.env.PW_CHANNEL });
const button = (page, name) => page.getByRole('button', { name, exact: true });

test('图鉴 · 切换物品和阶位保留网格节点，内容与整页重建逐项相同', async ({ page }) => {
  const { openCatalog } = await import('../../scripts/bench-idle-collection.mjs');
  await openCatalog(page);
  const grid = page.locator('.catalog-grid');
  const original = await grid.evaluateHandle(root => [...root.querySelectorAll('button,.catalog-icon')]);
  await button(page, '神话').click();
  await button(page, '森语·月桂法杖').click();
  await expect(page.locator('.catalog-detail h2')).toHaveText('森语·月桂法杖');
  await expect(grid.locator('.chosen .catalog-icon')).toHaveAttribute('data-catalog', '70');
  await button(page, '精制').click();
  await expect(page.locator('.catalog-detail h2')).toHaveText('森语·苔痕法杖');
  expect(await original.evaluate(nodes => nodes.length === 26 && nodes.every(node => node.isConnected))).toBe(true);
  await original.dispose();
  const panel = page.locator('.codex');
  const partial = await panel.innerHTML();
  // 跨区会重新生成完整面板，往返后保留原阶位和部位。
  await button(page, '下个区域').click();
  await expect(page.locator('.catalog-detail h2')).toHaveText('霜星·冰花法杖');
  await button(page, '上个区域').click();
  expect(await panel.innerHTML()).toBe(partial);
});

test('图鉴 · 同步背包变化后，换阶和点选不得复用旧的持有标记', async ({ page }) => {
  const { openCatalog } = await import('../../scripts/bench-idle-collection.mjs');
  const snapshot = await openCatalog(page);
  const marks = page.locator('.catalog-grid em');
  await expect(marks.first()).toHaveText('已得');
  // 下一次同步用只含初始装备的存档，模拟另一个窗口清理背包。
  snapshot.s.bag = snapshot.s.bag.filter(item => !item.catalogId);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(marks).toHaveCount(0);
  await button(page, '精制').click();
  await expect(marks).toHaveCount(0);
  await button(page, '初铸').click();
  await button(page, '森语·晨露圣剑').click();
  await expect(marks).toHaveCount(0);
  await expect(button(page, '查看掉落区域')).toBeVisible();
});

test('满包点选和换强化模式保留图标，选中与操作对象始终一致', async ({ page }) => {
  const { openCatalog } = await import('../../scripts/bench-idle-collection.mjs');
  await openCatalog(page);
  await button(page,'返回 · 装备图鉴').click();
  async function verify(detail) {
    const grid=page.locator('.gridbtn');
    await expect(grid).toHaveCount(120);
    const saved=await grid.first().elementHandle();
    for(const k of [1,3,5,0]){
      const target=grid.nth(k);
      const id=await target.getAttribute('data-value');
      const label=await target.getAttribute('aria-label');
      await target.click();
      await expect(page.locator('.gridbtn.selected')).toHaveAttribute('data-value',id);
      await expect(page.locator(detail)).toContainText(label);
      await expect(page.locator('.inspect [data-action="forge"], .upgrade [data-action="upgrade"]')).toHaveAttribute('data-value',id);
    }
    expect(await saved.evaluate(node=>node.isConnected)).toBe(true);
    await saved.dispose();
  }
  await verify('.inspect h3');
  await button(page,'强化').click();
  await verify('.forge-stage h2');
  const id=await page.locator('.gridbtn.selected').getAttribute('data-value');
  await button(page,'追加').click();
  await expect(page.locator('[data-action="add"]')).toHaveAttribute('data-value',id);
  await button(page,'镶嵌').click();
  await expect(page.locator('[data-action="gem"]')).toHaveAttribute('data-value',id);
});


test('500 格背包可滚到末格，装备详情与末格一致',async({page})=>{
  const { openCatalog } = await import('../../scripts/bench-idle-collection.mjs');
  const state=await openCatalog(page);
  const s=state.s;
  for(let n=s.bag.length;n<500;n++)s.bag.push({...s.bag[n%120],id:'slot-'+n});
  s.bagUsed=s.bagMax=500;
  s.expansion=null;
  await page.reload();
  await button(page,'背包').click();
  const cells=page.locator('.gridbtn');
  await expect(cells).toHaveCount(500);
  const id=await cells.last().getAttribute('data-value');
  await cells.last().click();
  await expect(page.locator('.inspect [data-action=forge]')).toHaveAttribute('data-value',id);
  await button(page,'扩容').click();
  await expect(page.getByRole('dialog')).toContainText('已达上限');
  await expect(page.locator('[data-action=expand]')).toHaveCount(0);
});

test('七件分层同步到榜单和对战画面，首饰不生成外观，三个职业均可渲染',async({page})=>{
  const {openCatalog}=await import('../../scripts/bench-idle-collection.mjs');
  const state=await openCatalog(page);
  const {fresh,view,act,drop}=await import('../../apps/server/src/game/idle.js');
  const roles=['剑士','魔法师','弓箭手'].map((job,n)=>{
    const s=fresh(job);
    s.map=n?6:0;
    for(const k of [1,3,4,5,6,7]){
      const rolls=[0,(k+.5)/11,.95];
      s.bag.push(drop(s,'boss',()=>rolls.shift()??.8));
    }
    for(const i of s.bag.filter((_,k)=>k!==3)){
      i.add=4;i.lv=11;
      act(s,{type:'equip',id:i.id});
    }
    const stats=view(s);
    return {id:n+1,job,name:'星辉'+job,equipment:stats.bag.filter(x=>x.owner===0),level:1,power:stats.power,wins:1};
  });
  state.world.players=roles;
  await page.reload();
  await button(page,'战力榜').click();
  for(const p of roles){
    await page.locator('[data-action=soc-rank][data-value="'+p.id+'"]').click();
    const art=page.locator('.mannequin');
    await expect(art).toHaveAttribute('aria-label',p.job+'换装立绘');
    await expect(art.locator('.part.brilliant[data-add="4"]')).toHaveCount(7);
    await expect(art.locator('[data-part=裤子]')).toHaveCount(1);
    await expect(art.locator('[data-part=戒指],[data-part=项链]')).toHaveCount(0);
    const files=await art.locator('image').evaluateAll(nodes=>Array.from(new Set(nodes.map(n=>n.getAttribute('href')))));
    expect(files).toContain('/assets/wardrobe/'+(p.id===1?'royal':'abyss')+'.webp');
    await page.evaluate(async urls=>Promise.all(urls.map(url=>{const i=new Image();i.src=url;return i.decode();})),files);
  }
  await button(page,'前往竞技场').click();
  await expect(page.locator('.versus .part')).toHaveCount(14);
  await expect(page.locator('.versus .mannequin')).toHaveCount(2);
});

test('满级宠物消耗升品石并从二品一级继续喂养，战力不回退',async({page})=>{
  const {openCatalog}=await import('../../scripts/bench-idle-collection.mjs');
  const {fresh,view,act}=await import('../../apps/server/src/game/idle.js');
  const state=await openCatalog(page);
  const s=fresh('弓箭手');
  s.pets[0].lv=100;
  const initial=view(s).power;
  await page.route('**/api/idle',route=>{
    const a=route.request().postDataJSON();
    if(a.type!=='sync')act(s,a);
    return route.fulfill({json:{...state,s:view(s)}});
  });
  await page.reload();
  await button(page,'宠物').click();
  const first=page.locator('.familiar').first();
  await expect(first).toContainText('1品 Lv.100');
  await button(first,'升品 · 1 升品石').click();
  await expect(first).toContainText('2品 Lv.1');
  await expect(page.locator('.map-guide')).toContainText('升品石 0');
  expect(view(s).power).toBeGreaterThan(initial);
  await button(first,'喂养 · 2 宠粮').click();
  await expect(first).toContainText('2品 Lv.2');
});
