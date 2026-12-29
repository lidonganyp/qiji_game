const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { bootToWorld, snapshot, collectErrors } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', 'client', 'src', 'assets', 'manifest.json'), 'utf8'));
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', 'client', 'public', 'assets', 'atlas', 'ui_icons.json'), 'utf8'));

function expectedSpriteStyle(frameName) {
  const rect = atlas.frames[frameName].frame;
  const scale = 2;
  return {
    backgroundPosition: `-${rect.x * scale}px -${rect.y * scale}px`,
    backgroundSize: `${atlas.meta.size.w * scale}px ${atlas.meta.size.h * scale}px`,
    width: `${rect.w * scale}px`,
    height: `${rect.h * scale}px`,
  };
}

test.describe.configure({ mode: 'serial' });

test.describe('装备素材接入：图标 / Tooltip / 地面光柱与揭示 / 纸娃娃 / 强化与套装', () => {
  test('E1. 图标帧正确：equip/{baseId} + 品质框 + 徽记 + 2 倍像素放大，空槽剪影', async ({ page }) => {
    const errors = collectErrors(page);
    await bootToWorld(page);
    await page.evaluate(() => window.__qiji.debug.grantRefineTestEquipment({ refineLevel: 9 }));
    await page.keyboard.press('i');
    await expect(page.locator('[data-testid="panel-inventory"]')).toHaveClass(/open/);
    await expect(page.locator('[data-testid="inv-item-dbg_test_weapon"]')).toBeVisible();

    const iconFrame = manifest.ui.equipment.baseIdToFrame.wpn_steel_guard_greatsword;
    const expected = expectedSpriteStyle(iconFrame);
    const info = await page.evaluate(() => {
      const cell = document.querySelector('[data-testid="inv-item-dbg_test_weapon"]');
      const pick = (sel) => {
        const el = cell.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        return {
          frame: el.dataset.frame,
          width: cs.width,
          height: cs.height,
          backgroundPosition: cs.backgroundPosition,
          backgroundSize: cs.backgroundSize,
          backgroundImage: cs.backgroundImage,
          imageRendering: cs.imageRendering,
        };
      };
      return {
        icon: pick('.item-icon'),
        qframe: pick('.item-qframe'),
        badge: pick('.badge-excellent'),
        crest: pick('.badge-set'),
        refineTag: cell.querySelector('[data-role="refine-tag"]')?.textContent?.trim(),
        wrapClass: cell.querySelector('.item-icon-wrap')?.className || '',
        particlesInGrid: document.querySelectorAll('#inv-grid .refine-particle').length,
      };
    });

    expect(info.icon.frame).toBe(iconFrame);
    expect(info.icon.width).toBe(expected.width);
    expect(info.icon.height).toBe(expected.height);
    expect(info.icon.backgroundPosition).toBe(expected.backgroundPosition);
    expect(info.icon.backgroundSize).toBe(expected.backgroundSize);
    expect(info.icon.backgroundImage).toContain('ui_icons.png');
    expect(info.icon.imageRendering).toBe('pixelated');
    expect(info.qframe.frame).toBe('qframe/purple');
    expect(info.qframe.width).toBe(expectedSpriteStyle('qframe/purple').width);
    expect(info.qframe.height).toBe(expectedSpriteStyle('qframe/purple').height);
    expect(info.badge.frame).toBe('badge/excellent');
    expect(info.badge.width).toBe('32px');
    expect(info.crest.frame).toBe('set/steel_guard');
    expect(info.refineTag).toBe('+9');
    expect(info.wrapClass).toContain('refine-blue-9');
    expect(info.particlesInGrid).toBe(0);

    await page.keyboard.press('c');
    await expect(page.locator('[data-testid="panel-character"]')).toHaveClass(/open/);
    const worn = await page.locator('[data-testid="equip-slot-weapon"] .item-icon').getAttribute('data-frame');
    expect(worn).toBe(iconFrame);
    const emptySlot = page.locator('[data-testid="equip-slot-boots"] [data-frame="slot/boots"]');
    await expect(emptySlot).toHaveCount(1);
    const emptyStyle = expectedSpriteStyle('slot/boots');
    expect(await emptySlot.evaluate(el => getComputedStyle(el).width)).toBe(emptyStyle.width);
    expect(await emptySlot.evaluate(el => getComputedStyle(el).imageRendering)).toBe('pixelated');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('E2. Tooltip 词条：卓越名称着色、服务端数值只读、普通/卓越词条分区与套装档位', async ({ page }) => {
    await bootToWorld(page);
    await page.evaluate(() => window.__qiji.debug.grantRefineTestEquipment({ refineLevel: 9 }));
    await page.keyboard.press('i');
    await page.locator('[data-testid="inv-item-dbg_test_weapon"]').hover();
    const tip = page.locator('[data-testid="item-tooltip"]');
    await expect(tip).toBeVisible();

    await expect(page.locator('[data-testid="tooltip-name"]')).toHaveText('卓越·精钢巨剑');
    expect(await page.locator('[data-testid="tooltip-name"]').evaluate(el => getComputedStyle(el).color))
      .toBe('rgb(68, 255, 136)');
    await expect(page.locator('[data-testid="tooltip-refine"]')).toHaveText('+9');
    await expect(page.locator('[data-testid="tooltip-quality"]')).toHaveText('紫品');
    // 服务端快照 power=190：UI 不按淬炼倍率重算
    await expect(page.locator('[data-testid="tooltip-power"]')).toHaveText('190');

    const normal = await page.locator('[data-testid="tooltip-affixes-normal"]').textContent();
    expect(normal).toContain('普通词条');
    expect(normal).toContain('物攻 +20');
    expect(normal).toContain('会心率 +5%');
    expect(normal).toContain('会心伤害 +10%');

    const excellent = await page.locator('[data-testid="tooltip-affixes-excellent"]').textContent();
    expect(excellent).toContain('卓越词条');
    expect(excellent).toContain('会心一击 +12%');
    expect(excellent).toContain('破甲 +18%');

    const setText = await page.locator('[data-testid="tooltip-set"]').textContent();
    expect(setText).toContain('精钢');
    expect(setText).toContain('2/6 件');
    const tiers = page.locator('[data-testid="tooltip-set-progress"] .set-tier');
    await expect(tiers).toHaveCount(3);
    expect(await tiers.nth(0).getAttribute('data-tier')).toBe('2');
    expect(await tiers.nth(0).getAttribute('data-reached')).toBe('true');
    expect(await tiers.nth(1).getAttribute('data-reached')).toBe('false');
    expect(await tiers.nth(2).getAttribute('data-reached')).toBe('false');
  });

  test('E3. 世界地面掉落 Container 光柱/光环/图标/名称 + 蓝紫横幅合并队列 + 橙/卓越揭示卡且不阻塞移动', async ({ page }) => {
    await bootToWorld(page);
    await page.waitForFunction(() => window.__qiji.getRevealState() !== null, null, { timeout: 10000 });

    const ids = await page.evaluate(() => {
      const w = window.__qiji.world;
      const make = (baseId, itemId, opts = {}) => window.__qiji.debug.makeItem(baseId, { ...opts, id: itemId });
      const loot = (id, item) => ({
        id,
        item,
        x: Math.round(w.selfSprite.x + 40),
        y: Math.round(w.selfSprite.y + 8),
        ownerId: null,
        protectUntil: 0,
        expireAt: Date.now() + 60000,
      });
      const blue = loot('e2e_loot_blue', make('wpn_bronze_valor_sword', 'e2e_item_blue'));
      const purple = loot('e2e_loot_purple', make('wpn_steel_guard_greatsword', 'e2e_item_purple'));
      // 同批触发：应合并成一条蓝/紫横幅
      window.__qiji.net.dispatch('loot:spawn', blue);
      window.__qiji.net.dispatch('loot:spawn', purple);
      return { blueId: blue.id, purpleId: purple.id };
    });

    await page.waitForFunction((id) => {
      const c = window.__qiji.world.lootSprites.get(id);
      const r = window.__qiji.getRevealState();
      return !!c && r?.lastType === 'banner' && r?.merged === 2;
    }, ids.blueId, { timeout: 4000 });

    const ground = await page.evaluate((id) => {
      const w = window.__qiji.world;
      const c = w.lootSprites.get(id);
      const list = c?.list || [];
      const byKind = (k) => list.find(ch => ch.getData && ch.getData('fxKind') === k) || null;
      const ring = byKind('ring');
      const pillar = byKind('pillar');
      const icon = byKind('icon');
      const name = byKind('name');
      return {
        isContainer: c?.type === 'Container',
        x: c?.x,
        y: c?.y,
        dataId: c?.getData('id'),
        kind: c?.getData('kind'),
        itemId: c?.getData('item')?.id,
        quality: c?.getData('quality'),
        fx: c?.getData('fx'),
        ringFrame: ring?.frame?.name,
        pillarFrame: pillar?.frame?.name,
        ringBlend: ring?.blendMode,
        pillarBlend: pillar?.blendMode,
        ringScale: ring?.scaleX,
        pillarScale: pillar?.scaleX,
        iconScale: icon?.scaleX,
        iconFrame: icon?.frame?.name,
        nameText: name?.text,
        interactive: !!(c?.input && c.input.enabled),
      };
    }, ids.blueId);

    expect(ground.isContainer).toBe(true);
    expect(ground.dataId).toBe(ids.blueId);
    expect(ground.kind).toBe('loot');
    expect(ground.itemId).toBe('e2e_item_blue');
    expect(ground.quality).toBe('blue');
    expect(ground.fx).toEqual({ ring: true, pillar: true, icon: true, name: true, scale: 2 });
    expect(ground.ringFrame).toBe(manifest.ui.fx.dropFx.blue.ringFrame);
    expect(ground.pillarFrame).toBe(manifest.ui.fx.dropFx.blue.pillarFrame);
    expect(ground.ringBlend).toBe(1); // Phaser.BlendModes.ADD
    expect(ground.pillarBlend).toBe(1);
    expect(ground.ringScale).toBe(2);
    expect(ground.pillarScale).toBe(2);
    expect(ground.iconScale).toBe(2);
    expect(ground.iconFrame).toBe('equip/wpn_bronze_valor_sword');
    expect(ground.nameText).toContain('勇者青铜剑');
    expect(ground.interactive).toBe(true);

    const reveal = await page.evaluate(() => window.__qiji.getRevealState());
    expect(reveal.lastType).toBe('banner');
    expect(reveal.merged).toBe(2);
    expect(reveal.activeObjects).toBeGreaterThan(0);
    expect(reveal.lastBanner.color).toBe(manifest.ui.fx.dropFx.purple.tint);

    // 揭示播放期间移动不被阻塞
    const before = await snapshot(page);
    await page.keyboard.down('w');
    await page.waitForTimeout(550);
    await page.keyboard.up('w');
    await page.waitForTimeout(180);
    const after = await snapshot(page);
    expect(after.self.y).toBeLessThan(before.self.y);

    // 橙/卓越揭示卡（排队播放，含卡底/金色光爆/扫光）
    await page.evaluate(() => {
      const w = window.__qiji.world;
      const item = window.__qiji.debug.makeItem('wpn_dragon_wrath_sword', {
        id: 'e2e_item_orange',
        refineLevel: 9,
        excellent: true,
      });
      window.__qiji.net.dispatch('loot:spawn', {
        id: 'e2e_loot_orange',
        item,
        x: Math.round(w.selfSprite.x + 36),
        y: Math.round(w.selfSprite.y),
        ownerId: null,
        protectUntil: 0,
        expireAt: Date.now() + 60000,
      });
    });
    await page.waitForFunction(() => {
      const r = window.__qiji.getRevealState();
      return r?.lastType === 'card' && r?.lastCard?.id === 'e2e_item_orange';
    }, null, { timeout: 6000 });
    const card = await page.evaluate(() => window.__qiji.getRevealState());
    expect(card.lastCard.hasCardFrame).toBe(true);
    expect(card.lastCard.hasBurst).toBe(true);
    expect(card.lastCard.hasSweep).toBe(true);
    expect(card.lastCard.excellent).toBe(true);
    expect(card.lastCard.quality).toBe('orange');
    expect(card.lastCard.refineLevel).toBe(9);
    expect(card.lastCard.name).toBe('卓越·龙牙剑');
  });

  test('E4. 角色面板纸娃娃：8 槽环绕、空槽剪影、已穿戴图标+品质框++N，右侧属性与套装进度', async ({ page }) => {
    await bootToWorld(page);
    await page.evaluate(() => window.__qiji.debug.grantRefineTestEquipment({ refineLevel: 9 }));
    await page.keyboard.press('c');
    await expect(page.locator('[data-testid="panel-character"]')).toHaveClass(/open/);

    await expect(page.locator('.paperdoll-grid .equip-slot')).toHaveCount(8);
    await expect(page.locator('.paperdoll-center')).toHaveCount(1);
    const weaponSlot = page.locator('[data-testid="equip-slot-weapon"]');
    await expect(weaponSlot.locator('[data-frame="equip/wpn_steel_guard_greatsword"]')).toHaveCount(1);
    await expect(weaponSlot.locator('[data-frame="qframe/purple"]')).toHaveCount(1);
    await expect(weaponSlot.locator('[data-role="refine-tag"]')).toHaveText('+9');
    await expect(weaponSlot.locator('.refine-particle').first()).toBeVisible();
    await expect(page.locator('[data-testid="equip-slot-armor"] [data-frame="equip/arm_steel_guard_armor"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="equip-slot-helmet"] [data-frame="slot/helmet"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="equip-slot-helmet"]')).toContainText('未穿戴');

    const setBlock = page.locator('[data-testid="set-progress-steel_guard"]');
    await expect(setBlock).toHaveCount(1);
    await expect(setBlock).toContainText('精钢');
    await expect(setBlock).toContainText('2/6 件');
    const tiers = setBlock.locator('.set-tier');
    await expect(tiers).toHaveCount(3);
    await expect(tiers.nth(0)).toHaveAttribute('data-reached', 'true');
    await expect(tiers.nth(1)).toHaveAttribute('data-reached', 'false');
    await expect(tiers.nth(2)).toHaveAttribute('data-reached', 'false');
  });

  test('E5. 强化分档（+7/+10/+13）、角色脚下光环与套装激活横幅/染色套装环', async ({ page }) => {
    await bootToWorld(page);
    await page.evaluate(() => window.__qiji.debug.grantRefineTestEquipment({ refineLevel: 7 }));
    await expect(page.locator('[data-testid="inv-item-dbg_test_weapon"] .item-icon-wrap')).toHaveClass(/refine-blue-7/);
    await page.waitForFunction(() => window.__qiji.getSnapshot()?.refineAura?.tier === 'blue');

    const tier10 = await page.evaluate(() => {
      const item = window.__qiji.debug.makeItem('wpn_steel_guard_greatsword', {
        id: 'dbg_tier_10',
        refineLevel: 10,
        excellent: true,
      });
      window.__qiji.debug.injectTestEquipment([item]);
      return true;
    });
    expect(tier10).toBe(true);
    await expect(page.locator('[data-testid="inv-item-dbg_tier_10"] .item-icon-wrap')).toHaveClass(/refine-gold/);
    await page.waitForFunction(() => window.__qiji.getSnapshot()?.refineAura?.tier === 'gold');

    await page.evaluate(() => {
      const item = window.__qiji.debug.makeItem('wpn_steel_guard_greatsword', {
        id: 'dbg_tier_13',
        refineLevel: 13,
        excellent: true,
      });
      window.__qiji.debug.injectTestEquipment([item]);
    });
    const prismWrap = page.locator('[data-testid="inv-item-dbg_tier_13"] .item-icon-wrap');
    await expect(prismWrap).toHaveClass(/refine-prism/);
    // 只叠加光晕/描边，不对图标做色相重染
    const filter = await prismWrap.evaluate(el => getComputedStyle(el).filter);
    expect(filter).toContain('drop-shadow');
    expect(filter).not.toContain('hue-rotate');
    await page.waitForFunction(() => window.__qiji.getSnapshot()?.refineAura?.tier === 'prism');

    const activation = await page.evaluate(() => {
      const { hud, session } = window.__qiji;
      const base = session.stats;
      const next = {
        ...base,
        stats: {
          ...base.stats,
          activeSets: [{ setId: 'steel_guard', name: '精钢', required: 2, desc: '防御力+20%' }],
        },
      };
      hud.updateStats(next);
      const banner = document.querySelector('[data-testid="hud-banner"]');
      const ring1 = window.__qiji.getSnapshot().lastSetRing;
      hud.updateStats(next);
      const ring2 = window.__qiji.getSnapshot().lastSetRing;
      return {
        bannerClass: banner.className,
        bannerText: banner.textContent,
        ring1,
        ring2,
      };
    });

    expect(activation.bannerClass).toContain('show');
    expect(activation.bannerClass).toContain('set-banner');
    expect(activation.bannerText).toContain('套装激活');
    expect(activation.bannerText).toContain('精钢');
    expect(activation.bannerText).toContain('2 件');
    expect(activation.bannerText).toContain('防御力+20%');
    expect(activation.ring1.setId).toBe('steel_guard');
    expect(activation.ring1.tint).toBe(manifest.ui.fx.setRingTints.steel_guard);
    expect(activation.ring1.blend).toBe('ADD');
    expect(activation.ring1.scale).toBe(2);
    expect(activation.ring1.hasSprite).toBe(true);
    // 同一 activeSets 再次推送不重复触发
    expect(activation.ring2.at).toBe(activation.ring1.at);
  });
});
