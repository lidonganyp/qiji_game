/**
 * 背包 / 穿戴纯函数（前后端共用，不持有 IO）。
 * 数据模型：inventory 保存全部道具（含已穿戴），equipped 标记是否穿戴；
 * equipment 是 inventory.filter(equipped) 的派生视图，落库时两者同时写入（沿用旧存档结构）。
 */
import { INVENTORY } from '../config/constants.js';

export const MAX_INVENTORY = INVENTORY.MAX;
const EQUIP_SLOTS = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];

export function isEquipable(item) {
  return !!item && EQUIP_SLOTS.includes(item.slot);
}

export function equipmentsOf(inventory) {
  return (inventory || []).filter(it => it && it.equipped);
}

/**
 * 放入背包；满包返回 added:false（由调用方决定是否自动分解）。
 * @param {object[]} inventory
 * @param {object} item
 * @param {number} [max]
 */
export function addToInventory(inventory, item, max = MAX_INVENTORY) {
  if (!Array.isArray(inventory)) return { added: false, reason: 'bad_inventory' };
  if (!item || !item.id) return { added: false, reason: 'bad_item' };
  if (inventory.length >= max) return { added: false, reason: 'full' };
  if (inventory.some(it => it && it.id === item.id)) {
    return { added: true, duplicated: true };
  }
  inventory.push({ ...item, equipped: false });
  return { added: true };
}

/**
 * 穿戴：同部位自动替换（旧装备回到未穿戴状态），返回替换下来的一件。
 */
export function equipItem(inventory, itemId) {
  const item = (inventory || []).find(it => it && it.id === itemId);
  if (!item) return { ok: false, reason: 'not_found' };
  if (!isEquipable(item)) return { ok: false, reason: 'not_equipable' };
  let replaced = null;
  inventory.forEach(it => {
    if (!it || it.id === itemId) return;
    if (it.equipped && it.slot === item.slot) {
      it.equipped = false;
      replaced = it;
    }
  });
  item.equipped = true;
  return { ok: true, item, replaced };
}

/** 卸下：找不到或未穿戴返回失败 */
export function unequipItem(inventory, itemId) {
  const item = (inventory || []).find(it => it && it.id === itemId);
  if (!item || !item.equipped) return { ok: false, reason: 'not_equipped' };
  item.equipped = false;
  return { ok: true, item };
}

/** 兜底：同一槽位只保留最后一件已穿戴（旧存档修复用） */
export function normalizeEquipment(inventory) {
  const bySlot = new Map();
  (inventory || []).forEach(it => {
    if (it && it.equipped) bySlot.set(it.slot, it);
  });
  (inventory || []).forEach(it => {
    if (it && it.equipped) it.equipped = bySlot.get(it.slot) === it;
  });
  return equipmentsOf(inventory);
}
