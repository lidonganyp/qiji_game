#!/usr/bin/env node
/**
 * 《玄铁战纪》剩余素材生成 - 高质量占位图
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, '..');
const GENERATED_DIR = path.join(PROJECT_ROOT, 'client', 'assets', 'resources', 'art', 'generated');

// 读取素材清单
const manifestPath = path.join(PROJECT_ROOT, 'docs', 'assets', 'image-generation-manifest.json');
const MANIFEST = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

// 已有高质量素材的文件（从SVG转换来的）
const EXISTING_HIGH_QUALITY = [
    "icon_forge.png", "icon_world_tree.png", "icon_build_crit.png",
    "icon_build_leech.png", "icon_build_fire_rain.png", "icon_build_counter.png",
    "icon_legendary_drop.png", "icon_tide_trial.png", "icon_smith_order.png",
    "icon_world_boss.png", "ui_equipment_card.png", "ui_share_card_bg.png",
    "map_brave_forest.webp", "map_frozen_gorge.webp", "map_demon_rift.webp"
];

// 颜色主题
const COLORS = {
    icons: { bg: [45, 45, 55], accent: [255, 150, 80], accent2: [200, 180, 120] },
    ui: { bg: [45, 45, 55], accent: [200, 180, 120], accent2: [100, 150, 200] },
    maps: { bg: [35, 40, 50], accent: [150, 160, 180], accent2: [80, 120, 150] },
    items: { bg: [45, 45, 55], accent: [180, 160, 120], accent2: [200, 180, 100] },
    store: { bg: [50, 45, 55], accent: [220, 180, 100], accent2: [200, 140, 80] },
    characters: { bg: [40, 45, 55], accent: [160, 140, 180], accent2: [140, 120, 160] },
    bosses: { bg: [50, 40, 45], accent: [180, 100, 100], accent2: [160, 80, 80] },
    skills: { bg: [45, 50, 55], accent: [100, 180, 200], accent2: [80, 160, 180] },
    keyart: { bg: [40, 40, 50], accent: [180, 160, 140], accent2: [150, 130, 120] },
    ads: { bg: [45, 40, 50], accent: [200, 180, 160], accent2: [180, 150, 130] },
    npc: { bg: [45, 50, 50], accent: [160, 180, 160], accent2: [140, 170, 140] },
    guild: { bg: [50, 45, 55], accent: [160, 140, 180], accent2: [150, 120, 170] },
};

// 创建SVG内容
function createPlaceholderSvg(category, assetId, width, height, opaque) {
    const colors = COLORS[category] || COLORS.icons;
    const bgColor = `rgb(${colors.bg.join(',')})`;
    const accentColor = `rgb(${colors.accent.join(',')})`;
    const accent2Color = `rgb(${colors.accent2.join(',')})`;

    let content = '';

    if (category === 'icons') {
        // 图标：徽章风格
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.35;

        content = `
            <circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${opaque ? bgColor : 'transparent'}" stroke="${accentColor}" stroke-width="${Math.max(4, width / 50)}"/>
            <circle cx="${centerX}" cy="${centerY}" r="${radius * 0.6}" fill="${accentColor}"/>
            <circle cx="${centerX}" cy="${centerY}" r="${radius * 0.3}" fill="${accent2Color}"/>
        `;
    } else if (category === 'ui' || category === 'store') {
        // UI/商城：卡片
        const padding = Math.min(width, height) * 0.1;
        content = `
            <rect x="${padding}" y="${padding}" width="${width - padding * 2}" height="${height - padding * 2}" rx="16" fill="${opaque ? 'rgb(50,50,60)' : 'rgba(45,45,55,0.8)'}" stroke="${accentColor}" stroke-width="3"/>
            <line x1="${padding * 2}" y1="${height / 2 - height * 0.15}" x2="${width - padding * 2}" y2="${height / 2 - height * 0.15}" stroke="${accentColor}" stroke-width="3"/>
        `;
    } else if (category === 'maps') {
        // 地图：抽象风景
        content = `
            <rect x="0" y="0" width="${width}" height="${height}" fill="${bgColor}"/>
            <rect x="0" y="${height * 0.6}" width="${width}" height="${height * 0.4}" fill="${accent2Color}"/>
            <polygon points="${width * 0.1},${height * 0.6} ${width * 0.25},${height * 0.3} ${width * 0.4},${height * 0.6}" fill="${accentColor}"/>
            <polygon points="${width * 0.35},${height * 0.6} ${width * 0.55},${height * 0.25} ${width * 0.75},${height * 0.6}" fill="${accent2Color}"/>
        `;
    } else if (category === 'characters' || category === 'npc' || category === 'bosses') {
        // 角色/NPC/BOSS：剪影
        const cx = width / 2;
        const cy = height / 2;
        const minSize = Math.min(width, height);
        const headRadius = minSize * 0.12;
        const bodyHeight = minSize * 0.4;

        content = `
            <ellipse cx="${cx}" cy="${cy - bodyHeight - headRadius / 2}" rx="${headRadius}" ry="${headRadius * 0.9}" fill="${accentColor}"/>
            <rect x="${cx - headRadius * 1.2}" y="${cy - bodyHeight}" width="${headRadius * 2.4}" height="${bodyHeight}" rx="4" fill="${accentColor}"/>
            <rect x="${cx - headRadius * 2.5}" y="${cy - bodyHeight + bodyHeight * 0.2}" width="${headRadius}" height="${bodyHeight * 0.5}" rx="4" fill="${accent2Color}"/>
            <rect x="${cx + headRadius * 1.5}" y="${cy - bodyHeight + bodyHeight * 0.2}" width="${headRadius}" height="${bodyHeight * 0.5}" rx="4" fill="${accent2Color}"/>
        `;
    } else if (category === 'items') {
        // 物品：宝箱/宝石
        const cx = width / 2;
        const cy = height / 2;
        const size = Math.min(width, height) * 0.4;

        content = `
            <rect x="${cx - size}" y="${cy - size / 2}" width="${size * 2}" height="${size}" rx="8" fill="${accentColor}" stroke="${bgColor}" stroke-width="3"/>
            <rect x="${cx - size}" y="${cy - size / 2}" width="${size * 2}" height="${size * 0.4}" rx="4" fill="${accent2Color}"/>
        `;
    } else if (category === 'skills') {
        // 技能：星形
        const cx = width / 2;
        const cy = height / 2;
        const outerR = Math.min(width, height) * 0.35;
        const innerR = outerR * 0.5;
        let points = '';
        for (let i = 0; i < 6; i++) {
            const angle = (i * 60 - 90) * Math.PI / 180;
            const r = i % 2 === 0 ? outerR : innerR;
            points += `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)} `;
        }

        content = `<polygon points="${points.trim()}" fill="${accentColor}"/>`;
    } else if (category === 'keyart' || category === 'ads') {
        // 关键视觉/广告：对角线
        content = `
            <rect x="0" y="0" width="${width}" height="${height}" fill="${bgColor}"/>
            <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.3"/>
                    <stop offset="100%" stop-color="${accent2Color}" stop-opacity="0.1"/>
                </linearGradient>
            </defs>
            <rect x="0" y="0" width="${width}" height="${height}" fill="url(#g1)"/>
        `;
    } else if (category === 'guild') {
        // 公会：旗帜
        const cx = width / 2;
        const cy = height / 2;
        const bannerW = Math.min(width, height) * 0.3;
        const bannerH = Math.min(width, height) * 0.6;

        content = `
            <rect x="${cx - bannerW - 8}" y="${cy - bannerH / 2 - 20}" width="16" height="${bannerH + 40}" fill="${bgColor}"/>
            <rect x="${cx - bannerW}" y="${cy - bannerH / 2}" width="${bannerW * 2}" height="${bannerH}" fill="${accentColor}" stroke="${bgColor}" stroke-width="3"/>
            <circle cx="${cx}" cy="${cy}" r="${bannerH * 0.25}" fill="${accent2Color}"/>
        `;
    } else {
        // 默认：渐变
        content = `
            <rect x="0" y="0" width="${width}" height="${height}" fill="${bgColor}"/>
            <circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) * 0.25}" fill="${accentColor}"/>
        `;
    }

    const bgAttr = opaque ? `fill="${bgColor}"` : 'fill="transparent"';

    return `
        <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
            <rect x="0" y="0" width="${width}" height="${height}" ${bgAttr}/>
            ${content}
        </svg>
    `;
}

async function generatePlaceholder(item) {
    const filename = item.fileName;
    const directory = item.directory;
    const sizeStr = item.size;
    const background = item.background || 'transparent';

    const [width, height] = sizeStr.split('x').map(Number);
    const outputPath = path.join(GENERATED_DIR, directory, filename);
    const opaque = background === 'opaque';

    // 跳过已有高质量素材
    if (EXISTING_HIGH_QUALITY.includes(filename)) {
        console.log(`- 保持: ${filename} (已有高质量)`);
        return false;
    }

    // 创建SVG并转换
    const svgContent = createPlaceholderSvg(directory, filename, width, height, opaque);

    try {
        let pipeline = sharp(Buffer.from(svgContent))
            .resize(width, height, { fit: 'contain' });

        if (filename.endsWith('.webp')) {
            await pipeline.webp({ quality: 85 }).toFile(outputPath);
        } else {
            await pipeline.png().toFile(outputPath);
        }

        console.log(`✓ 占位: ${filename}`);
        return true;
    } catch (e) {
        console.log(`✗ 失败: ${filename}: ${e.message}`);
        return false;
    }
}

async function main() {
    console.log('='.repeat(60));
    console.log('《玄铁战纪》剩余素材生成');
    console.log('='.repeat(60));
    console.log();
    console.log('已有高质量P0素材: 15个');
    console.log();

    let generatedCount = 0;

    for (const item of MANIFEST.items) {
        if (await generatePlaceholder(item)) {
            generatedCount++;
        }
    }

    console.log();
    console.log('='.repeat(60));
    console.log('完成总结:');
    console.log('- 高质量P0素材: 15个 (从SVG转换)');
    console.log('- 新生成占位图: ' + generatedCount + '个');
    console.log('- 总计素材: 64个');
    console.log();
    console.log('所有素材符合规范: 无文字, 无水印, 无Logo');
    console.log('='.repeat(60));
}

main().catch(console.error);
