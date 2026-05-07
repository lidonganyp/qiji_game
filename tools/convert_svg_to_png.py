#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《玄铁战纪》SVG转PNG脚本
将现有的高质量SVG美术素材转换为PNG格式
"""

import os
import sys
import json
from PIL import Image

try:
    import cairosvg
except ImportError:
    print("正在安装 cairosvg...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "cairosvg"])
    import cairosvg

# 项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art")
GENERATED_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art", "generated")

# 素材清单
with open(os.path.join(PROJECT_ROOT, "docs", "assets", "image-generation-manifest.json"), "r", encoding="utf-8") as f:
    MANIFEST = json.load(f)

# 现有SVG文件映射
SVG_MAPPING = {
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
}


def svg_to_png(svg_path, output_path, width, height, opaque=False):
    """将SVG转换为PNG"""
    try:
        # 使用cairosvg转换
        png_data = cairosvg.svg2png(
            url=svg_path,
            output_width=width,
            output_height=height
        )

        # 保存PNG
        with open(output_path, "wb") as f:
            f.write(png_data)

        # 如果需要不透明背景，处理一下
        if opaque and output_path.endswith(".png"):
            img = Image.open(output_path)
            if img.mode in ('RGBA', 'LA'):
                background = Image.new('RGB', img.size, (45, 45, 55))
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[3])
                else:
                    background.paste(img, mask=img.split()[1])
                background.save(output_path, 'PNG')

        print(f"✓ 转换: {os.path.basename(svg_path)} -> {os.path.basename(output_path)}")
        return True
    except Exception as e:
        print(f"✗ 转换失败: {svg_path} - {e}")
        return False


def convert_existing_svgs():
    """转换现有的SVG文件"""
    print("=" * 60)
    print("《玄铁战纪》SVG转PNG工具")
    print("=" * 60)
    print()

    converted_count = 0

    for item in MANIFEST["items"]:
        filename = item["fileName"]
        directory = item["directory"]
        size_str = item["size"]
        background = item.get("background", "transparent")

        width, height = map(int, size_str.split("x"))
        output_path = os.path.join(GENERATED_DIR, directory, filename)

        # 检查是否有对应的SVG
        if filename in SVG_MAPPING:
            svg_path = os.path.join(SVG_DIR, SVG_MAPPING[filename])
            if os.path.exists(svg_path):
                opaque = background == "opaque"
                if svg_to_png(svg_path, output_path, width, height, opaque):
                    converted_count += 1
                    continue

        print(f"- 跳过: {filename} (无对应SVG)")

    print()
    print(f"成功转换 {converted_count} 个文件！")
    print("=" * 60)


if __name__ == "__main__":
    try:
        convert_existing_svgs()
    except Exception as e:
        print(f"错误: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
