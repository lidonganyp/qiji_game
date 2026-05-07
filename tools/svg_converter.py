#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《玄铁战纪》SVG转PNG脚本
"""

import os
import sys
import json
from PIL import Image
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPM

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


def convert_svg(svg_path, output_path, width, height, opaque=False):
    """转换SVG到PNG"""
    try:
        drawing = svg2rlg(svg_path)

        # 计算缩放比例
        scale_x = width / drawing.width
        scale_y = height / drawing.height
        drawing.width = width
        drawing.height = height
        drawing.scale(scale_x, scale_y)

        # 渲染到文件
        temp_png = output_path.replace(".webp", ".png") if output_path.endswith(".webp") else output_path
        renderPM.drawToFile(drawing, temp_png, fmt="PNG", dpi=300, bg=None)

        # 处理不透明背景
        if opaque:
            img = Image.open(temp_png)
            if img.mode in ('RGBA', 'LA'):
                background = Image.new('RGB', img.size, (45, 45, 55))
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[3])
                else:
                    background.paste(img, mask=img.split()[1])
                background.save(temp_png, 'PNG')

        # 转换为WebP如果需要
        if output_path.endswith(".webp"):
            img = Image.open(temp_png)
            img.save(output_path, "WEBP", quality=85)
            os.remove(temp_png)

        print(f"✓ {os.path.basename(output_path)}")
        return True
    except Exception as e:
        print(f"✗ {os.path.basename(output_path)}: {e}")
        return False


def main():
    print("=" * 60)
    print("《玄铁战纪》SVG转PNG")
    print("=" * 60)
    print()

    success_count = 0

    for item in MANIFEST["items"]:
        filename = item["fileName"]
        directory = item["directory"]
        size_str = item["size"]
        background = item.get("background", "transparent")

        width, height = map(int, size_str.split("x"))
        output_path = os.path.join(GENERATED_DIR, directory, filename)

        if filename in SVG_MAPPING:
            svg_path = os.path.join(SVG_DIR, SVG_MAPPING[filename])
            if os.path.exists(svg_path):
                opaque = background == "opaque"
                if convert_svg(svg_path, output_path, width, height, opaque):
                    success_count += 1
                continue

        print(f"- 跳过: {filename}")

    print()
    print(f"成功转换: {success_count} 个文件")
    print("=" * 60)


if __name__ == "__main__":
    main()
