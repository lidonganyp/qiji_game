const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');
const button = (page,name) => page.getByRole('button',{name,exact:true});
async function enter(page,job='剑士'){
  await page.goto('/idle.html');
  await button(page,job).click();
  await page.getByLabel('角色名').fill('启程'+randomUUID().slice(0,7));
  await button(page,'以'+job+'启程').click();
  await expect(page.locator('.dock')).toBeVisible();
}
test('批量买宠粮、宠物快捷购买与商城库存互通',async({page})=>{
  await enter(page,'弓箭手');
  await button(page,'商店').click();
  await expect(page.locator('.product')).toHaveCount(6);
  await button(page,'宠粮金币购买').click();
  await button(page,'＋').click();
  await expect(page.getByRole('dialog')).toContainText('40,000');
  await button(page,'确认购买').click();
  await expect(page.locator('.product').first()).toContainText('持有 218');
  await button(page,'返回 · 系统商店').click();
  await button(page,'宠物').click();
  await button(page,'钻石买宠粮').click();
  await button(page,'确认购买').click();
  await expect(page.locator('.map-guide')).toContainText('宠粮 318');
  await expect(page.locator('.wallet')).toContainText('350');
  await page.reload();
  await button(page,'商店').click();
  await expect(page.locator('.product').first()).toContainText('持有 318');
});

test('购买普通、材料与首领次数并核对钻石扣款',async({page})=>{
  await enter(page);
  const buy=async price=>{
    await button(page,'购买次数').click();
    await expect(page.getByRole('dialog')).toContainText('消耗流通钻石'+price);
    await button(page,'确认购买').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await button(page,'副本试炼').click();
  await buy(20);
  await expect(page.locator('.trial')).toContainText('余 4 次');
  await button(page,'材料深渊').click();
  await buy(20);
  await expect(page.locator('.trial')).toContainText('余 3 次');
  await button(page,'返回 · 副本试炼').click();
  await page.getByRole('button',{name:/^挑战首领/}).click();
  await buy(30);
  await expect(page.locator('.soc-dragon b')).toHaveText('4 次');
  await page.reload();
  await expect(page.locator('.wallet')).toContainText('290');
});

test('三个职业持械与徒手的动作帧和翅膀同步，关闭动态光效也跟随',async({page})=>{
  const {openCatalog}=await import('../../scripts/bench-idle-collection.mjs');
  const {fresh,act,view}=await import('../../apps/server/src/game/idle.js');
  const state=await openCatalog(page);
  for(const job of ['剑士','弓箭手','魔法师']){
    const s=fresh(job);
    act(s,{type:'equip',id:s.bag[1].id});
    for(const armed of [false,true]){
      if(armed)act(s,{type:'equip',id:s.bag[0].id});
      state.s=view(s);
      await page.reload();
      const fighter=page.locator('.fighter');
      await expect(fighter).toBeVisible();
      const frames=await fighter.evaluate(el=>{
        const p=el.querySelector('.party-sheet,.empty-sheet');
        const wing=el.querySelector('.plumes');
        return [false,true].flatMap(dim=>{
          el.closest('.battlefield').classList.toggle('dim',dim);
          return [50,600,1150,1800].map(time=>{
            for(const node of [p,wing])for(const anim of node.getAnimations()){
              anim.pause();anim.currentTime=time;
            }
            // Chromium 在关键帧边界可能把同一原点序列化成 0px、0% 或两个分量。
            const pos=getComputedStyle(p);
            const [x,y='0']=getComputedStyle(wing).translate.split(' ');
            return [parseFloat(pos.backgroundPositionX)+' '+pos.backgroundPositionY,[parseFloat(x),parseFloat(y)]];
          });
        });
      });
      for(const seq of [frames.slice(0,4),frames.slice(4)]){
        expect(seq[0]).toEqual(seq[3]);
        expect(new Set(seq.map(v=>v[0])).size).toBe(3);
        expect(new Set(seq.map(v=>v[1].join())).size).toBe(3);
        if(job==='弓箭手')expect(seq.every(v=>v[0].endsWith(armed?' 0%':' 100%'))).toBeTruthy();
      }
    }
  }
});
