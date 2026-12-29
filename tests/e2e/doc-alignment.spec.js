/**
 * 文档对齐回归测试
 * 对应 docs/02-角色装备与养成系统.md 中的数值与规则，直接校验 src 下的运行时逻辑。
 * 运行：npx playwright test tests/e2e/doc-alignment.spec.js
 */
const { test, expect } = require('@playwright/test');

test.describe('文档对齐 - 职业与成长', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('四职业初始生命/真气/五维与 02 §4.2 一致', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const out = {};
      ['sword', 'mage', 'archer', 'hybrid'].forEach(id => {
        const st = new GameState(new EventBus());
        st.applyClass(id);
        const s = st.snapshot();
        out[id] = { hp: s.hp, maxHp: s.maxHp, qi: s.qi, maxQi: s.maxQi, attrs: s.attrs };
      });
      return out;
    });

    // 初始生命 360/240/300/300
    expect(res.sword.maxHp).toBe(360);
    expect(res.mage.maxHp).toBe(240);
    expect(res.archer.maxHp).toBe(300);
    expect(res.hybrid.maxHp).toBe(300);
    // 初始真气 120/150/140/150
    expect(res.sword.maxQi).toBe(120);
    expect(res.mage.maxQi).toBe(150);
    expect(res.archer.maxQi).toBe(140);
    expect(res.hybrid.maxQi).toBe(150);
    // 五维：剑修 力量25 智力8 敏捷10 体力18 精神12
    expect(res.sword.attrs).toEqual({ str: 25, int: 8, agi: 10, vit: 18, spi: 12 });
    expect(res.mage.attrs).toEqual({ str: 10, int: 26, agi: 12, vit: 12, spi: 15 });
    expect(res.archer.attrs).toEqual({ str: 12, int: 10, agi: 25, vit: 15, spi: 14 });
    expect(res.hybrid.attrs).toEqual({ str: 20, int: 20, agi: 20, vit: 20, spi: 20 });
  });

  test('升级按 02 §4.3 成长表累加，经验曲线单调递增', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const st = new GameState(new EventBus());
      st.applyClass('sword');
      const before = st.snapshot();
      st.addExp(before.expNext);
      const after = st.snapshot();
      const curve = [];
      for (let lv = 1; lv <= 30; lv++) curve.push(st.calcExpNext(lv));
      let mono = true;
      for (let i = 1; i < curve.length; i++) if (curve[i] <= curve[i - 1]) mono = false;
      return { before, after, mono };
    });

    expect(res.after.level).toBe(2);
    // 生命成长 +36 / 真气成长 +10
    expect(res.after.baseMaxHp).toBe(res.before.baseMaxHp + 36);
    expect(res.after.baseMaxQi).toBe(res.before.baseMaxQi + 10);
    // 力量成长 +2.0 / 智力成长 +0.3
    expect(res.after.attrs.str).toBeCloseTo(res.before.attrs.str + 2.0, 5);
    expect(res.after.attrs.int).toBeCloseTo(res.before.attrs.int + 0.3, 5);
    // 2 级所需经验 = floor(100 × 1.15) = 115
    expect(res.after.expNext).toBe(115);
    expect(res.mono).toBe(true);
  });

  test('战力公式按 02 §24.1 计算（剑修无装备）', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const st = new GameState(new EventBus());
      st.applyClass('sword');
      return { power: st.get('power'), stats: st.getStats() };
    });

    // 物攻 floor(25×4.5)=112，魔攻 floor(8×4.5)=36，物防=魔防=18，生命 360，会心率 18%
    const st = res.stats;
    const expected = Math.floor(
      (st.atk + st.matk) * 1.2 +
      (st.def + st.mdef) * 0.8 +
      st.maxHp * 0.1 +
      (st.critRate * 100) * 100 * st.critDmgMult * 0.5 * 0.01 +
      st.elemAtk * 2.0 +
      st.elemRes * 1.0 +
      st.equipPower
    );
    expect(st.atk).toBe(112);
    expect(st.matk).toBe(36);
    expect(res.power).toBe(expected);
  });

  test('技能随熔炉层解锁，不再永久锁死', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const { SKILLS } = await import('/src/config/data.js');
      const st = new GameState(new EventBus());
      st.applyClass('sword');
      const maxLayer = Math.max(...Object.values(SKILLS).map(s => s.unlockLayer));
      for (let i = 1; i < maxLayer; i++) st.advanceForge();
      const skills = st.get('skills');
      const allUnlocked = Object.entries(SKILLS).every(([id, s]) =>
        (st.get('forgeLayer') >= s.unlockLayer) ? (skills[id] && skills[id].unlocked) : true
      );
      return { layer: st.get('forgeLayer'), skills, allUnlocked };
    });

    expect(res.layer).toBeGreaterThanOrEqual(15);
    expect(res.allUnlocked).toBe(true);
    Object.values(res.skills).forEach(s => expect(s.unlocked).toBe(true));
  });

  test('真气消耗为 3+等级×0.1，且有自然恢复', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const st = new GameState(new EventBus());
      st.applyClass('sword');
      const cost = st.getChopQiCost();
      st.update({ qi: 0 });
      const gained = st.tickNaturalQi(1);
      return { cost, gained, maxQi: st.get('maxQi') };
    });
    expect(res.cost).toBeCloseTo(3.1, 5);
    // 每秒恢复上限的 2%
    expect(res.gained).toBeCloseTo(res.maxQi * 0.02, 5);
  });
});

