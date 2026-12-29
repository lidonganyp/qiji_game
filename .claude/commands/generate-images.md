---
name: generate-images
description: Generate game art assets for 玄铁战纪 using GPT Image 2 API. Supports batch generation by category, priority, or specific asset IDs.
allowed_tools: ["Bash", "Read", "Write", "Edit", "Glob", "Grep"]
---

# /generate-images - Game Art Asset Generator

Generate pixel art and game assets for 玄铁战纪 (XuanTie ZhanJi) using the GPT Image 2 API.

## Usage

```bash
/generate-images                    # Generate all P0 images
/generate-images --priority P1      # Generate P1 priority images
/generate-images --category icons   # Generate only icons
/generate-images --id char_mage     # Generate a specific image by ID
/generate-images --list             # List all available images
/generate-images --test             # Test API connectivity
```

## API Configuration

```
API Endpoint: https://openapi.wildroamguides.com/v1/images/generations
API Key: YOUR_GPT_IMAGE_API_KEY
Model: gpt-image-2
Output Root: client/assets/resources/art/generated
```

## How It Works

### Step 1: Parse Arguments

Read the user's `$ARGUMENTS` and determine filtering:
- `--priority P0|P1|P2` — filter by priority level
- `--category icons|characters|maps|ui|items|skills|bosses|npc` — filter by asset category
- `--id <asset_id>` — generate a single specific asset
- `--list` — print all available assets and exit
- `--test` — test API connectivity with a simple prompt

### Step 2: Build Asset List

Use the ASSET REGISTRY below to determine which images to generate. Each entry has:
- `id` — unique identifier
- `file` — output path relative to `client/assets/resources/art/generated/`
- `size` — image dimensions (API format: `WIDTHxHEIGHT`)
- `priority` — P0 (critical), P1 (high), P2 (polish)
- `prompt` — the generation prompt

### Step 3: Generate Images

For each asset, call the API using this Node.js one-liner pattern:

```bash
node -e "
const fs = require('fs');
const path = require('path');
const API_URL = 'https://openapi.wildroamguides.com/v1/images/generations';
const API_KEY = 'YOUR_GPT_IMAGE_API_KEY';

async function generate(prompt, size, outputPath) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + API_KEY },
    body: JSON.stringify({ model: 'gpt-image-2', prompt, n: 1, size }),
    signal: AbortSignal.timeout(300000),
  });
  if (!res.ok) throw new Error('API ' + res.status + ': ' + (await res.text()).substring(0,200));
  const data = await res.json();
  const img = data.data?.[0];
  if (!img) throw new Error('No image data returned');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  if (img.b64_json) fs.writeFileSync(outputPath, Buffer.from(img.b64_json, 'base64'));
  else if (img.url) { const r = await fetch(img.url); fs.writeFileSync(outputPath, Buffer.from(await r.arrayBuffer())); }
  console.log('✅ ' + outputPath);
}

generate(PROMPT_PLACEHOLDER, SIZE_PLACEHOLDER, 'OUTPUT_PATH_PLACEHOLDER').catch(e => { console.error('❌ ' + e.message); process.exit(1); });
"
```

**Important:** Run images sequentially (one at a time) to avoid rate limiting. Each generation takes ~15-20 seconds.

### Step 4: Report Results

After all generations complete, report:
- Total images generated
- Total time taken
- Any failures with error messages
- List of output file paths

---

## ASSET REGISTRY

### P0 — Critical (generate first)

#### Icons

| ID | File | Size | Prompt |
|----|------|------|--------|
| icon_forge | icons/icon_forge.png | 1024x1024 | A dark fantasy black-iron forge furnace icon for a mobile RPG game. Glowing molten orange core inside an ancient anvil silhouette, subtle sparks flying, dark metallic texture. Polished mobile game icon style, painterly but clean. Centered object, generous padding. Color palette: black iron, ember orange, muted gold. no text, no watermark, no logo, no signature, no QR code, no copyrighted character, no famous game UI, no third-party IP, no gore |
| icon_world_tree | icons/icon_world_tree.png | 1024x1024 | A mystical world tree icon for a dark fantasy mobile RPG. Ancient massive tree with glowing runes on bark, roots wrapping around a crystal, ethereal leaves with soft green-gold light. Polished mobile game icon, painterly style. Centered, dark background, generous padding. no text, no watermark, no logo |
| icon_legendary_drop | icons/icon_legendary_drop.png | 1024x1024 | A legendary equipment drop golden glow icon for a dark fantasy mobile RPG. Radiant orange-gold beam of light shooting upward from a treasure chest, sparkles and particles, epic loot drop feeling. Clean mobile game icon style. Centered on dark background. no text, no watermark, no logo |
| icon_tide_trial | icons/icon_tide_trial.png | 1024x1024 | A dark fantasy tide trial event icon for mobile RPG. A lone warrior silhouette facing a massive wave of shadow enemies, dramatic purple-orange lighting, smoky atmosphere. Polished mobile game icon. Centered, dark background. no text, no watermark, no logo |

