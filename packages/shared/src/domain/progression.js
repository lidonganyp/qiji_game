/**
 * 经验曲线与升级结算（纯函数）。口径：docs/game-design-balance.md §2，100 × 1.15^(level-1)。
 */
import { GAME } from '../config/constants.js';
import { CLASS_BASE } from '../config/data.js';

export function expForLevel(level) {
  return Math.round(GAME.EXP_BASE * Math.pow(GAME.EXP_GROWTH, Math.max(0, level - 1)));
}

/**
 * 把经验加到 state 上并按等级成长推进（原地修改，返回升级次数）。
 * @param {object} state 需含 level/exp/expNext/attrs/baseMaxHp/baseMaxQi/classId
 * @param {number} amount
 */
export function applyExp(state, amount) {
  const gain = Math.max(0, Math.floor(Number(amount) || 0));
  if (gain === 0) return 0;
  const cfg = CLASS_BASE[state.classId] || CLASS_BASE.sword;
  const g = cfg.growth;
  state.exp += gain;
  let levels = 0;
  if (!state.expNext || state.expNext <= 0) state.expNext = expForLevel(state.level);
  while (state.exp >= state.expNext) {
    state.exp -= state.expNext;
    state.level += 1;
    state.expNext = expForLevel(state.level);
    state.attrs = state.attrs || { ...cfg.attrs };
    ['str', 'int', 'agi', 'vit', 'spi'].forEach(k => {
      state.attrs[k] = Math.round((Number(state.attrs[k]) || 0) + (g[k] || 0));
    });
    state.baseMaxHp = Math.round((Number(state.baseMaxHp) || cfg.hp) + (g.hp || 0));
    state.baseMaxQi = Math.round((Number(state.baseMaxQi) || cfg.qi) + (g.qi || 0));
    levels += 1;
  }
  if (levels > 0) {
    // 升级回满（与旧版一致）
    state.hp = state.baseMaxHp;
    state.qi = state.baseMaxQi;
  }
  return levels;
}
