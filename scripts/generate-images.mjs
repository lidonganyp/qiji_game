/**
 * GPT Image 2 batch image generator for 玄铁战纪
 * Usage: node scripts/generate-images.mjs [--all | --category icons | --id icon_forge]
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const API_URL = 'https://openapi.wildroamguides.com/v1/images/generations';
const API_KEY = 'YOUR_GPT_IMAGE_API_KEY';
const MODEL = 'gpt-image-2';
const OUTPUT_ROOT = 'D:/CODE/qiji/client/assets/resources/art/generated';

const NEGATIVE_PROMPT = 'no text, no watermark, no logo, no signature, no QR code, no copyrighted character, no famous game UI, no third-party IP, no gore, no photorealistic human face';

// ─── Image Definitions ────────────────────────────────────────────
const IMAGES = [
  // ═══ P0: Icons ═══
  {
    id: 'icon_forge',
    file: 'icons/icon_forge.png',
    size: '1024x1024',
    prompt: `A dark fantasy black-iron forge furnace icon for a mobile RPG game. Glowing molten orange core inside an ancient anvil silhouette, subtle sparks flying, dark metallic texture. Polished mobile game icon style, painterly but clean. Centered object, generous padding. Color palette: black iron, ember orange, muted gold. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'icon_world_tree',
    file: 'icons/icon_world_tree.png',
    size: '1024x1024',
    prompt: `A mystical world tree icon for a dark fantasy mobile RPG. Ancient massive tree with glowing runes on bark, roots wrapping around a crystal, ethereal leaves with soft green-gold light. Polished mobile game icon, painterly style. Centered, dark background, generous padding. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'icon_legendary_drop',
    file: 'icons/icon_legendary_drop.png',
    size: '1024x1024',
    prompt: `A legendary equipment drop golden glow icon for a dark fantasy mobile RPG. Radiant orange-gold beam of light shooting upward from a treasure chest, sparkles and particles, epic loot drop feeling. Clean mobile game icon style. Centered on dark background. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'icon_tide_trial',
    file: 'icons/icon_tide_trial.png',
    size: '1024x1024',
    prompt: `A dark fantasy tide trial event icon for mobile RPG. A lone warrior silhouette facing a massive wave of shadow enemies, dramatic purple-orange lighting, smoky atmosphere. Polished mobile game icon. Centered, dark background. ${NEGATIVE_PROMPT}`,
  },

  // ═══ P0: Characters ═══
  {
    id: 'char_swordsman',
    file: 'characters/character_swordsman.png',
    size: '1024x1536',
    prompt: `Dark fantasy swordsman character portrait for mobile RPG. A brave warrior in black iron armor wielding a massive glowing greatsword, ember-orange energy flowing from the blade. Dynamic action pose. Painterly digital art style, dramatic lighting from below. Dark smoky background. Full body portrait, heroic proportions. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'char_mage',
    file: 'characters/character_mage.png',
    size: '1024x1536',
    prompt: `Dark fantasy mage character portrait for mobile RPG. A mysterious sorcerer in flowing dark robes with glowing arcane runes, hands channeling purple-blue magical energy, floating spell circles. Painterly digital art style, dramatic mystical lighting. Dark ethereal background with magical particles. Full body portrait. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'char_archer',
    file: 'characters/character_archer.png',
    size: '1024x1536',
    prompt: `Dark fantasy archer character portrait for mobile RPG. A swift ranger in lightweight leather armor with a luminous longbow, quiver of glowing arrows on back, wind-swept cape. Dynamic aiming pose. Painterly digital art style, cool blue-green accent lighting. Dark forest background. Full body portrait. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'char_monk',
    file: 'characters/character_monk.png',
    size: '1024x1536',
    prompt: `Dark fantasy monk/sage character portrait for mobile RPG. A martial arts master in simple dark robes with glowing golden chi energy around fists, prayer beads floating, serene but powerful expression. Painterly digital art style, warm golden inner light. Dark temple background. Full body portrait. ${NEGATIVE_PROMPT}`,
  },

  // ═══ P0: Map Backgrounds ═══
  {
    id: 'map_forest',
    file: 'maps/map_brave_forest.webp',
    size: '1536x1024',
    prompt: `Dark fantasy enchanted forest battle background for mobile RPG game. Dense ancient trees with twisted branches, glowing mushrooms on forest floor, misty atmosphere, shafts of moonlight through canopy. Muted green-brown palette with subtle magical blue highlights. Painterly digital art, wide landscape format. No characters, environment only. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'map_demon_rift',
    file: 'maps/map_demon_rift.webp',
    size: '1536x1024',
    prompt: `Dark fantasy demon abyss rift battle background for mobile RPG. Cracked volcanic ground with glowing lava veins, floating dark rock fragments, hellish red-purple sky, demonic energy swirling. Intense red-orange and deep purple palette. Painterly digital art, wide landscape format. No characters, environment only. ${NEGATIVE_PROMPT}`,
  },

  // ═══ P0: UI Elements ═══
  {
    id: 'ui_share_card_bg',
    file: 'ui/ui_share_card_bg.png',
    size: '1536x1024',
    prompt: `Premium dark fantasy equipment share card background for mobile RPG. Black stone panel with subtle forge glow edges, ornate gold trim border, empty dark center area for item overlay. Metallic texture, ember orange accent lights in corners. Polished UI background, no text, no characters. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'ui_reward_popup_bg',
    file: 'ui/ui_reward_popup_bg.png',
    size: '1536x1024',
    prompt: `Dark fantasy reward popup background for mobile RPG game UI. Ornate dark panel with golden frame, radiating light beams from center, sparkles and particles, luxurious feel. Deep charcoal with gold accents. Polished UI background, empty center for content overlay. ${NEGATIVE_PROMPT}`,
  },

  // ═══ P0: Items ═══
  {
    id: 'item_spirit_stone',
    file: 'items/item_spirit_stone.png',
    size: '1024x1024',
    prompt: `A glowing spirit stone currency icon for dark fantasy mobile RPG. Brilliant blue-white crystal gem with inner magical glow, facets catching light, floating with subtle energy wisps. Clean mobile game item icon, dark background, centered. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'item_treasure_chest',
    file: 'items/item_treasure_chest.png',
    size: '1024x1024',
    prompt: `A dark fantasy treasure chest icon for mobile RPG. Ornate black iron chest with golden trim, slightly open with orange-gold light spilling from inside, magical sparkles. Clean mobile game item icon style. Centered on dark background. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'item_orange_weapon',
    file: 'items/item_orange_weapon.png',
    size: '1024x1024',
    prompt: `A legendary orange-tier weapon icon for dark fantasy mobile RPG. A magnificent greatsword with glowing orange runes along the blade, dark iron hilt with gem inlay, orange energy aura. Epic loot quality. Clean mobile game item icon, dark background. ${NEGATIVE_PROMPT}`,
  },

  // ═══ P0: Skills ═══
  {
    id: 'skill_ground_slash',
    file: 'skills/skill_ground_slash.png',
    size: '1024x1024',
    prompt: `A ground slash skill icon for dark fantasy mobile RPG. A sword striking the ground creating a shockwave of golden energy, cracked earth, dramatic impact effect. Clean mobile game ability icon, dark circular frame, centered. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'skill_fireball',
    file: 'skills/skill_fireball.png',
    size: '1024x1024',
    prompt: `A fireball skill icon for dark fantasy mobile RPG. A blazing fireball with trailing flames and ember particles, intense orange-red glow, magical fire essence. Clean mobile game ability icon, dark circular frame, centered. ${NEGATIVE_PROMPT}`,
  },
  {
    id: 'skill_thunder',
    file: 'skills/skill_thunder.png',
    size: '1024x1024',
    prompt: `A thunder summon skill icon for dark fantasy mobile RPG. Lightning bolt striking from dark clouds, electric blue-white energy crackling, dramatic storm power. Clean mobile game ability icon, dark circular frame, centered. ${NEGATIVE_PROMPT}`,
  },
];

// ─── API Call ──────────────────────────────────────────────────────
async function generateImage(item) {
  console.log(`\n🎨 Generating: ${item.id} (${item.size})...`);

  const body = {
    model: MODEL,
    prompt: item.prompt,
    n: 1,
    size: item.size,
    quality: 'medium',
  };

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error ${res.status} for ${item.id}: ${errText}`);
  }

  const data = await res.json();

  // Response may contain url or b64_json
  const imageData = data.data?.[0];
  if (!imageData) throw new Error(`No image data returned for ${item.id}`);

  const outPath = join(OUTPUT_ROOT, item.file);
  await mkdir(dirname(outPath), { recursive: true });

  if (imageData.b64_json) {
    const buf = Buffer.from(imageData.b64_json, 'base64');
    await writeFile(outPath, buf);
  } else if (imageData.url) {
    const imgRes = await fetch(imageData.url);
    if (!imgRes.ok) throw new Error(`Failed to download image for ${item.id}: ${imgRes.status}`);
    const buf = Buffer.from(await imgRes.arrayBuffer());
    await writeFile(outPath, buf);
  } else {
    throw new Error(`Unexpected response format for ${item.id}: ${JSON.stringify(data)}`);
  }

  console.log(`✅ Saved: ${outPath}`);
  return outPath;
}

// ─── Main ──────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  let targets = IMAGES;

  // Filter by --id or --category
  const idFlag = args.indexOf('--id');
  if (idFlag !== -1 && args[idFlag + 1]) {
    targets = IMAGES.filter(i => i.id === args[idFlag + 1]);
  }
  const catFlag = args.indexOf('--category');
  if (catFlag !== -1 && args[catFlag + 1]) {
    const cat = args[catFlag + 1];
    targets = IMAGES.filter(i => i.file.startsWith(cat + '/'));
  }

  if (args.includes('--list')) {
    console.log('Available images:');
    for (const img of IMAGES) {
      console.log(`  ${img.id.padEnd(25)} ${img.file.padEnd(45)} ${img.size}`);
    }
    return;
  }

  console.log(`🚀 Generating ${targets.length} images with ${MODEL}...\n`);

  const results = { success: [], failed: [] };

  for (const item of targets) {
    try {
      const path = await generateImage(item);
      results.success.push({ id: item.id, path });
    } catch (err) {
      console.error(`❌ Failed ${item.id}: ${err.message}`);
      results.failed.push({ id: item.id, error: err.message });
    }
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`✨ Done! ${results.success.length} succeeded, ${results.failed.length} failed.`);
  if (results.failed.length > 0) {
    console.log('\nFailed items:');
    for (const f of results.failed) {
      console.log(`  ❌ ${f.id}: ${f.error}`);
    }
  }
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
