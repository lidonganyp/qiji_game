import type { ForgeReward } from "../types/forge.types.js";

const PRODUCTS: Record<string, { amount: number; rewards: ForgeReward[] }> = {
  product_1: {
    amount: 1,
    rewards: [
      { itemId: "bound_jade", amount: 10, bindRule: "bound" },
      { itemId: "item_refine_stone", amount: 20, bindRule: "bound" },
    ],
  },
  product_6: {
    amount: 6,
    rewards: [
      { itemId: "bound_jade", amount: 60, bindRule: "bound" },
      { itemId: "growth_orange_weapon", amount: 1, bindRule: "bound" },
    ],
  },
  product_30: {
    amount: 30,
    rewards: [
      { itemId: "bound_jade", amount: 300, bindRule: "bound" },
      { itemId: "monthly_card", amount: 1, bindRule: "bound" },
    ],
  },
  product_68: {
    amount: 68,
    rewards: [
      { itemId: "bound_jade", amount: 680, bindRule: "bound" },
      { itemId: "battle_pass_premium", amount: 1, bindRule: "bound" },
    ],
  },
  product_98: {
    amount: 98,
    rewards: [
      { itemId: "bound_jade", amount: 980, bindRule: "bound" },
      { itemId: "growth_fund", amount: 1, bindRule: "bound" },
    ],
  },
  product_128: {
    amount: 128,
    rewards: [
      { itemId: "bound_jade", amount: 1280, bindRule: "bound" },
      { itemId: "lifetime_card", amount: 1, bindRule: "bound" },
    ],
  },
};

export function getProduct(productId: string) {
  return PRODUCTS[productId] ?? null;
}

export function getOrderRewards(productId: string): ForgeReward[] {
  return PRODUCTS[productId]?.rewards ?? [];
}