test.describe('文档对齐 - 掉落与淬炼', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('品质权重为白60/绿20/蓝10/紫8/橙2 且总和为1', async ({ page }) => {
    const w = await page.evaluate(async () => {
      const { LOOT } = await import('/src/config/constants.js');
      return LOOT.QUALITY_WEIGHTS;
    });
    expect(w.white).toBeCloseTo(0.60, 5);
    expect(w.green).toBeCloseTo(0.20, 5);
    expect(w.blue).toBeCloseTo(0.10, 5);
    expect(w.purple).toBeCloseTo(0.08, 5);
    expect(w.orange).toBeCloseTo(0.02, 5);
    const sum = Object.values(w).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    // 金品不可掉落
    expect(w.gold).toBeUndefined();
  });

  test('50 场紫保底 / 200 场橙保底生效', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { CombatSystem } = await import('/src/systems/CombatSystem.js');
      const cs = new CombatSystem();
      const order = ['white', 'green', 'blue', 'purple', 'orange'];
      const rollWith = (pity) => {
        for (let i = 0; i < 2000; i++) {
          const r = cs.calculateLootChance(1, 0, false, pity);
          if (r.shouldDrop) return r.quality;
        }
        return 'none';
      };
      return {
        purple: order.indexOf(rollWith(49)),
        orange: order.indexOf(rollWith(199)),
      };
    });
    // 第 50 场至少紫（index>=3），第 200 场至少橙（index>=4）
    expect(res.purple).toBeGreaterThanOrEqual(3);
    expect(res.orange).toBeGreaterThanOrEqual(4);
  });

  test('淬炼表与 02 §7.4 一致，上限 +15', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const { REFINE } = await import('/src/config/constants.js');
      return REFINE;
    });
    expect(r.MAX_LEVEL).toBe(15);
    expect(r.SUCCESS_RATES.slice(0, 6)).toEqual([100, 100, 100, 100, 100, 100]);
    expect(r.SUCCESS_RATES.slice(12)).toEqual([20, 20, 20]);
    expect(r.STONE_COSTS[14]).toBe(320);
    expect(r.GOLD_COSTS[14]).toBe(180000);
    expect(r.POWER_PCT[15]).toBe(450);
    expect(r.BLESSING_THRESHOLDS[15]).toBe(260);
  });
});

test.describe('文档对齐 - 离线收益', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('不足 5 分钟不结算，6 小时按 25% 折算，超过 8 小时封顶', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const { GameState } = await import('/src/core/GameState.js');
      const { EventBus } = await import('/src/core/EventBus.js');
      const st = new GameState(new EventBus());
      st.applyClass('sword');
      const now = Date.now();
      st.set('lastSaveTime', now - 3 * 60 * 1000);
      const short = st.getOfflineRewards(now);
      st.set('lastSaveTime', now - 6 * 3600 * 1000);
      const six = st.getOfflineRewards(now);
      st.set('lastSaveTime', now - 20 * 3600 * 1000);
      const twenty = st.getOfflineRewards(now);
      return { short, six, twenty };
    });

    expect(res.short).toBeNull();
    expect(res.six.hours).toBeCloseTo(6, 1);
    expect(res.twenty.hours).toBeCloseTo(8, 1);
    // 无在线采样时按兜底 50 金币/小时 × 6 小时 × 25% = 75
    expect(res.six.gold).toBe(75);
  });
});

test.describe('文档对齐 - 素材可加载', () => {
  test('PRELOAD_LIST 中所有资源都能从开发服务器加载', async ({ page, request }) => {
    await page.goto('/');
    const urls = await page.evaluate(async () => {
      const { PRELOAD_LIST } = await import('/src/config/assets.js');
      return PRELOAD_LIST;
    });
    expect(urls.length).toBeGreaterThan(30);

    const failures = [];
    for (const url of urls) {
      // './images/x' -> '/images/x'（相对 index.html 解析到站点根）
      const abs = url.startsWith('./') ? url.slice(1) : url;
      const resp = await request.get(abs);
      if (resp.status() !== 200) {
        failures.push(`${url} -> ${resp.status()}`);
        continue;
      }
      const ct = resp.headers()['content-type'] || '';
      if (!/image|audio|font/.test(ct)) {
        failures.push(`${url} -> content-type ${ct}`);
      }
    }
    expect(failures, `以下素材加载失败：\n${failures.join('\n')}`).toEqual([]);
  });
});