#### Characters

| ID | File | Size | Prompt |
|----|------|------|--------|
| char_swordsman | characters/character_swordsman.png | 1024x1536 | Dark fantasy swordsman character portrait for mobile RPG. A brave warrior in black iron armor wielding a massive glowing greatsword, ember-orange energy flowing from the blade. Dynamic action pose. Painterly digital art style, dramatic lighting from below. Dark smoky background. Full body portrait, heroic proportions. no text, no watermark, no logo, no third-party IP |
| char_mage | characters/character_mage.png | 1024x1536 | Dark fantasy mage character portrait for mobile RPG. A mysterious sorcerer in flowing dark robes with glowing arcane runes, hands channeling purple-blue magical energy, floating spell circles. Painterly digital art style, dramatic mystical lighting. Dark ethereal background with magical particles. Full body portrait. no text, no watermark, no logo, no third-party IP |
| char_archer | characters/character_archer.png | 1024x1536 | Dark fantasy archer character portrait for mobile RPG. A swift ranger in lightweight leather armor with a luminous longbow, quiver of glowing arrows on back, wind-swept cape. Dynamic aiming pose. Painterly digital art style, cool blue-green accent lighting. Dark forest background. Full body portrait. no text, no watermark, no logo, no third-party IP |
| char_monk | characters/character_monk.png | 1024x1536 | Dark fantasy monk/sage character portrait for mobile RPG. A martial arts master in simple dark robes with glowing golden chi energy around fists, prayer beads floating, serene but powerful expression. Painterly digital art style, warm golden inner light. Dark temple background. Full body portrait. no text, no watermark, no logo, no third-party IP |

#### Map Backgrounds

| ID | File | Size | Prompt |
|----|------|------|--------|
| map_forest | maps/map_brave_forest.webp | 1536x1024 | Dark fantasy enchanted forest battle background for mobile RPG game. Dense ancient trees with twisted branches, glowing mushrooms on forest floor, misty atmosphere, shafts of moonlight through canopy. Muted green-brown palette with subtle magical blue highlights. Painterly digital art, wide landscape format. No characters, environment only. no text, no watermark, no logo |
| map_demon_rift | maps/map_demon_rift.webp | 1536x1024 | Dark fantasy demon abyss rift battle background for mobile RPG. Cracked volcanic ground with glowing lava veins, floating dark rock fragments, hellish red-purple sky, demonic energy swirling. Intense red-orange and deep purple palette. Painterly digital art, wide landscape format. No characters, environment only. no text, no watermark, no logo |

#### UI Elements

| ID | File | Size | Prompt |
|----|------|------|--------|
| ui_share_card_bg | ui/ui_share_card_bg.png | 1536x1024 | Premium dark fantasy equipment share card background for mobile RPG. Black stone panel with subtle forge glow edges, ornate gold trim border, empty dark center area for item overlay. Metallic texture, ember orange accent lights in corners. Polished UI background, no text, no characters. no watermark, no logo |
| ui_reward_popup_bg | ui/ui_reward_popup_bg.png | 1536x1024 | Dark fantasy reward popup background for mobile RPG game UI. Ornate dark panel with golden frame, radiating light beams from center, sparkles and particles, luxurious feel. Deep charcoal with gold accents. Polished UI background, empty center for content overlay. no text, no watermark, no logo |

#### Items

| ID | File | Size | Prompt |
|----|------|------|--------|
| item_spirit_stone | items/item_spirit_stone.png | 1024x1024 | A glowing spirit stone currency icon for dark fantasy mobile RPG. Brilliant blue-white crystal gem with inner magical glow, facets catching light, floating with subtle energy wisps. Clean mobile game item icon, dark background, centered. no text, no watermark, no logo |
| item_treasure_chest | items/item_treasure_chest.png | 1024x1024 | A dark fantasy treasure chest icon for mobile RPG. Ornate black iron chest with golden trim, slightly open with orange-gold light spilling from inside, magical sparkles. Clean mobile game item icon style. Centered on dark background. no text, no watermark, no logo |
| item_orange_weapon | items/item_orange_weapon.png | 1024x1024 | A legendary orange-tier weapon icon for dark fantasy mobile RPG. A magnificent greatsword with glowing orange runes along the blade, dark iron hilt with gem inlay, orange energy aura. Epic loot quality. Clean mobile game item icon, dark background. no text, no watermark, no logo |

