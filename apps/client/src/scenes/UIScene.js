import Phaser from 'phaser';
import { session } from '../core/session.js';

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
