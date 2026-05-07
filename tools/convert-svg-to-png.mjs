#!/usr/bin/env node
/**
 * 《玄铁战纪》SVG转PNG - Node.js版本
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, '..');
const SVG_DIR = path.join(PROJECT_ROOT, 'client', 'assets', 'resources', 'art');
const GENERATED_DIR = path.join(PROJECT_ROOT, 'client', 'assets', 'resources', 'art', 'generated');

// 读取素材清单
const manifestPath = path.join(PROJECT_ROOT, 'docs', 'assets', 'image-generation-manifest.json');
const MANIFEST = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

// SVG文件映射
const SVG_MAPPING = {
    "icon_forge.png": "icons/icon_forge.svg",
    "icon_world_tree.png": "icons/icon_world_tree.svg",
    "icon_build_crit.png": "icons/icon_build_crit.svg",
    "icon_build_leech.png": "icons/icon_build_leech.svg",
    "icon_build_fire_rain.png": "icons/icon_build_fire_rain.svg",
    "icon_build_counter.png": "icons/icon_build_counter.svg",
    "icon_legendary_drop.png": "icons/icon_legendary_drop.svg",
    "icon_smith_order.png": "icons/icon_smith_order.svg",
    "icon_tide_trial.png": "icons/icon_tide_trial.svg",
    "icon_world_boss.png": "icons/icon_world_boss.svg",
    "ui_equipment_card.png": "ui/ui_equipment_card.svg",
    "ui_share_card_bg.png": "ui/ui_share_card_bg.svg",
    "map_brave_forest.webp": "maps/map_brave_forest.svg",
    "map_frozen_gorge.webp": "maps/map_frozen_gorge.svg",
    "map_demon_rift.webp": "maps/map_demon_rift.svg",
};

async function convertSvg(svgPath, outputPath, width, height, opaque = false) {
    try {
        // 检查是否有sharp可用
        let hasSharp = false;
        let sharp;
        try {
            sharp = (await import('sharp')).default;
            hasSharp = true;
        } catch (e) {
            console.log('sharp库未安装，尝试使用resvg...');
        }

        let hasResvg = false;
        let Resvg;
        try {
            const resvgModule = await import('@resvg/resvg-js');
            Resvg = resvgModule.Resvg;
            hasResvg = true;
        } catch (e) {
            console.log('resvg-js未安装');
        }

        const svgData = fs.readFileSync(svgPath);

        if (hasSharp) {
            // 使用sharp转换
            let pipeline = sharp(svgData)
                .resize(width, height, { fit: 'contain', background: opaque ? { r: 45, g: 45, b: 55 } : { r: 0, g: 0, b: 0, alpha: 0 } });

            if (outputPath.endsWith('.webp')) {
                await pipeline.webp({ quality: 85 }).toFile(outputPath);
            } else {
                await pipeline.png().toFile(outputPath);
            }
            console.log(`✓ ${path.basename(outputPath)} (sharp)`);
            return true;
        } else if (hasResvg) {
            // 使用resvg-js转换
            const opts = {
                fitTo: {
                    mode: 'width',
                    value: width,
                },
            };
            const resvg = new Resvg(svgData.toString(), opts);
            const pngData = resvg.render();
            const pngBuffer = pngData.asPng();

            fs.writeFileSync(outputPath.replace('.webp', '.png'), pngBuffer);

            if (outputPath.endsWith('.webp')) {
                console.log('需要sharp来转换WebP，先生成PNG');
            }
            console.log(`✓ ${path.basename(outputPath)} (resvg)`);
            return true;
        } else {
            console.log(`- ${path.basename(outputPath)}: 请安装: npm install sharp`);
            return false;
        }
    } catch (e) {
        console.log(`✗ ${path.basename(outputPath)}: ${e.message}`);
        return false;
    }
}

async function main() {
    console.log('='.repeat(60));
    console.log('《玄铁战纪》SVG转PNG');
    console.log('='.repeat(60));
    console.log();

    // 检查是否有转换库
    let hasLibrary = false;
    try {
        await import('sharp');
        hasLibrary = true;
    } catch (e) {}

    if (!hasLibrary) {
        try {
            await import('@resvg/resvg-js');
            hasLibrary = true;
        } catch (e) {}
    }

    if (!hasLibrary) {
        console.log('正在安装sharp...');
        const { execSync } = await import('child_process');
        try {
            execSync('npm install sharp', { cwd: PROJECT_ROOT, stdio: 'inherit' });
            hasLibrary = true;
        } catch (e) {
            console.log('安装失败，请手动运行: npm install sharp');
            console.log('或者使用: npm install @resvg/resvg-js');
            return;
        }
    }

    let successCount = 0;

    for (const item of MANIFEST.items) {
        const filename = item.fileName;
        const directory = item.directory;
        const sizeStr = item.size;
        const background = item.background || 'transparent';

        const [width, height] = sizeStr.split('x').map(Number);
        const outputPath = path.join(GENERATED_DIR, directory, filename);

        if (filename in SVG_MAPPING) {
            const svgPath = path.join(SVG_DIR, SVG_MAPPING[filename]);
            if (fs.existsSync(svgPath)) {
                const opaque = background === 'opaque';
                if (await convertSvg(svgPath, outputPath, width, height, opaque)) {
                    successCount++;
                }
                continue;
            }
        }

        console.log(`- 跳过: ${filename}`);
    }

    console.log();
    console.log(`成功转换: ${successCount} 个文件`);
    console.log('='.repeat(60));
}

main().catch(console.error);