#### Skills

| ID | File | Size | Prompt |
|----|------|------|--------|
| skill_ground_slash | skills/skill_ground_slash.png | 1024x1024 | A ground slash skill icon for dark fantasy mobile RPG. A sword striking the ground creating a shockwave of golden energy, cracked earth, dramatic impact effect. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo |
| skill_fireball | skills/skill_fireball.png | 1024x1024 | A fireball skill icon for dark fantasy mobile RPG. A blazing fireball with trailing flames and ember particles, intense orange-red glow, magical fire essence. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo |
| skill_thunder | skills/skill_thunder.png | 1024x1024 | A thunder summon skill icon for dark fantasy mobile RPG. Lightning bolt striking from dark clouds, electric blue-white energy crackling, dramatic storm power. Clean mobile game ability icon, dark circular frame, centered. no text, no watermark, no logo |

### P1 — High Priority

#### Bosses

| ID | File | Size | Prompt |
|----|------|------|--------|
| boss_skeleton_king | bosses/boss_skeleton_king.png | 1536x1024 | Dark fantasy skeleton king boss portrait for mobile RPG. A towering undead monarch in tattered royal robes and rusted crown, wielding a massive dark scythe, glowing red eye sockets, dark necrotic aura. Painterly digital art, dramatic low-angle lighting. Dark throne room background. no text, no watermark, no logo, no third-party IP |
| boss_frost_dragon | bosses/boss_frost_dragon.png | 1536x1024 | Dark fantasy frost dragon boss portrait for mobile RPG. A massive ice-covered dragon with crystalline scales, frozen breath mist, glowing blue eyes, massive wings covered in icicles. Painterly digital art, cold blue-white lighting. Frozen cave background. no text, no watermark, no logo, no third-party IP |
| boss_flame_lord | bosses/boss_flame_lord.png | 1536x1024 | Dark fantasy flame demon lord boss portrait for mobile RPG. A colossal demon wreathed in hellfire, molten rock skin, massive horns, hands conjuring fireballs, intense red-orange glow. Painterly digital art, dramatic fire lighting. Volcanic background. no text, no watermark, no logo, no third-party IP |

#### More Maps

| ID | File | Size | Prompt |
|----|------|------|--------|
| map_ice_canyon | maps/map_frozen_gorge.webp | 1536x1024 | Dark fantasy frozen ice canyon battle background for mobile RPG. Towering ice cliffs, frozen waterfalls, snow-covered ground, aurora borealis in dark sky, crystalline ice formations. Cold blue-white palette with subtle purple highlights. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo |
| map_enchanted_forest | maps/map_enchanted_forest.webp | 1536x1024 | Dark fantasy enchanted magical forest battle background for mobile RPG. Bioluminescent plants, floating magical orbs, twisted ancient trees with fairy lights, mystical fog. Rich purple-green palette with golden sparkles. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo |
| map_deep_sea | maps/map_deep_sea.webp | 1536x1024 | Dark fantasy deep sea abyss battle background for mobile RPG. Dark ocean depths, bioluminescent sea creatures, ancient underwater ruins, coral formations with eerie glow, shafts of light from above. Deep blue-green palette with cyan highlights. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo |
| map_dead_desert | maps/map_dead_desert.webp | 1536x1024 | Dark fantasy dead desert battle background for mobile RPG. Endless sand dunes under a blood-red sky, ancient bleached ruins, skeletal remains of giant creatures, sandstorm in distance. Hot orange-red palette with bone white accents. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo |
| map_sky_realm | maps/map_sky_temple.webp | 1536x1024 | Dark fantasy celestial sky realm battle background for mobile RPG. Floating islands connected by light bridges, ancient temples in clouds, golden sunlight through ethereal mist, divine energy particles. Light gold-white palette with sky blue accents. Painterly digital art, wide landscape. No characters. no text, no watermark, no logo |

## Notes

- Each API call takes approximately 15-20 seconds
- Always run sequentially to avoid rate limiting
- Images are saved as PNG or WebP depending on the asset type
- After generation, images can be referenced in game code at their output paths
- The game currently uses emoji for all visuals; these generated images will replace them
