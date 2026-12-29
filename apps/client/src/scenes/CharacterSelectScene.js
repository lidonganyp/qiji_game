import Phaser from 'phaser';
import { CLASS_BASE } from '@qiji/shared/config/data.js';
import { session } from '../core/session.js';
import { EVT } from '@qiji/shared/protocol';

/** 4 职业选择（DOM 卡片，数据来自 shared CLASS_BASE） */
export default class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super('CharacterSelect');
  }

  create() {
    const net = this.registry.get('net');
    const hud = this.registry.get('hud');
    hud.hideAll();

    let layer = document.getElementById('char-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'char-layer';
      hud.uiRoot.appendChild(layer);
    }
    const cards = Object.entries(CLASS_BASE).map(([id, cfg]) => {
      const attrs = cfg.attrs || {};
      return `
        <div class="class-card" data-testid="class-${id}" data-class="${id}">
          <h4>${cfg.icon || ''} ${cfg.name}</h4>
          <p>力 ${attrs.str} / 智 ${attrs.int} / 敏 ${attrs.agi} / 体 ${attrs.vit} / 神 ${attrs.spi}</p>
          <p>生命 ${cfg.hp} · 真气 ${cfg.qi}</p>
        </div>`;
    }).join('');
    layer.innerHTML = `
      <div class="dialog" style="width:520px">
        <h2>选择职业</h2>
        <p>职业决定初始五维与成长曲线；进入地图后打怪掉落的装备会实时改变属性。</p>
        <div class="class-grid">${cards}</div>
        <div id="char-status" style="margin-top:10px;font-size:12px;color:#f0a04a"></div>
      </div>`;
    layer.classList.add('open');

    const status = layer.querySelector('#char-status');
    layer.querySelectorAll('.class-card').forEach(card => {
      card.addEventListener('click', async () => {
        const classId = card.dataset.class;
        status.textContent = '正在创建角色…';
        const ack = await net.request(EVT.PLAYER_CREATE, {
          classId,
          displayName: session.displayName,
        });
        if (ack.error || !ack.snapshot) {
          status.textContent = ack.error || '创建失败';
          return;
        }
        session.applySnapshot(ack.snapshot);
        layer.classList.remove('open');
        this.scene.start('World');
      });
    });
  }
}
