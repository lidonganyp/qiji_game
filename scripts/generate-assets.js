/**
 * 素材生成脚本 - 使用GPT Image 2 API
 * 逐个生成游戏素材，避免限流
 */
const fs = require('fs');
const path = require('path');

const API_URL = 'https://openapi.wildroamguides.com/v1/images/generations';
const API_KEY = 'YOUR_GPT_IMAGE_API_KEY';
const OUTPUT_ROOT = path.join(__dirname, '..', 'client', 'assets', 'images');

// 素材注册表
const ASSETS = [
  // === P0 Icons ===
  {
    id: 'icon_forge',
    file: 'icons/icon_forge.png',
    size: '1024x1024',
    prompt: 'A dark fantasy black-iron forge furnace icon for a mobile RPG game. Glowing molten orange core inside an ancient anvil silhouette, subtle sparks flying, dark metallic texture. Polished mobile game icon style, painterly but clean. Centered object, generous padding. Color palette: black iron, ember orange, muted gold. no text, no watermark, no logo'
  },
  {
    id: 'icon_legendary_drop',
    file: 'icons/icon_legendary_drop.png',
    size: '1024x1024',
    prompt: 'A legendary equipment drop golden glow icon for a dark fantasy mobile RPG. Radiant orange-gold beam of light shooting upward from a treasure chest, sparkles and particles, epic loot drop feeling. Clean mobile game icon style. Centered on dark background. no text, no watermark, no logo'
  },
  {
    id: 'icon_build_crit',
    file: 'icons/icon_build_crit.png',
    size: '512x512',
    prompt: 'A critical hit build icon for dark fantasy mobile RPG. Sharp golden slash mark with sparkles, representing high crit damage. Clean mobile game ability icon, dark medallion frame. no text, no watermark, no logo'
  },
  {
    id: 'icon_build_leech',
    file: 'icons/icon_build_leech.png',
    size: '512x512',
    prompt: 'A life steal build icon for dark fantasy mobile RPG. Crimson blood droplet with green healing aura, representing life drain. Clean mobile game ability icon, dark medallion frame. no text, no watermark, no logo'
  },
  {
    id: 'icon_build_fire',
    file: 'icons/icon_build_fire.png',
    size: '512x512',
    prompt: 'A fire rain build icon for dark fantasy mobile RPG. Falling fire meteors with orange-red glow, representing fire damage build. Clean mobile game ability icon, dark medallion frame. no text, no watermark, no logo'
  },
  {
    id: 'icon_build_counter',
    file: 'icons/icon_build_counter.png',
    size: '512x512',
    prompt: 'A counter/thorns build icon for dark fantasy mobile RPG. Cracked shield with reflection spikes, representing damage reflection. Clean mobile game ability icon, dark medallion frame. no text, no watermark, no logo'
  },

  // === P0 Characters ===
  {
    id: 'char_swordsman',
    file: 'characters/character_swordsman.png',
    size: '1024x1536',
    prompt: 'Dark fantasy swordsman character portrait for mobile RPG. A brave warrior in black iron armor wielding a massive glowing greatsword, ember-orange energy flowing from the blade. Dynamic action pose. Painterly digital art style, dramatic lighting from below. Dark smoky background. Full body portrait, heroic proportions. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'char_mage',
    file: 'characters/character_mage.png',
    size: '1024x1536',
    prompt: 'Dark fantasy mage character portrait for mobile RPG. A mysterious sorcerer in flowing dark robes with glowing arcane runes, hands channeling purple-blue magical energy, floating spell circles. Painterly digital art style, dramatic mystical lighting. Dark ethereal background with magical particles. Full body portrait. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'char_archer',
    file: 'characters/character_archer.png',
    size: '1024x1536',
    prompt: 'Dark fantasy archer character portrait for mobile RPG. A swift ranger in lightweight leather armor with a luminous longbow, quiver of glowing arrows on back, wind-swept cape. Dynamic aiming pose. Painterly digital art style, cool blue-green accent lighting. Dark forest background. Full body portrait. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'char_hybrid',
    file: 'characters/character_hybrid.png',
    size: '1024x1536',
    prompt: 'Dark fantasy warrior-mage hybrid character portrait for mobile RPG. A powerful spellsword with cursed blade glowing chaotic purple energy, half-armor half-robed, golden runes floating. Dynamic casting-sword pose. Painterly digital art, dramatic purple-gold lighting. Dark chaotic background. Full body portrait. no text, no watermark, no logo, no third-party IP'
  },

  // === P0 Maps ===
  {
    id: 'map_forest',
    file: 'maps/map_brave_forest.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy enchanted forest battle background for mobile RPG game. Dense ancient trees with twisted branches, glowing mushrooms on forest floor, misty atmosphere, shafts of moonlight through canopy. Muted green-brown palette with subtle magical blue highlights. Painterly digital art, wide landscape format. No characters, environment only. no text, no watermark, no logo'
  },
  {
    id: 'map_demon_rift',
    file: 'maps/map_demon_rift.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy demon abyss rift battle background for mobile RPG. Cracked volcanic ground with glowing lava veins, floating dark rock fragments, hellish red-purple sky, demonic energy swirling. Intense red-orange and deep purple palette. Painterly digital art, wide landscape format. No characters, environment only. no text, no watermark, no logo'
  },

  // === P0 UI ===
  {
    id: 'ui_share_card_bg',
    file: 'ui/ui_share_card_bg.png',
    size: '1536x1024',
    prompt: 'Premium dark fantasy equipment share card background for mobile RPG. Black stone panel with subtle forge glow edges, ornate gold trim border, empty dark center area for item overlay. Metallic texture, ember orange accent lights in corners. Polished UI background, no text, no characters. no watermark, no logo'
  },
  {
    id: 'ui_reward_popup_bg',
    file: 'ui/ui_reward_popup_bg.png',
    size: '1536x1024',
    prompt: 'Dark fantasy reward popup background for mobile RPG game UI. Ornate dark panel with golden frame, radiating light beams from center, sparkles and particles, luxurious feel. Deep charcoal with gold accents. Polished UI background, empty center for content overlay. no text, no watermark, no logo'
  },
  {
    id: 'ui_equip_card_bg',
    file: 'ui/ui_equip_card_bg.png',
    size: '1536x1024',
    prompt: 'Dark fantasy equipment card background for mobile RPG. Black stone panel with metallic texture, subtle inner glow, gold trim edges, empty center for equipment display. Polished UI background. no text, no watermark, no logo'
  },

  // === P0 Items ===
  {
    id: 'item_spirit_stone',
    file: 'items/item_spirit_stone.png',
    size: '512x512',
    prompt: 'A glowing spirit stone currency icon for dark fantasy mobile RPG. Brilliant blue-white crystal gem with inner magical glow, facets catching light, floating with subtle energy wisps. Clean mobile game item icon, dark background, centered. no text, no watermark, no logo'
  },
  {
    id: 'item_refine_stone',
    file: 'items/item_refine_stone.png',
    size: '512x512',
    prompt: 'A refinement stone icon for dark fantasy mobile RPG. Orange-gold crystal with internal fire glow, rough edges showing power, ember particles around it. Clean mobile game item icon, dark background, centered. no text, no watermark, no logo'
  },
  {
    id: 'item_treasure_chest',
    file: 'items/item_treasure_chest.png',
    size: '512x512',
    prompt: 'A dark fantasy treasure chest icon for mobile RPG. Ornate black iron chest with golden trim, slightly open with orange-gold light spilling from inside, magical sparkles. Clean mobile game item icon style. Centered on dark background. no text, no watermark, no logo'
  },
  {
    id: 'item_orange_weapon',
    file: 'items/item_orange_weapon.png',
    size: '512x512',
    prompt: 'A legendary orange-tier weapon icon for dark fantasy mobile RPG. A magnificent greatsword with glowing orange runes along the blade, dark iron hilt with gem inlay, orange energy aura. Epic loot quality. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },

  // === P0 Skills ===
  {
    id: 'skill_ground_slash',
    file: 'skills/skill_ground_slash.png',
    size: '512x512',
    prompt: 'A ground slash skill icon for dark fantasy mobile RPG. A sword striking the ground creating a shockwave of golden energy, cracked earth, dramatic impact effect. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo'
  },
  {
    id: 'skill_heal',
    file: 'skills/skill_heal.png',
    size: '512x512',
    prompt: 'A healing skill icon for dark fantasy mobile RPG. Green healing aura with nature spirits and leaves, gentle glow, life energy flowing. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo'
  },
  {
    id: 'skill_fireball',
    file: 'skills/skill_fireball.png',
    size: '512x512',
    prompt: 'A fireball skill icon for dark fantasy mobile RPG. A blazing fireball with trailing flames and ember particles, intense orange-red glow, magical fire essence. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo'
  },
  {
    id: 'skill_shield',
    file: 'skills/skill_shield.png',
    size: '512x512',
    prompt: 'A protective shield skill icon for dark fantasy mobile RPG. Golden protective barrier with diamond pattern, divine light, magical defense. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo'
  },
  {
    id: 'skill_thunder',
    file: 'skills/skill_thunder.png',
    size: '512x512',
    prompt: 'A thunder summon skill icon for dark fantasy mobile RPG. Lightning bolt striking from dark clouds, electric blue-white energy crackling, dramatic storm power. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo'
  },

  // === P0 Equipment Tiers ===
  {
    id: 'equip_white_sword',
    file: 'items/equip_white_sword.png',
    size: '256x256',
    prompt: 'A simple iron sword icon for dark fantasy mobile RPG. Basic white-tier weapon, plain iron blade with leather grip, humble but functional. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },
  {
    id: 'equip_green_sword',
    file: 'items/equip_green_sword.png',
    size: '256x256',
    prompt: 'A steel longsword icon for dark fantasy mobile RPG. Green-tier weapon, polished steel blade with silver guard, slight glow. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },
  {
    id: 'equip_blue_sword',
    file: 'items/equip_blue_sword.png',
    size: '256x256',
    prompt: 'An ornate bronze sword icon for dark fantasy mobile RPG. Blue-tier weapon, decorated bronze blade with engravings, blue energy glow. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },
  {
    id: 'equip_purple_sword',
    file: 'items/equip_purple_sword.png',
    size: '256x256',
    prompt: 'A massive steel greatsword icon for dark fantasy mobile RPG. Purple-tier weapon, heavy blade with gem inlays, purple energy aura. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },
  {
    id: 'equip_orange_sword',
    file: 'items/equip_orange_sword.png',
    size: '256x256',
    prompt: 'A dragon fang sword icon for dark fantasy mobile RPG. Orange legendary tier, dragon tooth blade with orange runes, fire energy aura, epic glow. Clean mobile game item icon, dark background. no text, no watermark, no logo'
  },

  // === P1 Bosses ===
  {
    id: 'boss_golden_dragon',
    file: 'bosses/boss_golden_dragon.png',
    size: '1536x1024',
    prompt: 'Dark fantasy golden dragon boss portrait for mobile RPG. A massive golden-scaled dragon with treasure hoard beneath, breathing fire, magnificent wings spread, glowing orange eyes. Painterly digital art, dramatic fire lighting. Cave lair background. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'boss_frost_colossus',
    file: 'bosses/boss_frost_colossus.png',
    size: '1536x1024',
    prompt: 'Dark fantasy frost colossus boss portrait for mobile RPG. An enormous ice golem with crystalline body, frozen breath, glowing blue core, massive icy fists. Painterly digital art, cold blue-white lighting. Frozen tundra background. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'boss_rift_lord',
    file: 'bosses/boss_rift_lord.png',
    size: '1536x1024',
    prompt: 'Dark fantasy rift lord demon boss portrait for mobile RPG. A demon lord with six arms each holding a weapon, dark energy swirling, burning red eyes, massive horns. Painterly digital art, dramatic dark lighting. Hellish rift background. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'boss_sea_emperor',
    file: 'bosses/boss_sea_emperor.png',
    size: '1536x1024',
    prompt: 'Dark fantasy sea emperor boss portrait for mobile RPG. Ancient sea god with trident, water vortex around him, barnacle-covered armor, glowing blue-green eyes. Painterly digital art, underwater lighting. Deep ocean background. no text, no watermark, no logo, no third-party IP'
  },
  {
    id: 'boss_sky_sovereign',
    file: 'bosses/boss_sky_sovereign.png',
    size: '1536x1024',
    prompt: 'Dark fantasy sky sovereign boss portrait for mobile RPG. Celestial being of pure light, multiple wings, golden armor, divine radiance, holy energy emanating. Painterly digital art, divine golden lighting. Celestial throne background. no text, no watermark, no logo, no third-party IP'
  },

  // === P1 More Maps ===
  {
    id: 'map_ice_canyon',
    file: 'maps/map_frozen_gorge.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy frozen ice canyon battle background for mobile RPG. Towering ice cliffs, frozen waterfalls, snow-covered ground, aurora borealis in dark sky, crystalline ice formations. Cold blue-white palette with subtle purple highlights. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo'
  },
  {
    id: 'map_enchanted_forest',
    file: 'maps/map_enchanted_forest.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy enchanted magical forest battle background for mobile RPG. Bioluminescent plants, floating magical orbs, twisted ancient trees with fairy lights, mystical fog. Rich purple-green palette with golden sparkles. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo'
  },
  {
    id: 'map_deep_sea',
    file: 'maps/map_deep_sea.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy deep sea abyss battle background for mobile RPG. Dark ocean depths, bioluminescent sea creatures, ancient underwater ruins, coral formations with eerie glow, shafts of light from above. Deep blue-green palette with cyan highlights. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo'
  },
  {
    id: 'map_dead_desert',
    file: 'maps/map_dead_desert.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy dead desert battle background for mobile RPG. Endless sand dunes under a blood-red sky, ancient bleached ruins, skeletal remains of giant creatures, sandstorm in distance. Hot orange-red palette with bone white accents. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo'
  },
  {
    id: 'map_sky_realm',
    file: 'maps/map_sky_temple.webp',
    size: '1536x1024',
    prompt: 'Dark fantasy celestial sky realm battle background for mobile RPG. Floating islands connected by light bridges, ancient temples in clouds, golden sunlight through ethereal mist, divine energy particles. Light gold-white palette with sky blue accents. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo'
  },
];

// 生成单张图片
async function generateImage(asset, retryCount = 0) {
  const outputPath = path.join(OUTPUT_ROOT, asset.file);

  // 检查是否已存在
  if (fs.existsSync(outputPath)) {
    console.log(`⏭️  跳过已存在: ${asset.file}`);
    return true;
  }

  console.log(`🎨 生成中: ${asset.id} (${asset.size})...`);

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + API_KEY
      },
      body: JSON.stringify({
        model: 'gpt-image-2',
        prompt: asset.prompt,
        n: 1,
        size: asset.size
      }),
      signal: AbortSignal.timeout(300000),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`API ${res.status}: ${errorText.substring(0, 200)}`);
    }

    const data = await res.json();
    const img = data.data?.[0];

    if (!img) throw new Error('No image data returned');

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    if (img.b64_json) {
      fs.writeFileSync(outputPath, Buffer.from(img.b64_json, 'base64'));
    } else if (img.url) {
      const r = await fetch(img.url);
      fs.writeFileSync(outputPath, Buffer.from(await r.arrayBuffer()));
    }

    console.log(`✅ 完成: ${asset.file}`);
    return true;
  } catch (e) {
    console.error(`❌ 失败: ${asset.id} - ${e.message}`);

    if (retryCount < 2) {
      console.log(`🔄 重试 (${retryCount + 1}/2)...`);
      await new Promise(r => setTimeout(r, 5000));
      return generateImage(asset, retryCount + 1);
    }
    return false;
  }
}

// 主函数
async function main() {
  const startTime = Date.now();
  let success = 0;
  let failed = 0;
  const failures = [];

  console.log(`\n🎮 玄铁战纪 - 素材生成器`);
  console.log(`📁 输出目录: ${OUTPUT_ROOT}`);
  console.log(`📊 总计: ${ASSETS.length} 个素材\n`);

  for (const asset of ASSETS) {
    const ok = await generateImage(asset);
    if (ok) {
      success++;
    } else {
      failed++;
      failures.push(asset.id);
    }
    // 每次生成后等待2秒，避免限流
    await new Promise(r => setTimeout(r, 2000));
  }

  const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);

  console.log(`\n${'='.repeat(50)}`);
  console.log(`📊 生成完成！`);
  console.log(`✅ 成功: ${success}`);
  console.log(`❌ 失败: ${failed}`);
  console.log(`⏱️  耗时: ${elapsed} 分钟`);

  if (failures.length > 0) {
    console.log(`\n失败列表:`);
    failures.forEach(id => console.log(`  - ${id}`));
  }
}

main().catch(console.error);
