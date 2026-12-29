/**
 * @qiji/shared —— 旧客户端（apps/client-legacy）兼容层：数值常量。
 * 业务实现已迁入 packages/shared，本文件只保留纯前端常量（画布尺寸 / 字体 / 动画时长）。
 */
export * from '@qiji/shared/config/constants.js';

// 画布尺寸（竖屏，适配手机；仅旧版客户端使用）
export const SCREEN_W = 750;
export const SCREEN_H = 1334;

// 字体样式（Pixi Text 专用）
export const FONT = {
  TITLE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 28, fill: '#ffc832', fontWeight: 'bold' },
  SUBTITLE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 20, fill: '#ffffff' },
  BODY: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: '#cccccc' },
  SMALL: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#888888' },
  DAMAGE: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 36, fill: '#ffffff', fontWeight: 'bold', stroke: '#000000', strokeThickness: 4 },
  CRIT: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 52, fill: '#ffc832', fontWeight: 'bold', stroke: '#000000', strokeThickness: 5 },
  HEAL: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 30, fill: '#44ff88', fontWeight: 'bold', stroke: '#000000', strokeThickness: 3 },
  GOLD: { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 24, fill: '#ffc832', fontWeight: 'bold' },
};

// 动画时长（毫秒）
export const ANIM = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 600,
  DAMAGE_FLOAT: 1000,
  SCREEN_TRANSITION: 300,
  LOOT_REVEAL: 800,
};
