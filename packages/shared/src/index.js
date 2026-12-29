/**
 * @qiji/shared 统一出口。
 * 约束：本包禁止 import phaser / pixi.js / socket.io / express / better-sqlite3，
 * 禁止访问 window / document / localStorage —— 前后端共用同一份数值与规则。
 */
export * from './config/constants.js';
export * from './config/data.js';
export { computeStats, computePower, equipmentBonuses, setEffects, companionEffects, parseAffix, refineMultiplier } from './config/balance.mjs';
export { PlayerState } from './domain/PlayerState.js';
export * from './domain/inventory.js';
export * from './domain/progression.js';
export { resolveHit, resolveMonsterHit } from './domain/combat/resolveHit.js';
export { CombatSystem } from './domain/combat/CombatSystem.js';
export * from './protocol/events.js';
