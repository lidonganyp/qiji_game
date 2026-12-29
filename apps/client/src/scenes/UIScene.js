import Phaser from 'phaser';
import { session } from '../core/session.js';
import manifest from '../assets/manifest.json';
import {
  displayItemName, itemNameColor, qualityLabel, qualityColor, equipFrameOf,
  qualityFrameOf, excellentBadgeFrame, setCrestFrameOf, setIdOf, setMetaOf,
  refineLabel, refineTier, itemPower, itemBasePower, isExcellentItem,
  lootRevealKind, slotLabel,
} from '../ui/equipmentUi.js';

function killTweensDeep(scene, obj) {
  if (!obj) return;
  scene.tweens.killTweensOf(obj);
  if (Array.isArray(obj.list)) obj.list.forEach(child => killTweensDeep(scene, child));
}

/**
 * UIScene：Phaser 内的世界锚定元素（名牌 / 血条 / 伤害数字池）。
 * 相机滚动与 WorldScene 同步，因此可用世界坐标定位。
 */
export default class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene', active: false });
  }

  create() {
    this.world = this.scene.get('World');
    this.plates = new Map();
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.pendingReveals = [];
    this.revealQueue = [];
    this.revealFlushScheduled = false;
    this.revealActive = false;
    this.revealObjects = [];
    this.revealDebug = {
      shown: 0,
      lastType: null,
      lastItems: [],
      merged: 0,
      lastCard: null,
      lastBanner: null,
    };
  }

  /* ============================== 掉落揭示队列 ============================== */

  enqueueLootReveal(payload) {
    if (!payload?.item) return;
    if (lootRevealKind(payload.item) === 'none') return;
    this.pendingReveals.push(payload);
    if (this.revealFlushScheduled) return;
    this.revealFlushScheduled = true;
    // 短窗口合并同一批掉落，再进入串行队列
    this.time.delayedCall(110, () => {
      this.revealFlushScheduled = false;
      const batch = this.pendingReveals.splice(0);
      if (batch.length > 0) this.revealQueue.push(batch);
      this.pumpRevealQueue();
    });
  }

  pumpRevealQueue() {
    if (this.revealActive || this.revealQueue.length === 0) return;
    const batch = this.revealQueue.shift();
    const cardItem = batch.find(p => lootRevealKind(p.item) === 'card') || null;
    const type = cardItem ? 'card' : 'banner';
    const highlight = cardItem || batch[0];
    const job = { type, batch, highlight };
    this.revealActive = true;
    this.revealDebug.shown += 1;
    this.revealDebug.lastType = type;
    this.revealDebug.lastItems = batch.map(p => p.item.id);
    this.revealDebug.merged = batch.length;
    if (type === 'card') this.playRevealCard(job);
    else this.playRevealBanner(job);
  }

  finishReveal() {
    this.revealActive = false;
    this.revealObjects.forEach((obj) => {
      killTweensDeep(this, obj);
      obj.destroy(true);
    });
    this.revealObjects = [];
    this.pumpRevealQueue();
  }

  revealDebugState() {
    return {
      active: this.revealActive,
      shown: this.revealDebug.shown,
      lastType: this.revealDebug.lastType,
      lastItems: [...this.revealDebug.lastItems],
      merged: this.revealDebug.merged,
      queued: this.revealQueue.length,
      pending: this.pendingReveals.length,
      lastCard: this.revealDebug.lastCard,
      lastBanner: this.revealDebug.lastBanner,
      activeObjects: this.revealObjects.length,
    };
  }

  playRevealBanner(job) {
    const { batch, highlight } = job;
    const item = highlight.item;
    const best = batch.reduce((acc, p) => {
      const rank = { white: 0, green: 1, blue: 2, purple: 3, orange: 4 }[p.item.quality] ?? 0;
      return rank > acc.rank ? { rank, item: p.item } : acc;
    }, { rank: -1, item }).item;
    const accent = manifest.ui.fx.dropFx?.[best.quality]?.tint
      || qualityColor(best.quality, '#5da8ff');
    const container = this.add.container(640, 126);
    container.setScrollFactor(0).setDepth(400000).setAlpha(0);

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0c18, 0.92);
    bg.fillRoundedRect(-300, -34, 600, 68, 10);
    bg.lineStyle(2, Phaser.Display.Color.HexStringToColor(accent).color, 0.9);
    bg.strokeRoundedRect(-300, -34, 600, 68, 10);
    bg.fillStyle(Phaser.Display.Color.HexStringToColor(accent).color, 0.85);
    bg.fillRect(-298, -32, 6, 64);
    container.add(bg);

    const iconFrame = equipFrameOf(best, manifest);
    if (iconFrame) {
      const icon = this.add.sprite(-252, 0, manifest.ui.icons.key, iconFrame);
      icon.setScale(2).setOrigin(0.5, 0.5);
      container.add(icon);
    }

    const names = batch.map(p => displayItemName(p.item, manifest));
    const extra = names.length > 1 ? ` 等 ${names.length} 件` : '';
    const text = this.add.text(-208, 0, `${qualityLabel(best.quality)} · ${names[0]}${extra}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '18px',
      color: itemNameColor(best, manifest),
      stroke: '#05060a',
      strokeThickness: 3,
      resolution: 2,
    }).setOrigin(0, 0.5);
    container.add(text);
    const sub = this.add.text(286, 0, batch.length > 1 ? `合并 ×${batch.length}` : '掉落', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '12px',
      color: accent,
      resolution: 2,
    }).setOrigin(1, 0.5);
    container.add(sub);

    this.revealObjects = [container];
    this.revealDebug.lastBanner = {
      color: accent,
      count: batch.length,
      quality: best.quality,
      text: text.text,
    };
    this.tweens.add({
      targets: container,
      alpha: 1,
      y: 146,
      duration: 180,
      ease: 'Sine.easeOut',
    });
    this.time.delayedCall(1450, () => {
      if (!container.active) return;
      this.tweens.add({
        targets: container,
        alpha: 0,
        y: 132,
        duration: 240,
        ease: 'Sine.easeIn',
        onComplete: () => this.finishReveal(),
      });
    });
  }

  playRevealCard(job) {
    const { batch, highlight } = job;
    const item = highlight.item;
    const extraCount = batch.length - 1;
    const isExcellent = isExcellentItem(item, manifest);
    const accent = itemNameColor(item, manifest);
    const equipment = manifest.ui.equipment;
    const slice = equipment.cardFrameSlice || 18;
    const container = this.add.container(640, 286);
    container.setScrollFactor(0).setDepth(400100).setAlpha(0).setScale(0.9);

    const plate = this.add.rectangle(0, 0, 412, 212, 0x0a0c18, 0.94);
    container.add(plate);
    const cardFrame = this.add.nineslice(
      0, 0, manifest.ui.icons.key, equipment.cardFrame,
      428, 228, slice, slice, slice, slice
    );
    cardFrame.setOrigin(0.5, 0.5);
    container.add(cardFrame);

    // 金色光爆（fx_burst_gold 6 帧，ADD）
    const burstSheet = (manifest.ui.fx.spritesheets || []).find(s => s.animKey === 'fx_burst_gold' || s.key === 'fx_burst_gold');
    let hasBurst = false;
    if (burstSheet) {
      const animKey = burstSheet.animKey || burstSheet.key;
      const burst = this.add.sprite(0, 0, burstSheet.key);
      burst.setScale(3).setOrigin(0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.95);
      container.add(burst);
      if (this.anims.exists(animKey)) {
        burst.play(animKey);
        burst.once('animationcomplete', () => burst.destroy());
      }
      hasBurst = true;
    }

    // 图标 + 品质框 + 徽记
    const iconBox = this.add.container(-128, 0);
    const qFrame = qualityFrameOf(item, manifest);
    if (qFrame) {
      const qf = this.add.sprite(0, 0, manifest.ui.icons.key, qFrame);
      qf.setScale(2).setOrigin(0.5, 0.5);
      iconBox.add(qf);
    }
    const iconFrame = equipFrameOf(item, manifest);
    if (iconFrame) {
      const icon = this.add.sprite(0, 0, manifest.ui.icons.key, iconFrame);
      icon.setScale(2).setOrigin(0.5, 0.5);
      iconBox.add(icon);
    }
    if (isExcellent) {
      const badge = this.add.sprite(-48, -48, manifest.ui.icons.key, excellentBadgeFrame(manifest));
      badge.setScale(2).setOrigin(0, 0);
      iconBox.add(badge);
    }
    const crestFrame = setCrestFrameOf(item, manifest);
    if (crestFrame) {
      const crest = this.add.sprite(16, -48, manifest.ui.icons.key, crestFrame);
      crest.setScale(2).setOrigin(0, 0);
      iconBox.add(crest);
    }
    const refine = refineLabel(item);
    if (refine) {
      const tier = refineTier(item.refineLevel);
      const tag = this.add.text(44, 42, refine, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: tier.tier === 'gold' ? '#ffd86a' : tier.tier === 'prism' ? '#ff9df2' : '#8fc8ff',
        stroke: '#05060a',
        strokeThickness: 4,
        resolution: 2,
      }).setOrigin(1, 1);
      iconBox.add(tag);
    }
    container.add(iconBox);

    const name = this.add.text(-58, -80, displayItemName(item, manifest), {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: accent,
      stroke: '#05060a',
      strokeThickness: 4,
      wordWrap: { width: 230 },
      resolution: 2,
    }).setOrigin(0, 0);
    container.add(name);

    const tagParts = [];
    if (isExcellent) tagParts.push('卓越');
    tagParts.push(qualityLabel(item.quality));
    if (refine) tagParts.push(refine);
    const tag = this.add.text(-58, -44, tagParts.join(' · '), {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '13px',
      color: accent,
      resolution: 2,
    }).setOrigin(0, 0);
    container.add(tag);

    const power = this.add.text(-58, -18, `战力 ${itemPower(item)} · 基础战力 ${itemBasePower(item)}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '12px',
      color: '#c7d0e6',
      resolution: 2,
    }).setOrigin(0, 0);
    container.add(power);

    const setId = setIdOf(item);
    const setMeta = setId ? setMetaOf(setId, manifest) : null;
    const info = [slotLabel(item.slot)];
    if (setMeta) info.push(`套装·${setMeta.name}`);
    const infoText = this.add.text(-58, 6, info.join(' · '), {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: '12px',
      color: '#93a0ba',
      resolution: 2,
    }).setOrigin(0, 0);
    container.add(infoText);

    if (extraCount > 0) {
      const more = this.add.text(-58, 32, `另有 ${extraCount} 件掉落已合并入队`, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: '12px',
        color: '#f0d582',
        resolution: 2,
      }).setOrigin(0, 0);
      container.add(more);
    }

    // 扫光
    const sweep = this.add.rectangle(-226, 0, 30, 226, 0xffffff, 0.3);
    sweep.setBlendMode(Phaser.BlendModes.ADD).setAngle(16);
    container.add(sweep);
    this.tweens.add({
      targets: sweep,
      x: 226,
      duration: 950,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });

    this.revealObjects = [container];
    this.revealDebug.lastCard = {
      id: item.id,
      name: displayItemName(item, manifest),
      quality: item.quality,
      excellent: isExcellent,
      refineLevel: Number(item.refineLevel) || 0,
      hasCardFrame: true,
      hasBurst,
      hasSweep: true,
      extraCount,
      accent,
    };
    this.tweens.add({
      targets: container,
      alpha: 1,
      scale: 1,
      y: 264,
      duration: 240,
      ease: 'Back.easeOut',
    });
    this.time.delayedCall(2150, () => {
      if (!container.active) return;
      this.tweens.add({
        targets: container,
        alpha: 0,
        y: 246,
        duration: 280,
        ease: 'Sine.easeIn',
        onComplete: () => this.finishReveal(),
      });
    });
  }

  ensurePlate(id) {
    let plate = this.plates.get(id);
    if (!plate) {
      const text = this.add.text(0, 0, '', {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: '12px',
        color: '#e7ecf9',
        stroke: '#05060a',
        strokeThickness: 3,
      }).setOrigin(0.5, 1).setDepth(200001);
      const graphics = this.add.graphics().setDepth(200000);
      plate = { text, graphics };
      this.plates.set(id, plate);
    }
    return plate;
  }

  drawPlate(id, sprite, name, hp, maxHp, isMonster) {
    const plate = this.ensurePlate(id);
    plate.text.setText(name || '');
    plate.text.setPosition(sprite.x, sprite.y - (isMonster ? 56 : 62));
    const width = 42;
    const x = sprite.x - width / 2;
    const y = sprite.y - (isMonster ? 52 : 58);
    const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    plate.graphics.clear();
    plate.graphics.fillStyle(0x05060a, 0.72);
    plate.graphics.fillRect(x - 1, y - 1, width + 2, 7);
    plate.graphics.fillStyle(isMonster ? 0xc94b4b : 0x4fd07a, 1);
    plate.graphics.fillRect(x, y, width * ratio, 5);
  }

  update() {
    const world = this.world;
    if (!world || !world.ready || !world.selfSprite) return;
    const cam = world.cameras.main;
    this.cameras.main.setScroll(cam.scrollX, cam.scrollY);

    const alive = new Set();
    const selfName = session.snapshot?.name || session.displayName || '我';
    const selfHp = session.stats?.hp ?? 0;
    const selfMax = session.stats?.maxHp ?? 1;
    this.drawPlate(world.selfId, world.selfSprite, selfName, selfHp, selfMax, false);
    alive.add(world.selfId);

    world.entities.forEach((entry, id) => {
      if (!entry.sprite) return;
      alive.add(id);
      const hp = entry.data.hp ?? entry.data.maxHp ?? 1;
      this.drawPlate(id, entry.sprite, entry.data.name || (entry.data.kind === 'monster' ? '怪物' : ''), hp, entry.data.maxHp || 1, entry.data.kind === 'monster');
    });

    this.plates.forEach((plate, id) => {
      if (alive.has(id)) return;
      plate.text.destroy();
      plate.graphics.destroy();
      this.plates.delete(id);
    });
  }

  /** 伤害数字池：只由 WorldScene 在"自己造成/自己受到"时调用 */
  showDamage(x, y, amount, crit) {
    const text = this.add.text(x, y, crit ? `暴击 ${amount}` : `${amount}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: crit ? '24px' : '18px',
      color: crit ? '#ffd24a' : '#ffffff',
      stroke: '#05060a',
      strokeThickness: 4,
      fontStyle: crit ? 'bold' : 'normal',
    }).setOrigin(0.5, 1).setDepth(300000);
    this.tweens.add({
      targets: text,
      y: y - 46,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }
}
