export function prototypeHeroFor(key: string): string {
    if (key.startsWith("admin")) return "art/generated/keyart/keyart_forge_loot_16x9";
    if (key.includes("trade") || key.includes("warehouse") || key.includes("mail")) return "art/generated/keyart/keyart_equipment_trade_16x9";
    if (key.includes("shop") || key.includes("vip") || key.includes("payment")) return "art/generated/store/store_first_charge_card";
    if (key.includes("guild") || key.includes("friend") || key.includes("rank") || key.includes("social")) return "art/generated/keyart/keyart_guild_season_16x9";
    if (key.includes("dungeon") || key.includes("boss") || key.includes("tide")) return "art/generated/keyart/keyart_tide_trial_16x9";
    if (key.includes("map")) return "art/generated/maps/map_demon_rift";
    if (key.includes("equipment") || key.includes("refine") || key.includes("inherit") || key.includes("decompose")) return "art/generated/ui/ui_equipment_card";
    return "art/generated/keyart/keyart_forge_loot_16x9";
}
